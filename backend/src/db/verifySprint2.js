import assert from 'node:assert/strict';
import { getDb, closeDb } from '../config/db.js';
import { createApp } from '../app.js';
import { calculatePriceBreakup } from '../services/pricingService.js';
import { checkPincodeServiceability } from '../services/shippingService.js';
import { seedDemoData } from './seed.js';

const db = getDb();
seedDemoData(db);

// --- 1. Pricing Engine Tests ---
// A) Demo product MUST return demo_placeholder with null prices
const demoProduct = db.prepare('SELECT * FROM products WHERE is_demo = 1 LIMIT 1').get();
const demoVariant = db.prepare('SELECT * FROM product_variants WHERE product_id = ? LIMIT 1').get(demoProduct.id);
const demoBreakup = calculatePriceBreakup(db, demoProduct, demoVariant);
assert.equal(demoBreakup.status, 'demo_placeholder');
assert.equal(demoBreakup.isSellingPrice, false);
assert.equal(demoBreakup.finalTotalPaise, null);

// B) Non-demo product with missing DB config MUST return pending_configuration (no invented prices!)
const pendingBreakup = calculatePriceBreakup(
  db,
  { is_demo: 0, making_charge_rule_id: null, gst_config_id: null },
  { metal_type: 'yellow_gold', metal_purity: '18K', metal_weight_grams: 4, diamond_carat: 1, base_diamond_price_paise: 5000000 }
);
assert.equal(pendingBreakup.status, 'pending_configuration');
assert.equal(pendingBreakup.finalTotalPaise, null);
assert.ok(pendingBreakup.missingConfigs.includes('metal_rate:yellow_gold:18K'));
assert.ok(pendingBreakup.missingConfigs.includes('making_charge_rule'));
assert.ok(pendingBreakup.missingConfigs.includes('gst_config'));

// C) Exact integer-paise calculation verified inside a ROLLED-BACK transaction (leaves DB clean!)
db.exec('BEGIN IMMEDIATE;');
try {
  db.prepare(
    `INSERT INTO metal_rates (metal_type, purity, rate_per_gram_paise, is_configured, approval_status)
     VALUES ('yellow_gold', '18K', 500000, 1, 'Approved')`
  ).run(); // test-only 5000 INR/g
  const mkId = db
    .prepare(
      `INSERT INTO making_charge_rules (name, rule_type, value, is_configured, approval_status, is_active)
       VALUES ('__TEST_ONLY_PCT__', 'percentage', 10, 1, 'Approved', 1)`
    )
    .run().lastInsertRowid;
  const gstId = db
    .prepare(
      `INSERT INTO gst_configs (name, hsn_code, rate_bps, is_configured, approval_status, is_active)
       VALUES ('__TEST_ONLY_GST__', 'TEST', 300, 1, 'Approved', 1)`
    )
    .run().lastInsertRowid;

  // Intra-state (CGST + SGST)
  const intra = calculatePriceBreakup(
    db,
    { is_demo: 0, making_charge_rule_id: mkId, gst_config_id: gstId },
    { metal_type: 'yellow_gold', metal_purity: '18K', metal_weight_grams: 4, diamond_carat: 0.5, base_diamond_price_paise: 2000000 },
    { buyerStateCode: '27', sellerStateCode: '27' }
  );
  // metal = 4 * 500000 = 2,000,000; diamond = 2,000,000; making = 10% of metal = 200,000; subtotal = 4,200,000; gst 3% = 126,000; final = 4,326,000
  assert.equal(intra.status, 'calculated');
  assert.equal(intra.metalPricePaise, 2000000);
  assert.equal(intra.diamondPricePaise, 2000000);
  assert.equal(intra.makingChargePaise, 200000);
  assert.equal(intra.subtotalPaise, 4200000);
  assert.equal(intra.gstPaise, 126000);
  assert.equal(intra.cgstPaise, 63000);
  assert.equal(intra.sgstPaise, 63000);
  assert.equal(intra.igstPaise, 0);
  assert.equal(intra.finalTotalPaise, 4326000);

  // Inter-state (IGST)
  const inter = calculatePriceBreakup(
    db,
    { is_demo: 0, making_charge_rule_id: mkId, gst_config_id: gstId },
    { metal_type: 'yellow_gold', metal_purity: '18K', metal_weight_grams: 4, diamond_carat: 0.5, base_diamond_price_paise: 2000000 },
    { buyerStateCode: '29', sellerStateCode: '27' }
  );
  assert.equal(inter.cgstPaise, 0);
  assert.equal(inter.sgstPaise, 0);
  assert.equal(inter.igstPaise, 126000);
} finally {
  db.exec('ROLLBACK;');
}

