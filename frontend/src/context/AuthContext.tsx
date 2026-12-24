import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';

export interface CustomerProfile {
  id: number;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

interface AuthContextValue {
  token: string | null;
  customer: CustomerProfile | null;
  loading: boolean;
  setSession: (token: string, customer: CustomerProfile) => void;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const TOKEN_KEY = 'calliro_customer_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (tok: string) => {
    try {
      const res = await apiFetch<CustomerProfile>('/auth/me', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      setToken(tok);
      setCustomer(res.data);
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) {
      loadMe(saved);
    } else {
      setLoading(false);
    }
  }, [loadMe]);

  function setSession(newToken: string, profile: CustomerProfile) {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setCustomer(profile);
  }

  async function refreshProfile() {
    if (!token) return;
    await loadMe(token);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setCustomer(null);
  }

  return (
    <AuthContext.Provider value={{ token, customer, loading, setSession, refreshProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
