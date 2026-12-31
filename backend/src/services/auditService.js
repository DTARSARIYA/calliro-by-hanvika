/**
 * Writes sensitive admin actions to `admin_audit_logs`.
 */
export async function logAdminAction(db, { adminUserId, action, entityType, entityId = null, meta = null }) {
  try {
    await db.prepare(
      `INSERT INTO admin_audit_logs (admin_user_id, action, entity_type, entity_id, meta_json)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      adminUserId || null,
      action,
      entityType,
      entityId !== null ? String(entityId) : null,
      meta ? JSON.stringify(meta) : null
    );
  } catch (err) {
    console.error('[AuditLog ERROR]', err.message);
  }
}
