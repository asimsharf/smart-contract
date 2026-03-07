import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAdminToken } from '@/lib/api/client';

interface AdminAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  adminId: string | null;
  email: string | null;
  setAuth: (access: string, refresh: string, adminId: string, email: string) => void;
  clearAuth: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      adminId: null,
      email: null,
      setAuth: (access, refresh, adminId, email) => {
        setAdminToken(access);
        set({
          accessToken: access,
          refreshToken: refresh,
          adminId,
          email,
        });
      },
      clearAuth: () => {
        setAdminToken(null);
        set({
          accessToken: null,
          refreshToken: null,
          adminId: null,
          email: null,
        });
      },
    }),
    { name: 'chainlaunch-admin-auth' }
  )
);
