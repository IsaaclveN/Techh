import { create, isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

export const AUTH_TOKEN_KEY = 'healthsync.auth.token';

let unauthorizedHandler: (() => void) | null = null;
let serverOffsetMs = 0;

function recordServerDate(dateHeader: unknown): void {
  if (typeof dateHeader !== 'string') {
    return;
  }

  const parsed = Date.parse(dateHeader);
  if (!Number.isNaN(parsed)) {
    serverOffsetMs = parsed - Date.now();
  }
}

export function clampActivityWindow(
  startedAtIso: string,
  endedAtIso: string,
  minSpanSeconds: number,
): { started_at: string; ended_at: string } {
  let startMs = Date.parse(startedAtIso);
  let endMs = Date.parse(endedAtIso);

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return { started_at: startedAtIso, ended_at: endedAtIso };
  }

  const minSpanMs = Math.max(1, Math.ceil(minSpanSeconds)) * 1000 + 1000;
  if (endMs - startMs < minSpanMs) {
    startMs = endMs - minSpanMs;
  }

  const safeServerNowMs = Date.now() + serverOffsetMs - 2000;
  if (endMs > safeServerNowMs) {
    const shift = endMs - safeServerNowMs;
    startMs -= shift;
    endMs -= shift;
  }

  return {
    started_at: new Date(startMs).toISOString(),
    ended_at: new Date(endMs).toISOString(),
  };
}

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
  (response) => {
    recordServerDate(response.headers?.date);
    return response;
  },
  async (error: unknown) => {
    if (isAxiosError(error)) {
      recordServerDate(error.response?.headers?.date);

      if (error.response?.status === 401) {
        await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY).catch(() => undefined);
        unauthorizedHandler?.();
      }
    }

    return Promise.reject(error);
  },
);
