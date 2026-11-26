import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';

export type Recommendation = {
  type: string;
  title: string;
  body: string;
  evidence: string;
  meta?: { suggested_minutes?: number };
};

export type CheckInStatus = {
  due: boolean;
  last_checkin_at: string | null;
  days_since: number | null;
  interval_days: number;
};

export type RecommendationsResult = {
  status: 'ok' | 'insufficient_data';
  activity_count: number;
  model: {
    method: string;
    minimum_activities: number;
    clusters?: number;
    silhouette?: number;
    weeks_analyzed?: number;
  };
  check_in?: CheckInStatus;
  recommendations: Recommendation[];
};

type RecommendationsResponse = {
  data: RecommendationsResult;
};

export function useRecommendations() {
  const { token } = useAuth();

  return useQuery({
    queryKey: ['recommendations'],
    queryFn: async () => {
      const response = await api.get<RecommendationsResponse>('/recommendations');

      return response.data.data;
    },
    enabled: token !== null,
  });
}
