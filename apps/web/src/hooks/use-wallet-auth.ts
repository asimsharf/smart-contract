'use client';

import { useCallback } from 'react';
import { useSignMessage } from 'wagmi';
import { useAccount } from 'wagmi';
import { api } from '@/lib/api/client';
import { useUserAuthStore } from '@/stores/user-auth.store';

export function useWalletAuth() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const setAuth = useUserAuthStore((s) => s.setAuth);
  const clearAuth = useUserAuthStore((s) => s.clearAuth);

  const login = useCallback(async () => {
    if (!address || !isConnected) {
      throw new Error('Wallet not connected');
    }

    const { data: nonceData } = await api.post<{ message: string; expiresAt: string }>(
      '/auth/wallet/nonce',
      { address }
    );
    const message = nonceData.message;

    const signature = await signMessageAsync({ message });

    const { data: verifyData } = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: { id: string; walletAddress?: string };
    }>('/auth/wallet/verify', { address, signature });

    setAuth(
      verifyData.accessToken,
      verifyData.refreshToken,
      verifyData.user.id,
      verifyData.user.walletAddress ?? address
    );

    return verifyData;
  }, [address, isConnected, signMessageAsync, setAuth]);

  const logout = useCallback(async () => {
    const refreshToken = useUserAuthStore.getState().refreshToken;
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch {
        // ignore
      }
    }
    clearAuth();
  }, [clearAuth]);

  return {
    login,
    logout,
    address,
    isConnected,
  };
}
