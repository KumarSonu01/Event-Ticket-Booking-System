import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { ApiError, apiFetch, clearSession, readSession, writeSession } from './api';
import type { AuthResponse, User } from './types';

interface AuthState {
  token: string | null;
  user: User | null;
  adminSessionPending: boolean;
  adminSessionError: string | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  login: (response: AuthResponse) => void;
  loginAdmin: (user: User) => void;
  logout: () => void;
  logoutAdmin: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Provides customer bearer sessions and the separate admin cookie session. */
export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const location = useLocation();
  const [state, setState] = useState<AuthState>(() => {
    const stored = readSession<User>();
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
      });

    return () => {
      active = false;
    };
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
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setState({ token: null, user: null, adminSessionPending: false, adminSessionError: null });
  }, []);

  const logoutAdmin = useCallback(async () => {
    await apiFetch<void>('/admin/auth/logout', { method: 'POST' });
    clearSession();
    setState({ token: null, user: null, adminSessionPending: false, adminSessionError: null });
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
      isAuthenticated: Boolean(state.user && (state.user.role === 'ADMIN' || state.token)),
      login,
      loginAdmin,
      logout,
      logoutAdmin,
      updateUser,
    }),
    [state, login, loginAdmin, logout, logoutAdmin, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Access the current auth session. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
