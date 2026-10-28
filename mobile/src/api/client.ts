import { create, isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

export const AUTH_TOKEN_KEY = 'healthsync.auth.token';

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const api = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY).catch(() => undefined);
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  },
);
