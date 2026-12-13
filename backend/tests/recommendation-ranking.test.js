import { describe, before, after, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import Category from '../src/models/Category.model.js';
import Event from '../src/models/Event.model.js';
import Order from '../src/models/Order.model.js';
import Product from '../src/models/Product.model.js';
import service from '../src/services/recommendation.service.js';

const uri = process.env.SHOPAI_TEST_MONGODB_URI;
const dbName = 'shopai_test_' + randomUUID().replaceAll('-', '');
const id = () => new mongoose.Types.ObjectId();
const buyer = id();
const newcomer = id();
const names = products => products.map(p => p.slug);

describe('personalized ranking against trending', { skip: !uri && 'Set SHOPAI_TEST_MONGODB_URI' }, () => {
  before(async () => {
    if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) throw new Error('Use a local test server');
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, dbName);
    const [sport, tech] = await Category.create([
      { name: 'Sport', slug: 'sport' }, { name: 'Tech', slug: 'tech' },
    ]);
    const catalog = [
      ['shoes', sport, 1], ['socks', sport, 5], ['mouse', tech, 80],
      ['watch', tech, 2], ['speaker', tech, 90], ['phone', tech, 100],
      ['hidden', tech, 200],
    ];
    const products = await Product.insertMany(catalog.map(([slug, category, trendingScore]) => ({
      name: slug, slug, category: category._id, trendingScore, description: slug,
      price: 100, stock: 1, isPublished: slug !== 'hidden',
    })));
    const [shoes, , mouse, watch] = products;
    const peer = id();
    const secondPeer = id();
    const view = user => ({ type: 'view', user, product: shoes._id });
    const buy = (user, product) => ({ type: 'purchase', user, product: product._id });
    await Event.insertMany([
      view(buyer), view(peer), view(secondPeer),
      buy(peer, mouse), buy(peer, watch), buy(secondPeer, watch),
    ]);
  });
  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  });

  it('fills all available slots for new users and excludes unpublished products', async () => {
    const products = await service.getPersonalizedRecommendations(newcomer, 5);
    assert.deepEqual(names(products), ['phone', 'speaker', 'mouse', 'socks', 'watch']);
  });

  it('keeps the ordering of peer purchase scores after loading product details', async () => {
    const products = await service.getCollaborativeRecommendations(buyer, 2);
    assert.deepEqual(names(products), ['watch', 'mouse']);
  });

  it('keeps co-purchase counts in descending order and ignores cancellations', async () => {
    const shoes = await Product.findOne({ slug: 'shoes' });
    const watch = await Product.findOne({ slug: 'watch' });
    const mouse = await Product.findOne({ slug: 'mouse' });
    const create = (product, status) => Order.create({
      user: buyer, status, subtotal: 200, totalAmount: 200,
      items: [shoes, product].map(p => ({ product: p.id, quantity: 1, price: 100, totalPrice: 100 })),
    });
    await create(mouse, 'confirmed');
    await create(mouse, 'cancelled');
    await create(watch, 'delivered');
    await create(watch, 'confirmed');
    assert.deepEqual(names(await service.getFrequentlyBoughtTogether(shoes.id, 2)), ['watch', 'mouse']);
  });

  it('backfills after deduplication without repeating a product', async () => {
    const products = await service.getPersonalizedRecommendations(buyer, 6);
    assert.deepEqual(names(products), ['socks', 'watch', 'mouse', 'phone', 'speaker', 'shoes']);
  });

  it('compares two rankers against the same held-out labels at k=3', async t => {
    const baseline = names(await service.getTrendingRecommendations(3));
    const cases = [
      { scenario: 'related purchases', user: buyer, relevant: ['socks', 'watch'] },
      { scenario: 'popular item', user: buyer, relevant: ['speaker'] },
      { scenario: 'no history', user: newcomer, relevant: ['phone'] },
    ];
    const hits = [];
    for (const { scenario, user, relevant } of cases) {
      const ranked = names(await service.getPersonalizedRecommendations(user, 3));
      const trending = service.evaluateRecommendations(baseline, relevant, 3);
      const personalized = service.evaluateRecommendations(ranked, relevant, 3);
      t.diagnostic(JSON.stringify({ scenario, trending, personalized }));
      hits.push([trending.hits, personalized.hits]);
    }
    assert.deepEqual(hits, [[0, 2], [1, 0], [1, 1]]);
  });
});