// Confirm rollback left real DB with ZERO test rates/rules/GST configs
assert.equal(db.prepare('SELECT COUNT(*) AS c FROM metal_rates').get().c, 0);
assert.equal(db.prepare('SELECT COUNT(*) AS c FROM making_charge_rules').get().c, 0);
assert.equal(db.prepare('SELECT COUNT(*) AS c FROM gst_configs').get().c, 0);

// --- 2. Pincode Tests ---
const invalidPin = checkPincodeServiceability(db, '00123');
assert.equal(invalidPin.valid, false);
const validPin = checkPincodeServiceability(db, '400001');
assert.equal(validPin.valid, true);
assert.equal(validPin.liveEtaAvailable, false);
assert.match(validPin.message, /unavailable until courier integration/i);

// --- 3. API Endpoint Tests (All 11 categories, Search, Filters, Sort, PDP, Pincode) ---
const app = createApp();
await new Promise((resolve, reject) => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}/api/v1`;
    try {
      // Categories
      const catJson = await (await fetch(`${base}/categories`)).json();
      assert.equal(catJson.data.length, 11);

      // Collections
      const colJson = await (await fetch(`${base}/collections`)).json();
      assert.equal(colJson.success, true);

      // All products
      const allJson = await (await fetch(`${base}/products?limit=24`)).json();
      assert.equal(allJson.data.length, 11);
      assert.ok(allJson.meta.facets.purities.includes('14K'));
      assert.ok(allJson.meta.facets.purities.includes('18K'));
      assert.ok(allJson.meta.facets.purities.includes('22K'));

      // Filter by category
      const solJson = await (await fetch(`${base}/products?category=solitaires`)).json();
      assert.equal(solJson.data.length, 1);
      assert.equal(solJson.data[0].category.slug, 'solitaires');

      // Filter by purity 22K
      const p22Json = await (await fetch(`${base}/products?purity=22K`)).json();
      assert.ok(p22Json.data.length >= 1);
      assert.ok(p22Json.data.every((i) => i.availablePurities.includes('22K')));

      // Filter by shape Oval
      const ovalJson = await (await fetch(`${base}/products?shape=Oval`)).json();
      assert.ok(ovalJson.data.length >= 1);
      assert.ok(ovalJson.data.every((i) => i.availableShapes.includes('Oval')));

      // Filter by carat range
      const caratJson = await (await fetch(`${base}/products?minCarat=0.75&maxCarat=1.25`)).json();
      assert.ok(caratJson.data.length >= 1);

      // Filter by occasion
      const occJson = await (await fetch(`${base}/products?occasion=Bridal`)).json();
      assert.ok(occJson.data.length >= 1);
      assert.ok(occJson.data.every((i) => i.occasion === 'Bridal'));

      // Filter Ready to Ship
      const rtsJson = await (await fetch(`${base}/products?readyToShip=true`)).json();
      assert.ok(rtsJson.data.length >= 1);
      assert.ok(rtsJson.data.every((i) => i.isReadyToShip));

      // Search autocomplete
      const acJson = await (await fetch(`${base}/search/autocomplete?q=Solitaire`)).json();
      assert.ok(acJson.data.categories.length >= 1);
      assert.ok(acJson.data.products.length >= 1);

      // Price filter on demo products must exclude unpriced demo items cleanly
      const priceJson = await (await fetch(`${base}/products?minPrice=1000&maxPrice=50000`)).json();
      assert.equal(priceJson.data.length, 0);

      // PDP endpoint + zero fake certs invariant
      const pdpJson = await (await fetch(`${base}/products/demo-solitaires-sample`)).json();
      assert.equal(pdpJson.success, true);
      assert.equal(pdpJson.data.isDemo, true);
      assert.equal(pdpJson.data.certifications.hasIgiCert, false);
      assert.equal(pdpJson.data.certifications.hasSglCert, false);
      assert.equal(pdpJson.data.certifications.bisHallmarkCode, null);
      assert.equal(pdpJson.data.variants.length, 3);
      assert.equal(pdpJson.data.relatedProducts.length, 4);

      // Pincode endpoint
      const badPinRes = await fetch(`${base}/pincode/1234`);
      assert.equal(badPinRes.status, 400);
      const okPinRes = await fetch(`${base}/pincode/400001`);
      assert.equal(okPinRes.status, 200);

      console.log('[VerifySprint2] ALL PASS — Pricing engine (rolled-back math + missing/demo gates), Pincode validation, 11 categories, Search autocomplete, all facets, and PDP verified.');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      server.close();
      closeDb();
    }
  });
});
