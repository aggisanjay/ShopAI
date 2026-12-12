import { SITE } from '../config/site.js';

// Mirror OrderService for display. Only the server validates coupons and sets the final order total.
export function orderEstimate(subtotal, discount = 0) {
  const shipping = subtotal >= SITE.freeShippingThreshold ? 0 : SITE.shippingFee;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * 0.18 * 100) / 100;
  const total = Math.round((taxable + shipping + tax) * 100) / 100;
  return { shipping, tax, total };
}
