import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { calculatePriceBreakup } from './pricingService.js';
import { evaluateCoupon } from './couponService.js';
import { checkPincodeServiceability } from './shippingService.js';

async function getApprovedSetting(db, key) {
  const row = await db
    .prepare("SELECT value_json, approval_status FROM store_settings WHERE key = ?")
    .get(key);
  if (!row || row.approval_status !== 'Approved' || row.value_json === null) return null;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return null;
  }
}

/**
 * Authoritative server-side cart & checkout quote calculator.
 * Never trusts frontend prices.
 * Blocks demo items and missing pricing/GST configurations from payment.
 */
export async function buildCheckoutQuote(db, cart, options = {}) {
  const { pincode = null, buyerStateCode = null } = options;

  const rawItems = await db
    .prepare(
      `SELECT
         ci.id AS cartItemId,
         ci.quantity,
         ci.engraving_text AS engravingText,
         p.*,
         (SELECT url FROM product_images img WHERE img.product_id = p.id ORDER BY img.display_order ASC, img.id ASC LIMIT 1) AS imageUrl,
         v.id AS variant_id,
         v.sku,
         v.metal_type,
         v.metal_purity,
         v.ring_size,
         v.metal_weight_grams,
         v.diamond_carat,
         v.diamond_shape,
         v.base_diamond_price_paise,
         v.stock_qty,
         v.is_ready_to_ship AS variant_ready_to_ship,
         v.is_active AS variant_is_active
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN product_variants v ON v.id = ci.variant_id
       WHERE ci.cart_id = ?
       ORDER BY ci.id ASC`
    )
    .all(cart.id);

  if (rawItems.length === 0) {
    throw new AppError(400, 'EMPTY_CART', 'Your bag is empty.');
  }

  const sellerStateCode = await getApprovedSetting(db, 'seller_state_code');
  const pincodeCheck = pincode ? await checkPincodeServiceability(db, pincode) : null;
  const resolvedBuyerState = buyerStateCode || pincodeCheck?.stateCode || null;

  const blockingReasons = [];
  let metalSubtotalPaise = 0;
  let diamondSubtotalPaise = 0;
  let makingSubtotalPaise = 0;
  let gstTotalPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let canCalculateTotals = true;

  const items = [];
  for (const row of rawItems) {
    const product = {
      id: row.id,
      is_demo: row.is_demo,
      making_charge_rule_id: row.making_charge_rule_id,
      gst_config_id: row.gst_config_id,
    };
    const variant = {
      id: row.variant_id,
      metal_type: row.metal_type,
      metal_purity: row.metal_purity,
      metal_weight_grams: row.metal_weight_grams,
      diamond_carat: row.diamond_carat,
      base_diamond_price_paise: row.base_diamond_price_paise,
    };

    if (row.is_demo === 1) {
      blockingReasons.push(`DEMO DATA item "${row.name}" cannot enter checkout.`);
      canCalculateTotals = false;
    }
    if (row.variant_is_active !== 1 || row.status !== 'active') {
      blockingReasons.push(`Item "${row.name}" (${row.sku}) is not currently active for sale.`);
      canCalculateTotals = false;
    }
    if (row.stock_qty < row.quantity) {
      blockingReasons.push(
        `Insufficient stock for "${row.name}" (${row.sku}): requested ${row.quantity}, available ${row.stock_qty}.`
      );
    }

    const breakup = await calculatePriceBreakup(db, product, variant, {
      buyerStateCode: resolvedBuyerState,
      sellerStateCode,
    });

    if (breakup.status !== 'calculated') {
      canCalculateTotals = false;
      blockingReasons.push(
        `Price is currently unavailable for "${row.name}". Please remove it from your bag or contact our concierge.`
      );
    } else {
      metalSubtotalPaise += (breakup.metalPricePaise ?? 0) * row.quantity;
      diamondSubtotalPaise += (breakup.diamondPricePaise ?? 0) * row.quantity;
      makingSubtotalPaise += (breakup.makingChargePaise ?? 0) * row.quantity;
      gstTotalPaise += (breakup.gstPaise ?? 0) * row.quantity;
      cgstPaise += (breakup.cgstPaise ?? 0) * row.quantity;
      sgstPaise += (breakup.sgstPaise ?? 0) * row.quantity;
      igstPaise += (breakup.igstPaise ?? 0) * row.quantity;
    }

    items.push({
      cartItemId: row.cartItemId,
      productId: row.id,
      variantId: row.variant_id,
      slug: row.slug,
      sku: row.sku,
      title: row.name,
      imageUrl: row.imageUrl || null,
      metalPurity: row.metal_purity,
      metalType: row.metal_type,
      ringSize: row.ring_size,
      engravingText: row.engravingText || null,
      quantity: row.quantity,
      isDemo: row.is_demo === 1,
      stockQty: row.stock_qty,
      unitBreakup: breakup,
      unitPricePaise: breakup.status === 'calculated' ? breakup.finalTotalPaise : null,
      lineTotalPaise:
        breakup.status === 'calculated' ? breakup.finalTotalPaise * row.quantity : null,
    });
  }

  // Coupon evaluation
  let couponInfo = null;
  let discountPaise = 0;
  const grossBeforeGst = canCalculateTotals
    ? metalSubtotalPaise + diamondSubtotalPaise + makingSubtotalPaise
    : null;

  if (cart.coupon_code) {
    try {
      couponInfo = await evaluateCoupon(db, cart.coupon_code, grossBeforeGst);
      discountPaise = couponInfo.discountPaise || 0;
    } catch (err) {
      blockingReasons.push(err.message);
    }
  }

  // Shipping threshold is strictly from approved settings (never invented)
  const freeShippingThreshold = await getApprovedSetting(db, 'free_shipping_threshold_paise');
  const shippingPaise = 0;

  let taxableAmountPaise = null;
  let finalTotalPaise = null;
  if (canCalculateTotals && grossBeforeGst !== null) {
    taxableAmountPaise = Math.max(0, grossBeforeGst - discountPaise);
    // Keep GST proportionally aligned with discounted taxable value
    const ratio = grossBeforeGst > 0 ? taxableAmountPaise / grossBeforeGst : 1;
    const adjustedGst = Math.round(gstTotalPaise * ratio);
    if (cgstPaise > 0 || sgstPaise > 0) {
      cgstPaise = Math.floor(adjustedGst / 2);
      sgstPaise = adjustedGst - cgstPaise;
      igstPaise = 0;
    } else if (igstPaise > 0) {
      igstPaise = adjustedGst;
    }
    gstTotalPaise = adjustedGst;
    finalTotalPaise = taxableAmountPaise + gstTotalPaise + shippingPaise;
  }

  if (pincode && pincodeCheck && !pincodeCheck.valid) {
    blockingReasons.push(pincodeCheck.message);
  }
  if (pincodeCheck && pincodeCheck.serviceable === false) {
    blockingReasons.push(pincodeCheck.message);
  }

  // Note: Local non-live payment methods (COD & Test Online Payment) are supported
  // when Razorpay live credentials are not yet configured.
  const canPlaceLocalOrder =
    blockingReasons.length === 0 && finalTotalPaise !== null && finalTotalPaise > 0;
  const razorpayReady = env.checkoutLiveEnabled && env.razorpay.isConfigured;

  const uniqueReasons = [...new Set(blockingReasons)];

  return {
    currency: 'INR',
    items,
    coupon: couponInfo,
    pincode: pincodeCheck,
    freeShippingThresholdPaise: freeShippingThreshold,
    totals: {
      metalSubtotalPaise: canCalculateTotals ? metalSubtotalPaise : null,
      diamondSubtotalPaise: canCalculateTotals ? diamondSubtotalPaise : null,
      makingSubtotalPaise: canCalculateTotals ? makingSubtotalPaise : null,
      discountPaise: canCalculateTotals ? discountPaise : null,
      taxableAmountPaise,
      gstPaise: canCalculateTotals ? gstTotalPaise : null,
      cgstPaise: canCalculateTotals && sellerStateCode && resolvedBuyerState ? cgstPaise : null,
      sgstPaise: canCalculateTotals && sellerStateCode && resolvedBuyerState ? sgstPaise : null,
      igstPaise: canCalculateTotals && sellerStateCode && resolvedBuyerState ? igstPaise : null,
      shippingPaise: canCalculateTotals ? shippingPaise : null,
      finalTotalPaise,
    },
    canProceedToPayment: canPlaceLocalOrder,
    razorpayReady,
    blockingReasons: uniqueReasons,
  };
}
