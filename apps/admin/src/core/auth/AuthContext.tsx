import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { configureClient } from '@/core/api/client';
import type { Instance } from '@/core/instance/instances';
import { clearAdminKey, readAdminKey, readInstance, saveAdminKey, saveInstance } from '@/core/storage/adminKey';

interface AuthState {
  /** The backend being worked on. */
  instance: Instance;
  /** The signed-in key for that instance, if any. */
  adminKey: string | null;
  signIn: (key: string) => void;
  signOut: () => void;
  /** Moves to another instance; its own key (if any) comes with it. */
  switchInstance: (instance: Instance) => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** The single source of auth state: the chosen instance and its admin key
 * for this tab. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [instance, setInstance] = useState<Instance>(() => readInstance());
  const [adminKey, setAdminKey] = useState<string | null>(() => readAdminKey(readInstance()));

  const signOut = useCallback(() => {
    clearAdminKey(instance);
    setAdminKey(null);
  }, [instance]);

  const signIn = useCallback(
    (key: string) => {
      saveAdminKey(instance, key);
      setAdminKey(key);
    },
    [instance],
  );

  const switchInstance = useCallback((next: Instance) => {
    saveInstance(next);
    setInstance(next);
    setAdminKey(readAdminKey(next));
  }, []);

  // Configured during render so the very first query already has the key.
  configureClient({ instance, adminKey, onUnauthorized: signOut });

  const value = useMemo(
    () => ({ instance, adminKey, signIn, signOut, switchInstance }),
    [instance, adminKey, signIn, signOut, switchInstance],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
