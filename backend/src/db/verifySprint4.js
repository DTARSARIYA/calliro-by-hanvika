import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { getDb, closeDb } from '../config/db.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { seedDemoData } from './seed.js';

// Set an ephemeral test-only admin secret in memory if env lacks one
if (!env.adminJwtSecret) {
  env.adminJwtSecret = 'ephemeral_sprint4_test_admin_secret_only';
}

const db = getDb();
seedDemoData(db);

const testRole = db.prepare("SELECT id FROM admin_roles WHERE name = 'super_admin'").get();
const testAdminId = db
  .prepare(
    `INSERT INTO admin_users (name, email, password_hash, role_id, is_active)
     VALUES ('__S4_TEST_ADMIN__', '__s4_test_admin__@test.local', 'unused', ?, 1)
     ON CONFLICT(email) DO UPDATE SET is_active = 1
     RETURNING id`
  )
  .get(testRole.id).id;

function makeToken(role, sub = testAdminId) {
  return jwt.sign({ sub, scope: 'admin', email: `${role}@test.local`, name: role, role }, env.adminJwtSecret, {
    expiresIn: '1h',
  });
}

const app = createApp();
await new Promise((resolve, reject) => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}/api/v1`;
    const auth = (role) => ({ Authorization: `Bearer ${makeToken(role)}`, 'Content-Type': 'application/json' });

    try {
      // 1. Unauthenticated blocked
      assert.equal((await fetch(`${base}/admin/dashboard`)).status, 401);
      assert.equal((await fetch(`${base}/admin/pricing`)).status, 401);
      assert.equal((await fetch(`${base}/admin/products`)).status, 401);

      // 2. Dashboard accessible to all 4 roles
      for (const role of ['super_admin', 'catalog_manager', 'order_manager', 'support']) {
        const res = await fetch(`${base}/admin/dashboard`, { headers: auth(role) });
        assert.equal(res.status, 200, `Dashboard should allow ${role}`);
      }

      // 3. RBAC enforcement: pricing & coupons & audit-logs strictly super_admin ONLY
      for (const denied of ['catalog_manager', 'order_manager', 'support']) {
        assert.equal((await fetch(`${base}/admin/pricing`, { headers: auth(denied) })).status, 403);
        assert.equal((await fetch(`${base}/admin/coupons`, { headers: auth(denied) })).status, 403);
        assert.equal((await fetch(`${base}/admin/audit-logs`, { headers: auth(denied) })).status, 403);
      }
      assert.equal((await fetch(`${base}/admin/pricing`, { headers: auth('super_admin') })).status, 200);
      assert.equal((await fetch(`${base}/admin/coupons`, { headers: auth('super_admin') })).status, 200);
      assert.equal((await fetch(`${base}/admin/audit-logs`, { headers: auth('super_admin') })).status, 200);

      // 4. Orders restricted to super_admin, order_manager, support (NOT catalog_manager)
      assert.equal((await fetch(`${base}/admin/orders`, { headers: auth('catalog_manager') })).status, 403);
      assert.equal((await fetch(`${base}/admin/orders`, { headers: auth('order_manager') })).status, 200);
      assert.equal((await fetch(`${base}/admin/orders`, { headers: auth('support') })).status, 200);

      // 5. Demo product cannot be published as active
      const demo = db.prepare('SELECT id, category_id, name, slug FROM products WHERE is_demo = 1 LIMIT 1').get();
      const pubRes = await fetch(`${base}/admin/products/${demo.id}`, {
        method: 'PUT',
        headers: auth('super_admin'),
        body: JSON.stringify({
          categoryId: demo.category_id,
          name: demo.name,
          slug: demo.slug,
          status: 'active',
        }),
      });
      assert.equal(pubRes.status, 409);

      // 6. Certified order stage requires certificateReference
      const ordId = db
        .prepare("INSERT INTO orders (order_number, status, shipping_address_json, total_paise, currency) VALUES ('__S4_TEST__', 'crafting', '{}', 1000, 'INR')")
        .run().lastInsertRowid;
      try {
        const badCert = await fetch(`${base}/admin/orders/${ordId}/status`, {
          method: 'PATCH',
          headers: auth('order_manager'),
          body: JSON.stringify({ status: 'certified' }),
        });
        assert.equal(badCert.status, 400);

        const goodCert = await fetch(`${base}/admin/orders/${ordId}/status`, {
          method: 'PATCH',
          headers: auth('order_manager'),
          body: JSON.stringify({ status: 'certified', certificateReference: 'TEST-REF-ONLY' }),
        });
        assert.equal(goodCert.status, 200);
      } finally {
        db.prepare('DELETE FROM orders WHERE id = ?').run(ordId);
        db.prepare("DELETE FROM admin_audit_logs WHERE entity_type = 'order' AND entity_id = ?").run(String(ordId));
      }

      // 7. CSV report export
      const csvRes = await fetch(`${base}/admin/reports/sales.csv`, { headers: auth('super_admin') });
      assert.equal(csvRes.status, 200);
      assert.match(csvRes.headers.get('content-type') || '', /text\/csv/);
      const csvText = await csvRes.text();
      assert.ok(csvText.startsWith('order_number,status,payment_status,currency,'));
      assert.equal((await fetch(`${base}/admin/reports/sales.csv`, { headers: auth('support') })).status, 403);

      // 8. Diamond bulk import validation rejects invalid rows
      const badImp = await fetch(`${base}/admin/diamonds/import`, {
        method: 'POST',
        headers: auth('catalog_manager'),
        body: JSON.stringify({ rows: [{ sku: 'X', shape: 'Round', carat: -1 }] }),
      });
      assert.equal(badImp.status, 400);

      // 9. Public CMS endpoint
      const cmsRes = await fetch(`${base}/cms/home`);
      assert.equal(cmsRes.status, 200);

      console.log('[VerifySprint4] ALL PASS — Admin auth, 4-role RBAC matrix, demo-publish guard, certified-stage gate, diamond import validation, CSV export, and public CMS verified.');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      db.prepare('DELETE FROM admin_audit_logs WHERE admin_user_id = ?').run(testAdminId);
      db.prepare('DELETE FROM admin_users WHERE id = ?').run(testAdminId);
      server.close();
      closeDb();
    }
  });
});
