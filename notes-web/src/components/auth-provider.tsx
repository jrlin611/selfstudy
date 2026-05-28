"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { API_BASE, TOKEN_COOKIE, type ApiUser } from "@/lib/api-client";

type AuthState = {
  token: string | null;
  user: ApiUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function setTokenCookie(token: string | null) {
  if (typeof document === "undefined") return;
  document.cookie = token
    ? `${TOKEN_COOKIE}=${token}; path=/; max-age=86400; SameSite=Lax`
    : `${TOKEN_COOKIE}=; path=/; max-age=0`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const t = localStorage.getItem(TOKEN_COOKIE);
    if (!t) { setToken(null); setUser(null); setLoading(false); return; }
    const res = await fetch(`${API_BASE}/api/user/entitlement`, { headers: { Authorization: `Bearer ${t}` } });
    if (!res.ok) { localStorage.removeItem(TOKEN_COOKIE); setTokenCookie(null); setToken(null); setUser(null); setLoading(false); return; }
    const d = await res.json();
    setToken(t);
    setUser({ email: d.email, name: d.name, role: d.role, isPaid: Boolean(d.is_paid) });
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const d = await res.json();
      if (!res.ok) return { ok: false, error: d.error ?? "登录失败" };
      localStorage.setItem(TOKEN_COOKIE, d.token);
      setTokenCookie(d.token);
      setToken(d.token);
      setUser({ email: d.email, name: d.name, role: d.role, isPaid: Boolean(d.is_paid) });
      return { ok: true };
    } catch {
      return { ok: false, error: "无法连接后端，请先启动 python app.py" };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_COOKIE);
    setTokenCookie(null);
    setToken(null);
    setUser(null);
    window.location.href = "/";
  }, []);

  const value = useMemo(() => ({ token, user, loading, login, logout, refresh }), [token, user, loading, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
