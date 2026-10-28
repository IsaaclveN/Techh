import { isAxiosError } from 'axios';

type LaravelErrorResponse = {
  message?: string;
  errors?: Record<string, string[] | string>;
};

export type FieldErrors = Record<string, string>;

export function getFieldErrors(error: unknown): FieldErrors {
  if (!isAxiosError<LaravelErrorResponse>(error) || error.response?.status !== 422) {
    return {};
  }

  const errors = error.response.data?.errors ?? {};

  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) => {
      const firstMessage = Array.isArray(messages) ? messages[0] : messages;

      return firstMessage ? [[field, firstMessage]] : [];
    }),
  );
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!isAxiosError<LaravelErrorResponse>(error)) {
    return fallback;
  }

  if (!error.response) {
    return 'Unable to reach HealthSync. Check your connection and try again.';
  }

  if (error.response.status === 401) {
    return 'Invalid email or password.';
  }

  if (error.response.status === 422) {
    return error.response.data?.message ?? 'Please check the highlighted fields.';
  }

  return error.response.data?.message ?? fallback;
}
