import { AppError } from '../middleware/errorHandler.js';

/**
 * Validates and computes coupon discount in INTEGER PAISE.
 * Does NOT invent business coupon policies — reads strictly from `coupons` table.
 */
export async function evaluateCoupon(db, rawCode, orderSubtotalPaise) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    throw new AppError(400, 'COUPON_REQUIRED', 'Please enter a coupon code.');
  }

  const coupon = await db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(code);
  if (!coupon) {
    throw new AppError(404, 'COUPON_NOT_FOUND', `Coupon code "${code}" is invalid.`);
  }

  if (coupon.is_active !== 1) {
    throw new AppError(400, 'COUPON_INACTIVE', `Coupon code "${code}" is not active.`);
  }

  const now = Date.now();
  if (coupon.valid_from && Date.parse(coupon.valid_from) > now) {
    throw new AppError(400, 'COUPON_NOT_STARTED', `Coupon code "${code}" is not yet valid.`);
  }
  if (coupon.valid_until && Date.parse(coupon.valid_until) < now) {
    throw new AppError(400, 'COUPON_EXPIRED', `Coupon code "${code}" has expired.`);
  }

  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    throw new AppError(400, 'COUPON_USAGE_EXCEEDED', `Coupon code "${code}" usage limit has been reached.`);
  }

  if (orderSubtotalPaise !== null && orderSubtotalPaise !== undefined) {
    if (orderSubtotalPaise < (coupon.min_order_paise || 0)) {
      const minInr = Math.round((coupon.min_order_paise || 0) / 100);
      throw new AppError(
        400,
        'COUPON_MIN_ORDER',
        `Minimum order value of ₹${minInr.toLocaleString('en-IN')} is required for "${code}".`
      );
    }
  }

  let discountPaise = 0;
  if (orderSubtotalPaise !== null && orderSubtotalPaise !== undefined) {
    if (coupon.discount_type === 'percent') {
      discountPaise = Math.round((orderSubtotalPaise * Number(coupon.discount_value)) / 100);
    } else if (coupon.discount_type === 'fixed') {
      discountPaise = Math.round(Number(coupon.discount_value) * 100);
    }

    if (coupon.max_discount_paise !== null && coupon.max_discount_paise !== undefined) {
      discountPaise = Math.min(discountPaise, Math.round(coupon.max_discount_paise));
    }
    discountPaise = Math.min(discountPaise, orderSubtotalPaise);
  }

  return {
    couponId: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discount_type,
    discountValue: coupon.discount_value,
    minOrderPaise: coupon.min_order_paise || 0,
    maxDiscountPaise: coupon.max_discount_paise,
    discountPaise,
  };
}
