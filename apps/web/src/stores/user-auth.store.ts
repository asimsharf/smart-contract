import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setUserToken } from '@/lib/api/client';

interface UserAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  walletAddress: string | null;
  setAuth: (access: string, refresh: string, userId: string, walletAddress?: string) => void;
  clearAuth: () => void;
}

export const useUserAuthStore = create<UserAuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      userId: null,
      walletAddress: null,
      setAuth: (access, refresh, userId, walletAddress) => {
        setUserToken(access);
        set({
          accessToken: access,
          refreshToken: refresh,
          userId,
          walletAddress: walletAddress ?? null,
        });
      },
      clearAuth: () => {
        setUserToken(null);
        set({
          accessToken: null,
          refreshToken: null,
          userId: null,
          walletAddress: null,
        });
      },
    }),
    { name: 'chainlaunch-user-auth' }
  )
);
