import test from 'node:test';
import assert from 'node:assert/strict';
import { orderEstimate } from '../src/lib/orderEstimate.js';

test('shipping is charged below the threshold and excluded from tax', () => {
  assert.deepEqual(orderEstimate(499), { shipping: 49, tax: 89.82, total: 637.82 });
});

test('a coupon reduces tax but does not change shipping eligibility', () => {
  assert.deepEqual(orderEstimate(500, 100), { shipping: 0, tax: 72, total: 472 });
});

test('the two-item cart and checkout agree to the paise', () => {
  assert.deepEqual(orderEstimate(49998), { shipping: 0, tax: 8999.64, total: 58997.64 });
  assert.deepEqual(orderEstimate(49998, 100), { shipping: 0, tax: 8981.64, total: 58879.64 });
});

test('a discount cannot produce a negative taxable amount', () => {
  assert.deepEqual(orderEstimate(500, 600), { shipping: 0, tax: 0, total: 0 });
});
