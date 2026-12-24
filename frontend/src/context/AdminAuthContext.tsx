import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'catalog_manager' | 'order_manager' | 'support';
  permissions: string[];
}

interface AdminAuthContextValue {
  token: string | null;
  admin: AdminUser | null;
  loading: boolean;
  setSession: (token: string, admin: AdminUser) => void;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);
const ADMIN_TOKEN_KEY = 'calliro_admin_token';

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (tok: string) => {
    try {
      const res = await apiFetch<AdminUser>('/admin/auth/me', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      setToken(tok);
      setAdmin(res.data);
    } catch {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (saved) loadMe(saved);
    else setLoading(false);
  }, [loadMe]);

  function setSession(newToken: string, user: AdminUser) {
    localStorage.setItem(ADMIN_TOKEN_KEY, newToken);
    setToken(newToken);
    setAdmin(user);
  }

  function logout() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setAdmin(null);
  }

  return (
    <AdminAuthContext.Provider value={{ token, admin, loading, setSession, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
