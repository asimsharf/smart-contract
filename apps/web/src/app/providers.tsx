'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, createConfig, http, injected } from 'wagmi';
import type { Config } from 'wagmi';
import { mainnet, hardhat } from 'wagmi/chains';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { ThemeProvider } from 'next-themes';
import { useEffect } from 'react';
import { CHAIN_ID } from '@/lib/constants';
import { useUserAuthStore } from '@/stores/user-auth.store';
import { useAdminAuthStore } from '@/stores/admin-auth.store';
import { setUserToken, setAdminToken } from '@/lib/api/client';
import '@rainbow-me/rainbowkit/styles.css';

const chain = CHAIN_ID === 31337 ? hardhat : mainnet;

const config = createConfig({
  chains: [chain],
  connectors: [injected()],
  transports: { [chain.id]: http() } as Record<typeof chain.id, ReturnType<typeof http>>,
}) as Config;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
    },
  },
});

function AuthHydration() {
  const userAccess = useUserAuthStore((s) => s.accessToken);
  const adminAccess = useAdminAuthStore((s) => s.accessToken);

  useEffect(() => {
    setUserToken(userAccess);
    setAdminToken(adminAccess);
  }, [userAccess, adminAccess]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <AuthHydration />
            {children}
          </ThemeProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
