import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@/types/models';
import { api } from '@/api';

interface SessionCtx { session: Session | null; signIn: (email: string) => Promise<void>; signOut: () => void }
const Ctx = createContext<SessionCtx | null>(null);
const KEY = 'compteur.session';

function read(): Session | null {
  try { const v = sessionStorage.getItem(KEY); const p: unknown = v ? JSON.parse(v) : null;
    return p && typeof (p as Session).email === 'string' ? { email: (p as Session).email } : null; } catch { return null; }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(read);
  const signIn: SessionCtx['signIn'] = useCallback(async (email: string) => {
    const s: Session = await api.login(email);
    try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
    setSession(s);
  }, []);
  const signOut: SessionCtx['signOut'] = useCallback(() => {
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    setSession(null);
  }, []);
  const value: SessionCtx = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionCtx {
  const c: SessionCtx | null = useContext(Ctx);
  if (!c) throw new Error('useSession outside SessionProvider');
  return c;
}
