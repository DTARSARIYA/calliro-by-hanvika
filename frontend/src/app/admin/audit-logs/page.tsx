import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface AuditRow {
  id: number;
  action: string;
  entityType: string;
  entityId: string | null;
  adminEmail: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const { token, admin } = useAdminAuth();
  const [rows, setRows] = useState<AuditRow[]>([]);

  useEffect(() => {
    if (!token || admin?.role !== 'super_admin') return;
    apiFetch<AuditRow[]>('/admin/audit-logs', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setRows(res.data))
      .catch(() => setRows([]));
  }, [token, admin]);

  return (
    <AdminShell title="Admin Audit Logs">
      {admin?.role !== 'super_admin' ? (
        <p className="text-sm text-crimson">Restricted to super_admin role.</p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-stone">No audit entries yet.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 text-stone">{new Date(r.createdAt).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">{r.adminEmail || 'system'}</td>
                  <td className="px-4 py-3 font-sans tabular-nums text-ink">{r.action}</td>
                  <td className="px-4 py-3 text-stone">{r.entityType} {r.entityId ? `#${r.entityId}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
