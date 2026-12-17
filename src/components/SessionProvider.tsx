"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client";

export type ClientUser = { id: string; email: string; name: string | null; role: "USER" | "ADMIN"; plan: "FREE" | "PAYG" | "PRO" | "BUSINESS"; credits: number; planRenewsAt: string | null };

type Ctx = { user: ClientUser | null; loading: boolean; refresh: () => Promise<void>; setUser: (u: ClientUser | null) => void };

const SessionCtx = createContext<Ctx>({ user: null, loading: true, refresh: async () => {}, setUser: () => {} });

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: ClientUser | null }>("/api/auth/me");
      setUser(r.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return <SessionCtx.Provider value={{ user, loading, refresh, setUser }}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);
