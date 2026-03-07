'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ConnectWalletButton } from '@/components/wallet/connect-wallet-button';
import { useUserAuthStore } from '@/stores/user-auth.store';
import { useAdminAuthStore } from '@/stores/admin-auth.store';
import { APP_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const accessToken = useUserAuthStore((s) => s.accessToken);
  const adminToken = useAdminAuthStore((s) => s.accessToken);

  const navLinks = [
    { href: '/projects', label: 'Projects' },
    ...(accessToken ? [{ href: '/dashboard', label: 'Dashboard' }] : []),
    ...(adminToken ? [{ href: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          className="flex items-center text-lg font-semibold transition-opacity hover:opacity-80"
        >
          {APP_NAME}
        </Link>
        <nav className="flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                pathname?.startsWith(link.href)
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="ml-2">
            <ConnectWalletButton />
          </div>
        </nav>
      </div>
    </header>
  );
}
