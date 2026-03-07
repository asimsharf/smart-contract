'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchTransactions } from '@/lib/api/transactions';
import { useUserAuthStore } from '@/stores/user-auth.store';

export function useUserTransactions(params: {
  page?: number;
  limit?: number;
  projectId?: string;
  status?: string;
} = {}) {
  const accessToken = useUserAuthStore((s) => s.accessToken);
  const enabled = !!accessToken;

  return useQuery({
    queryKey: ['user-transactions', params],
    queryFn: async () => {
      const res = await fetchTransactions(params);
      return { data: res.data, meta: res.meta };
    },
    enabled,
  });
}
