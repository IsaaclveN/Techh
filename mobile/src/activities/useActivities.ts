import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import type { ActivitiesResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';

export function useActivities() {
  const { token } = useAuth();

  return useQuery({
    queryKey: ['activities'],
    queryFn: async () => {
      const response = await api.get<ActivitiesResponse>('/activities');

      return response.data.data;
    },
    enabled: token !== null,
  });
}
