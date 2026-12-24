import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { getDb, closeDb } from '../config/db.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { validateUploadMetadata } from '../services/storageService.js';

if (!env.adminJwtSecret) {
  env.adminJwtSecret = 'ephemeral_sprint5_test_admin_secret_only';
}

// 1. Storage validation checks
const okImg = validateUploadMetadata({
  kind: 'image',
  mimeType: 'image/webp',
  sizeBytes: 120000,
  originalFilename: 'ring.webp',
});
assert.ok(okImg.safeName.endsWith('.webp'));

assert.throws(() =>
  validateUploadMetadata({
    kind: 'image',
    mimeType: 'application/x-msdownload',
    sizeBytes: 500,
    originalFilename: 'bad.exe',
  })
);
assert.throws(() =>
  validateUploadMetadata({
    kind: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 20 * 1024 * 1024,
    originalFilename: 'huge.pdf',
  })
);

const db = getDb();
const role = db.prepare("SELECT id FROM admin_roles WHERE name = 'super_admin'").get();
const makeToken = (r) =>
  jwt.sign({ sub: role.id, scope: 'admin', email: `${r}@test.local`, name: r, role: r }, env.adminJwtSecret, {
    expiresIn: '1h',
  });

const app = createApp();
await new Promise((resolve, reject) => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}/api/v1`;
    try {
      // 2. Storage status endpoint (RBAC protected)
      assert.equal((await fetch(`${base}/admin/storage/status`)).status, 401);
      const stRes = await fetch(`${base}/admin/storage/status`, {
        headers: { Authorization: `Bearer ${makeToken('catalog_manager')}` },
      });
      assert.equal(stRes.status, 200);
      const stJson = await stRes.json();
      assert.equal(stJson.data.configured, false);

      // 3. Structured Sales/GST summary report (RBAC protected)
      assert.equal(
        (await fetch(`${base}/admin/reports/sales/summary`, {
          headers: { Authorization: `Bearer ${makeToken('catalog_manager')}` },
        })).status,
        403
      );
      const repRes = await fetch(`${base}/admin/reports/sales/summary`, {
        headers: { Authorization: `Bearer ${makeToken('super_admin')}` },
      });
      assert.equal(repRes.status, 200);
      const repJson = await repRes.json();
      assert.equal(repJson.data.currency, 'INR');
      assert.ok(repJson.data.buckets.paid);
      assert.ok(repJson.data.buckets.pending);
      assert.ok(repJson.data.buckets.failed);
      assert.ok(repJson.data.buckets.cancelled);

      console.log('[VerifySprint5] ALL PASS — Storage MIME/size validation, S3/R2 readiness endpoint, and structured sales/GST report summary verified.');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      server.close();
      closeDb();
    }
  });
});
