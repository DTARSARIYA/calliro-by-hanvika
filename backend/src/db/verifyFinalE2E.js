import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { getDb, closeDb } from '../config/db.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { UPLOADS_ROOT } from '../routes/admin/adminMedia.routes.js';

if (!env.adminJwtSecret) env.adminJwtSecret = 'ephemeral_final_e2e_secret_only';

const db = getDb();
const role = db.prepare("SELECT id FROM admin_roles WHERE name = 'super_admin'").get();
const adminId = db
  .prepare(
    `INSERT INTO admin_users (name, email, password_hash, role_id, is_active)
     VALUES ('__FINAL_E2E_ADMIN__', '__final_e2e__@test.local', 'unused', ?, 1)
     ON CONFLICT(email) DO UPDATE SET is_active = 1
     RETURNING id`
  )
  .get(role.id).id;
const tok = jwt.sign(
  { sub: adminId, scope: 'admin', email: '__final_e2e__@test.local', role: 'super_admin' },
  env.adminJwtSecret,
  { expiresIn: '15m' }
);

const category = db.prepare("SELECT id FROM categories WHERE slug = 'solitaires'").get();

// Valid 1x1 PNG base64
const tinyPngDataUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const app = createApp();
await new Promise((resolve, reject) => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}/api/v1`;
    const auth = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
    let prodId = null;

    try {
      // 1. Create draft product
      const pRes = await fetch(`${base}/admin/products`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          categoryId: category.id,
          name: '[E2E] Media Test Ring',
          slug: 'e2e-media-test-ring',
          status: 'draft',
        }),
      });
      const pJson = await pRes.json();
      assert.equal(pRes.status, 201);
      prodId = pJson.data.id;

      // 2. Upload 2 local images
      const img1 = await (
        await fetch(`${base}/admin/products/${prodId}/images`, {
          method: 'POST',
          headers: auth,
          body: JSON.stringify({ dataUrl: tinyPngDataUrl, originalFilename: 'one.png', altText: 'View 1' }),
        })
      ).json();
      const img2 = await (
        await fetch(`${base}/admin/products/${prodId}/images`, {
          method: 'POST',
          headers: auth,
          body: JSON.stringify({ dataUrl: tinyPngDataUrl, originalFilename: 'two.png', altText: 'View 2' }),
        })
      ).json();
      assert.equal(img1.success, true);
      assert.equal(img2.success, true);

      // Verify files actually written to disk
      const file1 = path.join(UPLOADS_ROOT, 'products', path.basename(img1.data.url));
      assert.equal(fs.existsSync(file1), true, 'Uploaded image 1 must exist on local disk');

      // 3. Reorder images (swap 2 before 1)
      const roRes = await fetch(`${base}/admin/products/${prodId}/images/reorder`, {
        method: 'PATCH',
        headers: auth,
        body: JSON.stringify({ imageIds: [img2.data.id, img1.data.id] }),
      });
      assert.equal(roRes.status, 200);

      const listImgs = await (
        await fetch(`${base}/admin/products/${prodId}/images`, { headers: auth })
      ).json();
      assert.equal(listImgs.data[0].id, img2.data.id, 'Image 2 should now be first');

      // 4. Reject invalid MIME type
      const badImg = await fetch(`${base}/admin/products/${prodId}/images`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          dataUrl: 'data:application/x-msdownload;base64,AAAA',
          originalFilename: 'evil.exe',
        }),
      });
      assert.equal(badImg.status, 400);

      // 5. Delete images (verifies disk cleanup!)
      assert.equal(
        (await fetch(`${base}/admin/products/${prodId}/images/${img1.data.id}`, { method: 'DELETE', headers: auth })).status,
        200
      );
      assert.equal(
        (await fetch(`${base}/admin/products/${prodId}/images/${img2.data.id}`, { method: 'DELETE', headers: auth })).status,
        200
      );
      assert.equal(fs.existsSync(file1), false, 'Deleted image file must be removed from disk');

      // 6. Get single admin product detail
      assert.equal((await fetch(`${base}/admin/products/${prodId}`, { headers: auth })).status, 200);

      // 7. Delete test product
      assert.equal((await fetch(`${base}/admin/products/${prodId}`, { method: 'DELETE', headers: auth })).status, 200);
      prodId = null;

      console.log('[VerifyFinalE2E] ALL PASS — Product create, multi-image local upload, disk persistence, reorder, MIME rejection, delete + disk cleanup, and single-product detail verified.');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      if (prodId) db.prepare('DELETE FROM products WHERE id = ?').run(prodId);
      db.prepare('DELETE FROM admin_audit_logs WHERE admin_user_id = ?').run(adminId);
      db.prepare('DELETE FROM admin_users WHERE id = ?').run(adminId);
      server.close();
      closeDb();
    }
  });
});
