import mongoose from 'mongoose';
import Stripe from 'stripe';
import Order from '../models/Order.model.js';
import Product from '../models/Product.model.js';
import WebhookEvent from '../models/WebhookEvent.model.js';
import orderService from './order.service.js';
import { ApiError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';
import { businessPaymentTransactionsTotal } from '../observability/metrics.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export class PaymentService {
  async createPaymentIntent(orderId, userId) {
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound('Order not found');
    if (order.paymentStatus === 'paid') throw ApiError.conflict('Order already paid');

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.totalAmount * 100), // convert to smallest currency unit (paise)
      currency: 'inr',
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        userId: userId.toString(),
      },
      payment_method_types: ['card'],
      description: `Order ${order.orderNumber} for ${userId.toString()}`,
    });

    order.stripePaymentIntentId = paymentIntent.id;
    await order.save();

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: order.totalAmount,
    };
  }

  /**
   * Idempotent Stripe webhook handler
   */
  async handleWebhook(rawBody, signature) {
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      logger.error('Stripe webhook signature verification failed:', { error: err.message });
      throw ApiError.badRequest(`Webhook signature error: ${err.message}`);
    }

    const key = { eventId: event.id };
    const duplicate = { received: true, deduplicated: true };
    if (await WebhookEvent.exists({ ...key, status: 'processed' })) return duplicate;

    // Any provider lookup must happen outside the retryable database callback.
    const object = event.data.object;
    const chargeId = event.type === 'payment_intent.succeeded' ? await this.chargeId(object) : null;
    let result;
    try {
      result = await mongoose.connection.transaction(async (session) => {
        // The unique event ID and all business writes commit together or roll back together.
        const previous = await WebhookEvent.findOne(key).session(session);
        if (previous?.status === 'processed') return duplicate;
        await WebhookEvent.updateOne(key, {
          $set: { type: event.type, status: 'processed', processedAt: new Date(), metadata: object.id },
        }, { upsert: true, session });

        let metric;
        switch (event.type) {
          case 'payment_intent.succeeded': {
            const { changed } = await orderService.confirmPayment(object.id, chargeId, session);
            if (changed) metric = 'succeeded';
            break;
          }
          case 'payment_intent.payment_failed':
            if (await this.handlePaymentFailure(object, session)) metric = 'failed';
            break;
          case 'charge.refunded':
            if (await this.handleRefund(object, session)) metric = 'refunded';
            break;
          case 'charge.dispute.created':
            await this.handleDispute(object, session);
            break;
        }
        return { received: true, metric };
      });
    } catch (err) {
      // Concurrent first deliveries can race on the unique index instead of a write conflict.
      if (err.code === 11000 && err.keyPattern?.eventId &&
          await WebhookEvent.exists({ ...key, status: 'processed' })) return duplicate;
      throw err;
    }
    if (result.metric) {
      businessPaymentTransactionsTotal.inc({ status: result.metric, payment_method: 'stripe' });
    }
    return result.deduplicated ? duplicate : { received: true };
  }

  async chargeId(intent) {
    const id = typeof intent.latest_charge === 'string' ? intent.latest_charge : intent.latest_charge?.id;
    if (id) return id;
    const charges = await stripe.charges.list({ payment_intent: intent.id, limit: 1 });
    return charges.data[0]?.id;
  }

  async handlePaymentFailure(paymentIntent, session) {
    const order = await Order.findOne({ stripePaymentIntentId: paymentIntent.id }).session(session);
    if (!order) throw ApiError.notFound('Order not found for payment intent');
    // Ignore late failures, including a new event ID for the same failed attempt.
    if (order.paymentStatus !== 'pending' || order.status !== 'pending') return null;
    order.paymentStatus = 'failed';
    order.status = 'cancelled';
    order.statusHistory.push({ status: 'cancelled', note: 'Payment failed via Stripe' });
    for (const item of order.items) {
      const update = await Product.updateOne(
        { _id: item.product, reservedStock: { $gte: item.quantity } },
        { $inc: { reservedStock: -item.quantity } },
        { session }
      );
      if (update.modifiedCount !== 1) throw ApiError.conflict('Reservation mismatch. Reconciliation required.');
    }
    return order.save({ session });
  }

  async handleRefund(charge, session) {
    const order = await Order.findOne({ stripeChargeId: charge.id }).session(session);
    if (!order) throw ApiError.notFound('Order not found for refund');
    if (order.paymentStatus === 'refunded') return null;
    order.paymentStatus = 'refunded';
    order.status = 'refunded';
    order.statusHistory.push({ status: 'refunded', note: `Payment refunded: ${charge.amount_refunded / 100}` });
    return order.save({ session });
  }

  async handleDispute(dispute, session) {
    const chargeId = typeof dispute.charge === 'string' ? dispute.charge : dispute.charge?.id;
    if (!chargeId) throw ApiError.badRequest('Missing disputed charge');
    const order = await Order.findOne({ stripeChargeId: chargeId }).session(session);
    if (!order) throw ApiError.notFound('Order not found for dispute');
    order.adminNote = `Dispute opened: ${dispute.id}`;
    order.fraudScore = 100;
    await order.save({ session });
  }

  async refundOrder(orderId, reason = 'requested_by_customer') {
    const order = await Order.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');
    if (!order.stripeChargeId) throw ApiError.badRequest('No charge available to refund');

    const refund = await stripe.refunds.create({
      charge: order.stripeChargeId,
      reason,
      metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    });

    return refund;
  }

  async verifyPayment(orderId, userId) {
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound('Order not found');
    if (order.paymentStatus === 'paid') return order;

    if (!order.stripePaymentIntentId) {
      throw ApiError.badRequest('No payment intent associated with this order');
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      const chargeId = await this.chargeId(paymentIntent);
      const result = await mongoose.connection.transaction(session =>
        orderService.confirmPayment(paymentIntent.id, chargeId, session)
      );
      if (result.changed) businessPaymentTransactionsTotal.inc({ status: 'succeeded', payment_method: 'stripe' });
      return result.order;
    }
    if (['requires_payment_method', 'canceled'].includes(paymentIntent.status)) {
      const failed = await mongoose.connection.transaction(session => this.handlePaymentFailure(paymentIntent, session));
      if (failed) businessPaymentTransactionsTotal.inc({ status: 'failed', payment_method: 'stripe' });
      return failed || Order.findById(order._id);
    }
    return order;
  }
}

export default new PaymentService();
