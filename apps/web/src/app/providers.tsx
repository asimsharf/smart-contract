'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, createConfig, http, injected } from 'wagmi';
import type { Config } from 'wagmi';
import { mainnet, hardhat } from 'wagmi/chains';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { ThemeProvider } from 'next-themes';
import { CHAIN_ID } from '@/lib/constants';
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
      retry: (failureCount, error) => {
        const status = (error as { status?: number })?.status;
        if (status === 429) return false;
        return failureCount < 3;
      },
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            {children}
          </ThemeProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
