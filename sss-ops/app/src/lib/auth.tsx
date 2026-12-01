import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, clearSession, loadSession, saveSession, setSignedOutHandler, type Role, type User } from "./api";
import { registerPush } from "./notifications";

type Ctx = { user: User | null; ready: boolean; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void>; can: (...roles: Role[]) => boolean };
const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setSignedOutHandler(() => setUser(null));
    loadSession().then((u) => { setUser(u); setReady(true); if (u) registerPush(); });
  }, []);
  const value: Ctx = {
    user, ready,
    signIn: async (email, password) => {
      const r = await api<{ accessToken: string; refreshToken: string; user: User }>("/auth/login", { body: { email: email.trim().toLowerCase(), password } });
      await saveSession(r.accessToken, r.refreshToken, r.user);
      setUser(r.user);
      registerPush();
    },
    signOut: async () => { await clearSession(); setUser(null); },
    can: (...roles) => !!user && (user.role === "DIRECTOR" || roles.includes(user.role)),
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
