'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAdminAuthStore } from '@/stores/admin-auth.store';
import { PageContainer } from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  FolderKanban,
  Receipt,
  LogOut,
  ArrowLeft,
} from 'lucide-react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const adminToken = useAdminAuthStore((s) => s.accessToken);
  const clearAuth = useAdminAuthStore((s) => s.clearAuth);

  useEffect(() => {
    if (pathname?.startsWith('/admin') && !pathname?.startsWith('/admin/login')) {
      if (adminToken === null) {
        router.replace('/admin/login');
      }
    }
  }, [adminToken, pathname, router]);

  const handleLogout = () => {
    clearAuth();
    router.replace('/admin/login');
  };

  if (pathname?.startsWith('/admin/login')) {
    return <>{children}</>;
  }

  if (adminToken === null) {
    return (
      <PageContainer className="py-16">
        <div className="flex items-center justify-center">
          <p className="text-muted-foreground">Redirecting…</p>
        </div>
      </PageContainer>
    );
  }

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/projects', label: 'Projects', icon: FolderKanban },
    { href: '/admin/transactions', label: 'Transactions', icon: Receipt },
  ];

  return (
    <div className="min-h-screen border-t border-border">
      <div className="flex">
        <aside className="sticky top-16 h-[calc(100vh-4rem)] w-56 shrink-0 border-r border-border bg-muted/30 p-4">
          <nav className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname === item.href
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-8 border-t border-border pt-4">
            <Link
              href="/projects"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to site
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        </aside>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
