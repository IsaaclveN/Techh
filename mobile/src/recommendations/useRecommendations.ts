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
