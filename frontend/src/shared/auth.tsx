import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
<<<<<<< HEAD
import { useLocation } from 'react-router-dom';
import { ApiError, apiFetch, clearSession, readSession, writeSession } from './api';
=======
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
>>>>>>> origin/main
import type { AuthResponse, User } from './types';

interface AuthState {
  token: string | null;
  user: User | null;
<<<<<<< HEAD
  adminSessionPending: boolean;
  adminSessionError: string | null;
=======
  adminUser: User | null;
>>>>>>> origin/main
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (response: AuthResponse) => void;
  loginAdmin: (user: User) => void;
  logout: () => void;
<<<<<<< HEAD
  logoutAdmin: () => Promise<void>;
=======
  loginAdminSession: (user: User) => void;
  logoutAdminSession: () => Promise<void>;
>>>>>>> origin/main
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

<<<<<<< HEAD
/** Provides customer bearer sessions and the separate admin cookie session. */
=======
/**
 * Provides the customer bearer session and the separate admin cookie session
 * to the whole app. The two identities are stored and cleared independently.
 */
>>>>>>> origin/main
export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const location = useLocation();
  const [state, setState] = useState<AuthState>(() => {
    const stored = readSession<User>();
<<<<<<< HEAD
    const customerSession = stored?.user.role === 'CUSTOMER' ? stored : null;
    if (stored && !customerSession) {
      clearSession();
    }
    return {
      token: customerSession?.token ?? null,
      user: customerSession?.user ?? null,
      adminSessionPending: location.pathname === '/admin' && !customerSession,
      adminSessionError: null,
    };
  });

  useEffect(() => {
    if (location.pathname !== '/admin' || state.user || state.token) {
      return;
    }

    let active = true;
    setState((current) => ({ ...current, adminSessionPending: true, adminSessionError: null }));
    apiFetch<{ user: User }>('/admin/auth/session')
      .then(({ user }) => {
        if (active) {
          setState({
            token: null,
            user,
            adminSessionPending: false,
            adminSessionError: null,
          });
        }
      })
      .catch((caught: unknown) => {
        if (!active) return;
        const expectedAnonymous =
          caught instanceof ApiError && (caught.status === 401 || caught.status === 403);
        setState({
          token: null,
          user: null,
          adminSessionPending: false,
          adminSessionError: expectedAnonymous
            ? null
            : caught instanceof Error
              ? caught.message
              : 'Could not verify the admin session.',
        });
=======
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
>>>>>>> origin/main
      });

    return () => {
      active = false;
    };
<<<<<<< HEAD
  }, [location.pathname]);

  const login = useCallback((response: AuthResponse) => {
    writeSession({ token: response.token, user: response.user });
    setState({
      token: response.token,
      user: response.user,
      adminSessionPending: false,
      adminSessionError: null,
    });
  }, []);

  const loginAdmin = useCallback((user: User) => {
    clearSession();
    setState({ token: null, user, adminSessionPending: false, adminSessionError: null });
=======
    // Only re-check the identity present at mount; later sign-ins are verified
    // by the login response itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback((response: AuthResponse) => {
    writeSession({ token: response.token, user: response.user });
    setState((current) => ({ ...current, token: response.token, user: response.user }));
>>>>>>> origin/main
  }, []);

  const logout = useCallback(() => {
    clearSession();
<<<<<<< HEAD
    setState({ token: null, user: null, adminSessionPending: false, adminSessionError: null });
  }, []);

  const logoutAdmin = useCallback(async () => {
    await apiFetch<void>('/admin/auth/logout', { method: 'POST' });
    clearSession();
    setState({ token: null, user: null, adminSessionPending: false, adminSessionError: null });
=======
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
>>>>>>> origin/main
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
<<<<<<< HEAD
      isAuthenticated: Boolean(state.user && (state.user.role === 'ADMIN' || state.token)),
=======
      isAuthenticated: Boolean(state.token && state.user),
      isAdmin: Boolean(state.adminUser),
>>>>>>> origin/main
      login,
      loginAdmin,
      logout,
<<<<<<< HEAD
      logoutAdmin,
      updateUser,
    }),
    [state, login, loginAdmin, logout, logoutAdmin, updateUser],
=======
      loginAdminSession,
      logoutAdminSession,
      updateUser,
    }),
    [state, login, logout, loginAdminSession, logoutAdminSession, updateUser],
>>>>>>> origin/main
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
