import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  adminFetch,
  ApiError,
  clearAdminSession,
  clearSession,
  readAdminSession,
  readSession,
  writeAdminSession,
  writeSession,
} from './api';
import type { AuthResponse, User } from './types';

interface AuthState {
  token: string | null;
  user: User | null;
  adminUser: User | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (response: AuthResponse) => void;
  logout: () => void;
  loginAdminSession: (user: User) => void;
  logoutAdminSession: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides the customer bearer session and the separate admin cookie session
 * to the whole app. The two identities are stored and cleared independently.
 */
export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, setState] = useState<AuthState>(() => {
    const stored = readSession<User>();
    const storedAdmin = readAdminSession<User>();
    return {
      token: stored?.token ?? null,
      user: stored?.user ?? null,
      adminUser: storedAdmin?.user ?? null,
    };
  });

  // Re-check a cached admin identity against the API. The cookie is the source
  // of truth; an explicit 401/403 means the session was revoked or the admin
  // was demoted, so the cached profile is discarded.
  useEffect(() => {
    if (!state.adminUser) return undefined;

    let active = true;
    adminFetch<User>('/admin/auth/me')
      .then((adminUser) => {
        if (!active) return;
        if (adminUser.role !== 'ADMIN') {
          clearAdminSession();
          setState((current) => ({ ...current, adminUser: null }));
          return;
        }
        writeAdminSession(adminUser);
        setState((current) => ({ ...current, adminUser }));
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearAdminSession();
          setState((current) => ({ ...current, adminUser: null }));
        }
      });

    return () => {
      active = false;
    };
    // Only re-check the identity present at mount; later sign-ins are verified
    // by the login response itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback((response: AuthResponse) => {
    writeSession({ token: response.token, user: response.user });
    setState((current) => ({ ...current, token: response.token, user: response.user }));
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setState((current) => ({ ...current, token: null, user: null }));
  }, []);

  const loginAdminSession = useCallback((adminUser: User) => {
    writeAdminSession(adminUser);
    setState((current) => ({ ...current, adminUser }));
  }, []);

  const logoutAdminSession = useCallback(async () => {
    await adminFetch<void>('/admin/auth/logout', { method: 'POST' });
    clearAdminSession();
    setState((current) => ({ ...current, adminUser: null }));
  }, []);

  const updateUser = useCallback(
    (user: User) => {
      setState((current) => {
        if (!current.token) return current;
        writeSession({ token: current.token, user });
        return { ...current, user };
      });
    },
    [],
  );

  const value = useMemo(
    () => ({
      ...state,
      isAuthenticated: Boolean(state.token && state.user),
      isAdmin: Boolean(state.adminUser),
      login,
      logout,
      loginAdminSession,
      logoutAdminSession,
      updateUser,
    }),
    [state, login, logout, loginAdminSession, logoutAdminSession, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Access the current customer and admin sessions. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
