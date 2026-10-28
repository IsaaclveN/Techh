import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import type {
  GoalPayload,
  GoalRecord,
  GoalResponse,
  GoalsResponse,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';

export function useGoals() {
  const { token } = useAuth();

  return useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const response = await api.get<GoalsResponse>('/goals');

      return response.data.data;
    },
    enabled: token !== null,
  });
}

function useInvalidateGoals() {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: ['goals'] });
}

export function useCreateGoal() {
  const invalidate = useInvalidateGoals();

  return useMutation({
    mutationFn: async (payload: GoalPayload) => {
      const response = await api.post<GoalResponse>('/goals', payload);

      return response.data.data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateGoal() {
  const invalidate = useInvalidateGoals();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<GoalPayload>;
    }) => {
      const response = await api.patch<GoalResponse>(`/goals/${id}`, payload);

      return response.data.data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteGoal() {
  const invalidate = useInvalidateGoals();

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/goals/${id}`);
    },
    onSuccess: invalidate,
  });
}

export type { GoalRecord };
