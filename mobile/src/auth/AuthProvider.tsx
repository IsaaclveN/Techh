import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import * as SecureStore from 'expo-secure-store';

import { api, AUTH_TOKEN_KEY, setUnauthorizedHandler } from '@/api/client';
import type { AuthResponse, MobileUser, ProfileResponse, VerifyEmailResponse } from '@/api/types';

export type SignUpDetails = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  birth_date: string;
  height_cm: number;
  weight_kg: number;
  profile_consent: true;
};

type AuthContextValue = {
  token: string | null;
  user: MobileUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (details: SignUpDetails) => Promise<boolean>;
  verifyEmail: (code: string) => Promise<void>;
  resendVerificationCode: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  updateUser: (user: MobileUser) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearLocalSession = useCallback(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY).catch(() => undefined);
    queryClient.clear();
    setToken(null);
    setUser(null);
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    try {
      const storedToken = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);

      if (!storedToken) {
        return;
      }

      setToken(storedToken);
      const response = await api.get<ProfileResponse>('/mobile/profile');
      setUser(response.data.data);
      queryClient.setQueryData(['mobileProfile'], response.data.data);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearLocalSession();
    });
    void Promise.resolve().then(restoreSession);

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearLocalSession, restoreSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await api.post<AuthResponse>('/mobile/login', {
      email,
      password,
      device_name: 'HealthSync Android',
    });
    const nextToken = response.data.data.token;

    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(response.data.data.user);

    return response.data.data.requires_verification === true;
  }, []);

  const signUp = useCallback(async (details: SignUpDetails) => {
    const response = await api.post<AuthResponse>('/mobile/register', {
      ...details,
      device_name: 'HealthSync Android',
    });
    const nextToken = response.data.data.token;

    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(response.data.data.user);

    return response.data.data.requires_verification === true;
  }, []);

  const verifyEmail = useCallback(async (code: string) => {
    const response = await api.post<VerifyEmailResponse>('/mobile/email/verify', { code });
    setUser(response.data.data.user);
    queryClient.setQueryData(['mobileProfile'], response.data.data.user);
  }, [queryClient]);

  const resendVerificationCode = useCallback(async () => {
    await api.post('/mobile/email/resend');
  }, []);

  const signOut = useCallback(async () => {
    await api.post('/mobile/logout').catch(() => undefined);
    await clearLocalSession();
  }, [clearLocalSession]);

  const deleteAccount = useCallback(
    async (password: string) => {
      await api.delete('/mobile/account', {
        data: { password },
      });
      await clearLocalSession();
    },
    [clearLocalSession],
  );

  const contextValue = useMemo(
    () => ({
      token,
      user,
      isLoading,
      signIn,
      signUp,
      verifyEmail,
      resendVerificationCode,
      signOut,
      deleteAccount,
      updateUser: setUser,
    }),
    [token, user, isLoading, signIn, signUp, verifyEmail, resendVerificationCode, signOut, deleteAccount],
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}
