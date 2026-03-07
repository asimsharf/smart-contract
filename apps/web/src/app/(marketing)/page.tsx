import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ConnectWalletButton } from '@/components/wallet/connect-wallet-button';
import { PageContainer } from '@/components/layout/page-container';
import { APP_NAME } from '@/lib/constants';
import { fetchProjects } from '@/lib/api/projects';
import { ProjectCard } from '@/components/project/project-card';
import { Rocket, Shield, Zap, Wallet } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { data: projects } = await fetchProjects({
    limit: 3,
    status: 'PUBLISHED',
  }).catch(() => ({ data: [] }));

  const featuredProjects = Array.isArray(projects) ? projects : [];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-muted/30 to-background">
        <div className="absolute inset-0 -z-10 h-full w-full bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,hsl(var(--primary)/0.08),transparent)]" />
        <PageContainer className="py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              {APP_NAME}
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground md:text-xl">
              Web3 token launchpad. Discover projects, connect your wallet, and
              participate in token sales.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link href="/projects">
                <Button size="lg" className="min-w-[160px]">
                  Browse Projects
                </Button>
              </Link>
              <ConnectWalletButton variant="outline" size="lg" />
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Featured Projects */}
      {featuredProjects.length > 0 && (
        <section className="py-20 md:py-28">
          <PageContainer>
            <div className="mb-12">
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Featured Projects
              </h2>
              <p className="mt-2 text-muted-foreground">
                Explore active token launches
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
            <div className="mt-12 text-center">
              <Link href="/projects">
                <Button variant="outline" size="lg">
                  View all projects
                </Button>
              </Link>
            </div>
          </PageContainer>
        </section>
      )}

      {/* Why ChainLaunch */}
      <section className="border-t border-border/50 bg-muted/30 py-20 md:py-28">
        <PageContainer>
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              Why {APP_NAME}
            </h2>
            <p className="mt-4 text-muted-foreground">
              Production-style architecture. Wallet-based auth. On-chain
              verification.
            </p>
          </div>
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Rocket className="h-5 w-5" />}
              title="Launch Projects"
              description="Token sales with configurable caps and rates"
            />
            <FeatureCard
              icon={<Wallet className="h-5 w-5" />}
              title="Wallet Auth"
              description="Sign in with MetaMask, no passwords"
            />
            <FeatureCard
              icon={<Shield className="h-5 w-5" />}
              title="On-Chain"
              description="Verified transactions on-chain"
            />
            <FeatureCard
              icon={<Zap className="h-5 w-5" />}
              title="Fast"
              description="Built for speed and reliability"
            />
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="border-t border-border/50 py-20 md:py-28">
        <PageContainer>
          <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm md:p-12">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              Ready to participate?
            </h2>
            <p className="mt-4 text-muted-foreground">
              Connect your wallet and browse available projects.
            </p>
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link href="/projects">
                <Button size="lg">Get Started</Button>
              </Link>
              <ConnectWalletButton variant="outline" size="lg" />
            </div>
          </div>
        </PageContainer>
      </section>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/20 hover:bg-accent/50">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
