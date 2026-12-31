/**
 * Calliro by Hanvika (India) — Configurable Pricing & GST Engine
 *
 * Rules:
 * - All money arithmetic uses INTEGER PAISE (1 INR = 100 paise) to prevent float drift.
 * - Never invents GST rates, HSN codes, metal rates, or making-charge formulas.
 * - Reads rates/rules exclusively from SQLite tables (`metal_rates`, `making_charge_rules`, `gst_configs`).
 * - When required config is missing, unconfigured, or Pending Client Approval,
 *   returns status = 'pending_configuration' with finalTotalPaise = null and lists missingConfigs.
 */

function computeMakingChargePaise(rule, metalPricePaise, weightGrams) {
  if (!rule || rule.is_configured !== 1 || rule.approval_status !== 'Approved') {
    return null;
  }
  if (!rule.rule_type || rule.value === null || rule.value === undefined) {
    return null;
  }

  let charge = 0;
  if (rule.rule_type === 'percentage') {
    charge = Math.round((metalPricePaise * Number(rule.value)) / 100);
  } else if (rule.rule_type === 'per_gram') {
    charge = Math.round(Number(weightGrams || 0) * Number(rule.value) * 100);
  } else if (rule.rule_type === 'fixed') {
    charge = Math.round(Number(rule.value) * 100);
  } else {
    return null;
  }

  if (rule.min_charge_paise !== null && rule.min_charge_paise !== undefined) {
    charge = Math.max(charge, Math.round(Number(rule.min_charge_paise)));
  }

  return charge;
}

/**
 * Computes transparent INR price breakup for a product + variant.
 * Optional `buyerStateCode` and `sellerStateCode` split GST into CGST+SGST (intra-state)
 * or IGST (inter-state).
 */
