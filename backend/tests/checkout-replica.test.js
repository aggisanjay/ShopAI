import { describe, before, after, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import Cart from '../src/models/Cart.model.js';
import Product from '../src/models/Product.model.js';
import Order from '../src/models/Order.model.js';
import WebhookEvent from '../src/models/WebhookEvent.model.js';
import orderService from '../src/services/order.service.js';

const uri = process.env.SHOPAI_TEST_MONGODB_URI;
const id = () => new mongoose.Types.ObjectId();
const dbName = 'shopai_test_' + randomUUID().replaceAll('-', '');
const stripe = new Stripe('sk_test_synthetic');
const secret = randomUUID();
let paymentService;

async function lastUnit() {
  const product = await Product.create({
    name: 'Sneaker', slug: randomUUID(), description: 'Fixture', category: id(),
    price: 1500, stock: 1, isPublished: true,
  });
  const users = [id(), id()];
  await Cart.create(users.map(user => ({ user, items: [{ product: product.id, quantity: 1, price: 1 }] })));
  return { product, users };
}

async function reserved() {
  const { product, users } = await lastUnit();
  const order = await orderService.createOrder(users[0], {});
  order.stripePaymentIntentId = 'pi_' + randomUUID();
  await order.save();
  return { order, product };
}

function event(type, intent) {
  return delivery('payment_intent.' + type, { id: intent, latest_charge: 'ch_' + intent });
}

function delivery(type, object) {
  const body = JSON.stringify({ id: 'evt_' + randomUUID(), type, data: { object } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload: body, secret });
  return () => paymentService.handleWebhook(Buffer.from(body), signature);
}

describe('checkout with a MongoDB replica set', { skip: !uri && 'Set SHOPAI_TEST_MONGODB_URI to a local test replica set' }, () => {
  before(async () => {
    if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) {
      throw new Error('Use a local replica set');
    }
    process.env.STRIPE_SECRET_KEY = 'sk_test_synthetic';
    process.env.STRIPE_WEBHOOK_SECRET = secret;
    paymentService = (await import('../src/services/payment.service.js')).default;
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, dbName);
    await Promise.all([Cart.init(), Product.init(), Order.init(), WebhookEvent.init()]);
  });
  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  });

  it('two buyers compete for one unit, only the winner loses their cart', async () => {
    const { product, users } = await lastUnit();
    const results = await Promise.allSettled(users.map(user => orderService.createOrder(user, {})));
    const winners = results.filter(r => r.status === 'fulfilled');
    assert.equal(winners.length, 1);
    const loser = results.findIndex(r => r.status === 'rejected');
    assert.equal(results[loser].reason.statusCode, 409);
    assert.equal(winners[0].value.totalAmount, 1770);
    assert.equal(await Order.countDocuments({ 'items.product': product.id }), 1);
    assert.equal((await Product.findById(product.id)).reservedStock, 1);
    assert.equal(await Cart.countDocuments({ user: users[loser] }), 1);
    assert.equal(await Cart.countDocuments({ user: winners[0].value.user }), 0);
  });

  it('parallel redelivery releases one reservation once, even with a second event ID', async () => {
    const { order, product } = await reserved();
    const fail = event('payment_failed', order.stripePaymentIntentId);
    const replies = await Promise.all([fail(), fail(), fail()]);
    assert.equal(replies.filter(r => r.deduplicated).length, 2);
    await event('payment_failed', order.stripePaymentIntentId)();
    assert.equal((await Product.findById(product.id)).reservedStock, 0);
    const saved = await Order.findById(order.id);
    assert.equal(saved.paymentStatus, 'failed');
    assert.equal(saved.statusHistory.filter(s => s.status === 'cancelled').length, 1);
  });

  it('a successful payment stays paid after concurrent successes and a late failure', async () => {
    const { order, product } = await reserved();
    const succeed = event('succeeded', order.stripePaymentIntentId);
    await Promise.all([succeed(), succeed(), event('succeeded', order.stripePaymentIntentId)()]);
    await event('payment_failed', order.stripePaymentIntentId)();
    const saved = await Order.findById(order.id);
    assert.equal(saved.paymentStatus, 'paid');
    assert.equal(saved.statusHistory.filter(s => s.status === 'confirmed').length, 1);
    assert.equal((await Product.findById(product.id)).reservedStock, 1);
  });

  it('a dispute updates the correct charge and a redelivered refund creates one history entry', async () => {
    const { order } = await reserved();
    const intent = order.stripePaymentIntentId;
    await event('succeeded', intent)();
    const charge = 'ch_' + intent;
    await delivery('charge.dispute.created', { id: 'dp_fixture', charge, payment_intent: intent })();
    assert.equal((await Order.findById(order.id)).fraudScore, 100);
    const refund = delivery('charge.refunded', { id: charge, amount_refunded: 177000, refunded: true });
    await Promise.all([refund(), refund()]);
    await event('succeeded', intent)();
    const saved = await Order.findById(order.id);
    assert.equal(saved.paymentStatus, 'refunded');
    assert.equal(saved.statusHistory.filter(s => s.status === 'refunded').length, 1);
  });

  it('an invalid signature cannot create an event record', async () => {
    const beforeCount = await WebhookEvent.countDocuments();
    await assert.rejects(paymentService.handleWebhook(Buffer.from('{}'), 'invalid'), { statusCode: 400 });
    assert.equal(await WebhookEvent.countDocuments(), beforeCount);
  });

  it('an inventory error rolls back the event and cancellation so the same delivery can retry', async () => {
    const { order, product } = await reserved();
    const fail = event('payment_failed', order.stripePaymentIntentId);
    await Product.updateOne({ _id: product.id }, { reservedStock: 0 });
    await assert.rejects(fail, { statusCode: 409 });
    assert.equal((await Order.findById(order.id)).status, 'pending');
    await Product.updateOne({ _id: product.id }, { reservedStock: 1 });
    assert.deepEqual(await fail(), { received: true });
    assert.equal((await Product.findById(product.id)).reservedStock, 0);
  });
});
