import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/50 bg-muted/30">
      <div className="container flex flex-col items-center justify-between gap-6 px-4 py-8 md:flex-row md:px-6">
        <p className="text-center text-sm text-muted-foreground md:text-left">
          © {new Date().getFullYear()} {APP_NAME}. Production-style portfolio project.
        </p>
        <nav className="flex gap-6">
          <Link
            href="/projects"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Projects
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Home
          </Link>
        </nav>
      </div>
    </footer>
  );
}
