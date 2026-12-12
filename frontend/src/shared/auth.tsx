import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { clearSession, readSession, writeSession } from './api';
import type { AuthResponse, User } from './types';

interface AuthState {
  token: string | null;
  user: User | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  login: (response: AuthResponse) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Provides the persisted Stage Pass session to the whole app. */
export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, setState] = useState<AuthState>(() => {
    const stored = readSession<User>();
    return stored ? { token: stored.token, user: stored.user } : { token: null, user: null };
  });

  const login = useCallback((response: AuthResponse) => {
    writeSession({ token: response.token, user: response.user });
    setState({ token: response.token, user: response.user });
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setState({ token: null, user: null });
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
      login,
      logout,
      updateUser,
    }),
    [state, login, logout, updateUser],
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
