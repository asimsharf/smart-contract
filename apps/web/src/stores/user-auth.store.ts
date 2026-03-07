import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
        set({
          accessToken: access,
          refreshToken: refresh,
          userId,
          walletAddress: walletAddress ?? null,
        });
      },
      clearAuth: () => {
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
