'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '@/lib/api/users';
import { useUserAuthStore } from '@/stores/user-auth.store';

export function useDashboard() {
  const accessToken = useUserAuthStore((s) => s.accessToken);
  const enabled = !!accessToken;

  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await fetchDashboard();
      return res.data;
    },
    enabled,
  });
}
