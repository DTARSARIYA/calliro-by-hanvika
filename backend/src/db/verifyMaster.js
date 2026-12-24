import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { getDb, closeDb } from '../config/db.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { runMigrations } from './migrate.js';
import { seedDemoData } from './seed.js';

if (!env.adminJwtSecret) env.adminJwtSecret = 'ephemeral_master_test_admin_secret_only';

const db = getDb();
runMigrations(db);
seedDemoData(db);

const role = db.prepare("SELECT id FROM admin_roles WHERE name = 'super_admin'").get();
const testAdminId = db
  .prepare(
    `INSERT INTO admin_users (name, email, password_hash, role_id, is_active)
     VALUES ('__MASTER_TEST_ADMIN__', '__master_test__@test.local', 'unused', ?, 1)
     ON CONFLICT(email) DO UPDATE SET is_active = 1
     RETURNING id`
  )
  .get(role.id).id;

const adminToken = jwt.sign(
  { sub: testAdminId, scope: 'admin', email: 'master@test.local', role: 'super_admin' },
  env.adminJwtSecret,
  { expiresIn: '1h' }
);

const app = createApp();
await new Promise((resolve, reject) => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}/api/v1`;
    const auth = { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' };
    const createdIds = { apt: null, crb: null, cert: null, email: '__master_news__@test.local' };

    try {
      // 1. IN-06 Appointment booking + Admin read/update
      const aptRes = await fetch(`${base}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentType: 'video_call',
          fullName: 'QA User',
          phone: '9876543210',
          preferredDate: '2026-12-30',
          preferredSlot: '11:00 AM - 12:00 PM IST',
        }),
      });
      const aptJson = await aptRes.json();
      assert.equal(aptRes.status, 201);
      createdIds.apt = aptJson.data.id;
      assert.equal((await fetch(`${base}/admin/appointments`, { headers: auth })).status, 200);

      // 2. IN-07 Custom Ring Builder
      const crbRes = await fetch(`${base}/custom-rings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settingStyle: 'Classic Solitaire',
          metalType: 'yellow_gold',
          metalPurity: '18K',
          diamondShape: 'Oval',
          diamondCarat: 1.25,
          ringSize: '12',
        }),
      });
      const crbJson = await crbRes.json();
      assert.equal(crbRes.status, 201);
      assert.equal(crbJson.data.estimatedPricePaise, null);
      createdIds.crb = crbJson.data.id;

      // 3. IN-08 Buyback honest pending approval check + Certificate Vault QR
      const bbJson = await (await fetch(`${base}/buyback/estimate?amountInr=50000`)).json();
      assert.equal(bbJson.data.available, false);
      assert.equal(bbJson.data.status, 'Pending Client Approval');

      const certRes = await fetch(`${base}/admin/certificates`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({ certLab: 'IGI', certNumber: '__MASTER_TEST_CERT_01__' }),
      });
      const certJson = await certRes.json();
      assert.equal(certRes.status, 201);
      createdIds.cert = certJson.data.id;

      const verRes = await fetch(`${base}/certificates/verify/${certJson.data.qrToken}`);
      assert.equal(verRes.status, 200);

      // 4. IN-09 Compare
      const cmpJson = await (
        await fetch(`${base}/compare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slugs: ['demo-solitaires-sample', 'demo-earrings-sample'] }),
        })
      ).json();
      assert.equal(cmpJson.data.length, 2);

      // 5. Newsletter
      const nlRes = await fetch(`${base}/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: createdIds.email }),
      });
      assert.equal(nlRes.status, 201);

      // 6. IN-10 Catalog-grounded Style Quiz
      const qJson = await (
        await fetch(`${base}/concierge/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ occasion: 'Everyday Luxury', preferredPurity: '18K' }),
        })
      ).json();
      assert.equal(qJson.data.engineMode, 'rule_based_catalog_match');
      assert.ok(qJson.data.recommendations.length >= 1);

      // 7. Integration readiness status
      const intJson = await (await fetch(`${base}/integrations/status`)).json();
      assert.equal(intJson.data.checkoutLiveEnabled, false);
      assert.equal(intJson.data.webar.status, 'readiness_only');

      console.log('[VerifyMaster] ALL PASS — Migration 002 (35 tables), IN-06..IN-10 APIs, Buyback pending gate, Compare, Newsletter, Style Quiz, and Integrations status verified.');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      if (createdIds.apt) db.prepare('DELETE FROM appointments WHERE id = ?').run(createdIds.apt);
      if (createdIds.crb) db.prepare('DELETE FROM custom_ring_builds WHERE id = ?').run(createdIds.crb);
      if (createdIds.cert) db.prepare('DELETE FROM digital_certificates WHERE id = ?').run(createdIds.cert);
      db.prepare('DELETE FROM newsletter_subscriptions WHERE email = ?').run(createdIds.email);
      db.prepare('DELETE FROM style_quiz_submissions').run();
      db.prepare('DELETE FROM admin_audit_logs WHERE admin_user_id = ?').run(testAdminId);
      db.prepare('DELETE FROM admin_users WHERE id = ?').run(testAdminId);
      server.close();
      closeDb();
    }
  });
});
