'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchAdminDashboard } from '@/lib/api/admin';
import { useAdminAuthStore } from '@/stores/admin-auth.store';

export function useAdminDashboard() {
  const adminToken = useAdminAuthStore((s) => s.accessToken);
  const enabled = !!adminToken;

  return useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const res = await fetchAdminDashboard();
      return res.data;
    },
    enabled,
  });
}
