import { isAxiosError } from 'axios';

type ActivityApiErrorResponse = {
  message?: string;
  errors?: Record<string, string[] | string>;
};

export function getActivitySaveErrorMessage(error: unknown): string {
  if (!isAxiosError<ActivityApiErrorResponse>(error)) {
    return 'Unable to save this activity. Please retry.';
  }

  if (!error.response) {
    return 'Unable to reach HealthSync. Your activity is still available to retry.';
  }

  if (error.response.status === 401) {
    return 'Your session expired. Sign in again before saving this activity.';
  }

  if (error.response.status === 422) {
    const validationMessages = Object.values(error.response.data?.errors ?? {})
      .flatMap((messages) => Array.isArray(messages) ? messages : [messages]);

    return validationMessages.join(' ') || 'Please check the activity details and retry.';
  }

  return error.response.data?.message
    ?? 'Unable to save this activity. Please retry.';
}
