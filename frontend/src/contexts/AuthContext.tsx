import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { authService } from '../services/authService';
import { AuthContext } from './authContextDef';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => authService.getUser());
  const loading = false;

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('collabcode:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('collabcode:unauthorized', handleUnauthorized);
    };
  }, []);

  const applyAuth = useCallback((response: AuthResponse) => {
    authService.saveAuth(response);
    setUser({
      userId: response.userId,
      username: response.username,
      email: response.email,
    });
  }, []);

  const login = useCallback(
    async (data: LoginRequest) => {
      const response = await authService.login(data);
      applyAuth(response);
    },
    [applyAuth]
  );

  const register = useCallback(
    async (data: RegisterRequest) => {
      const response = await authService.register(data);
      applyAuth(response);
    },
    [applyAuth]
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      const response = await authService.loginWithGoogle(credential);
      applyAuth(response);
    },
    [applyAuth]
  );

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