export async function calculatePriceBreakup(db, product, variant, options = {}) {
  const { buyerStateCode = null, sellerStateCode = null } = options;
  const missingConfigs = [];

  if (product.is_demo === 1) {
    return {
      status: 'demo_placeholder',
      currency: 'INR',
      isSellingPrice: false,
      message:
        'DEMO DATA placeholder — not an actual selling price. Live pricing requires client-approved rates, making charges, and GST configuration.',
      missingConfigs: ['demo_product_not_for_sale'],
      metalPricePaise: null,
      diamondPricePaise: null,
      makingChargePaise: null,
      subtotalPaise: null,
      gstRateBps: null,
      hsnCode: null,
      gstPaise: null,
      cgstPaise: null,
      sgstPaise: null,
      igstPaise: null,
      finalTotalPaise: null,
    };
  }

  // 1. Metal rate lookup
  const metalRateRow = await db
    .prepare(
      `SELECT rate_per_gram_paise, is_configured, approval_status
       FROM metal_rates
       WHERE metal_type = ? AND purity = ?`
    )
    .get(variant.metal_type, variant.metal_purity);

  let metalPricePaise = null;
  if (
    !metalRateRow ||
    metalRateRow.is_configured !== 1 ||
    metalRateRow.approval_status !== 'Approved' ||
    metalRateRow.rate_per_gram_paise === null
  ) {
    missingConfigs.push(`metal_rate:${variant.metal_type}:${variant.metal_purity}`);
  } else if (variant.metal_weight_grams === null || variant.metal_weight_grams === undefined) {
    missingConfigs.push('variant_metal_weight_grams');
  } else {
    metalPricePaise = Math.round(
      Number(variant.metal_weight_grams) * Number(metalRateRow.rate_per_gram_paise)
    );
  }

  // 2. Diamond price
  let diamondPricePaise = null;
  const hasDiamond = Number(variant.diamond_carat || 0) > 0;
  if (!hasDiamond) {
    diamondPricePaise = 0;
  } else if (variant.base_diamond_price_paise !== null && variant.base_diamond_price_paise !== undefined) {
    diamondPricePaise = Math.round(Number(variant.base_diamond_price_paise));
  } else {
    missingConfigs.push('variant_diamond_price');
  }

  // 3. Making charge rule lookup
  let makingRule = null;
  if (product.making_charge_rule_id) {
    makingRule = await db
      .prepare('SELECT * FROM making_charge_rules WHERE id = ? AND is_active = 1')
      .get(product.making_charge_rule_id);
  } else {
    makingRule = await db
      .prepare(
        "SELECT * FROM making_charge_rules WHERE is_active = 1 AND is_configured = 1 AND approval_status = 'Approved' ORDER BY id ASC LIMIT 1"
      )
      .get();
  }

  const makingChargePaise =
    metalPricePaise !== null
      ? computeMakingChargePaise(makingRule, metalPricePaise, variant.metal_weight_grams)
      : null;

  if (makingChargePaise === null) {
    missingConfigs.push('making_charge_rule');
  }

  // 4. GST configuration lookup
  let gstConfig = null;
  if (product.gst_config_id) {
    gstConfig = await db
      .prepare('SELECT * FROM gst_configs WHERE id = ? AND is_active = 1')
      .get(product.gst_config_id);
  } else {
    gstConfig = await db
      .prepare(
        "SELECT * FROM gst_configs WHERE is_active = 1 AND is_configured = 1 AND approval_status = 'Approved' ORDER BY id ASC LIMIT 1"
      )
      .get();
  }

  const gstReady =
    gstConfig &&
    gstConfig.is_configured === 1 &&
    gstConfig.approval_status === 'Approved' &&
    gstConfig.rate_bps !== null &&
    gstConfig.rate_bps !== undefined;

  if (!gstReady) {
    missingConfigs.push('gst_config');
  }

  if (missingConfigs.length > 0) {
    // If the admin explicitly entered a direct INR price (> 0) on this variant,
    // surface it immediately instead of hiding a valid product price behind a pending gate.
    // Never invent GST/making/metal breakup amounts when those rules are not configured.
    const directPricePaise = Number(variant.base_diamond_price_paise || 0);
    if (directPricePaise > 0) {
      return {
        status: 'calculated',
        currency: 'INR',
        isSellingPrice: true,
        message: 'Displayed price is the saved INR variant price. Configure metal rates, making charges, and GST for full tax breakup.',
        missingConfigs,
        metalPricePaise,
        diamondPricePaise: directPricePaise,
        makingChargePaise,
        subtotalPaise: directPricePaise,
        gstRateBps: gstReady ? Number(gstConfig.rate_bps) : null,
        hsnCode: gstReady ? gstConfig.hsn_code || null : null,
        gstPaise: null,
        cgstPaise: null,
        sgstPaise: null,
        igstPaise: null,
        finalTotalPaise: directPricePaise,
      };
    }

    return {
      status: 'pending_configuration',
      currency: 'INR',
      isSellingPrice: false,
      message: 'Price on request — configure a product price or approved metal/GST rules in Admin.',
      missingConfigs,
      metalPricePaise,
      diamondPricePaise,
      makingChargePaise,
      subtotalPaise: null,
      gstRateBps: gstReady ? Number(gstConfig.rate_bps) : null,
      hsnCode: gstReady ? gstConfig.hsn_code || null : null,
      gstPaise: null,
      cgstPaise: null,
      sgstPaise: null,
      igstPaise: null,
      finalTotalPaise: null,
    };
  }

  // 5. Final integer-paise calculation
  const subtotalPaise = metalPricePaise + diamondPricePaise + makingChargePaise;
  const gstRateBps = Number(gstConfig.rate_bps);
  let gstPaise;

  if (gstConfig.making_rate_bps !== null && gstConfig.making_rate_bps !== undefined) {
    const goodsTax = Math.round(((metalPricePaise + diamondPricePaise) * gstRateBps) / 10000);
    const makingTax = Math.round((makingChargePaise * Number(gstConfig.making_rate_bps)) / 10000);
    gstPaise = goodsTax + makingTax;
  } else {
    gstPaise = Math.round((subtotalPaise * gstRateBps) / 10000);
  }

  let cgstPaise = null;
  let sgstPaise = null;
  let igstPaise = null;
  if (buyerStateCode && sellerStateCode) {
    if (String(buyerStateCode).trim().toUpperCase() === String(sellerStateCode).trim().toUpperCase()) {
      cgstPaise = Math.floor(gstPaise / 2);
      sgstPaise = gstPaise - cgstPaise;
      igstPaise = 0;
    } else {
      cgstPaise = 0;
      sgstPaise = 0;
      igstPaise = gstPaise;
    }
  }

  return {
    status: 'calculated',
    currency: 'INR',
    isSellingPrice: true,
    message: null,
    missingConfigs: [],
    metalPricePaise,
    diamondPricePaise,
    makingChargePaise,
    subtotalPaise,
    gstRateBps,
    hsnCode: gstConfig.hsn_code || null,
    gstPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    finalTotalPaise: subtotalPaise + gstPaise,
  };
}
