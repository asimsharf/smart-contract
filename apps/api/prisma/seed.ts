/**
 * ChainLaunch API — Production-style Seed Script
 * Deterministic, readable data for testing dashboard/admin flows.
 *
 * Admin login: admin@chainlaunch.io / Admin123!
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'admin@chainlaunch.io';
const ADMIN_PASSWORD = 'Admin123!';

async function main() {
  console.log('Seeding ChainLaunch...');

  // ─── Admin User ─────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await prisma.adminUser.upsert({
    where: { email: ADMIN_EMAIL },
    create: {
      email: ADMIN_EMAIL,
      passwordHash,
      name: 'ChainLaunch Admin',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
    update: { passwordHash, name: 'ChainLaunch Admin', role: 'SUPER_ADMIN' },
  });
  console.log('Admin user:', admin.email);

  // ─── Demo Users + Profiles + Wallets ────────────────────────────────────
  const demoUsers = [
    {
      wallet: '0x1111111111111111111111111111111111111111',
      profile: { displayName: 'Alice', bio: 'Web3 enthusiast' },
    },
    {
      wallet: '0x2222222222222222222222222222222222222222',
      profile: { displayName: 'Bob', bio: 'DeFi builder' },
    },
    {
      wallet: '0x3333333333333333333333333333333333333333',
      profile: { displayName: 'Carol', bio: 'Launchpad supporter' },
    },
  ];

  const userIdToWallet = new Map<string, string>();
  for (const u of demoUsers) {
    const addr = u.wallet.toLowerCase();
    const existing = await prisma.walletAccount.findUnique({
      where: { address_chainId: { address: addr, chainId: 31337 } },
    });
    if (existing) {
      userIdToWallet.set(existing.userId, addr);
      continue;
    }
    const user = await prisma.user.create({
      data: {
        status: 'ACTIVE',
        profile: { create: u.profile },
        walletAccounts: {
          create: {
            address: addr,
            chainId: 31337,
            isPrimary: true,
          },
        },
      },
    });
    userIdToWallet.set(user.id, addr);
  }
  const userIds = Array.from(userIdToWallet.keys());
  console.log('Demo users:', userIds.length);

  // ─── Projects (mixed statuses) ──────────────────────────────────────────
  const projectData = [
    {
      title: 'MetaToken Launch',
      slug: 'metatoken-launch',
      description: 'First community token on ChainLaunch.',
      shortDescription: 'Community token launch',
      status: 'PUBLISHED' as const,
      totalRaised: 1500,
      softCap: 1000,
      hardCap: 10000,
      chainId: 31337,
      tokenSymbol: 'META',
      tokenName: 'MetaToken',
    },
    {
      title: 'DeFi Protocol Alpha',
      slug: 'defi-protocol-alpha',
      description: 'Early-stage DeFi protocol raising funds.',
      shortDescription: 'DeFi protocol',
      status: 'DRAFT' as const,
      totalRaised: 0,
      softCap: 5000,
      hardCap: 50000,
      chainId: 31337,
      tokenSymbol: 'DFI',
      tokenName: 'DeFi Alpha',
    },
    {
      title: 'NFT Collection Drop',
      slug: 'nft-collection-drop',
      description: 'Exclusive NFT collection for early backers.',
      shortDescription: 'NFT drop',
      status: 'PUBLISHED' as const,
      totalRaised: 800,
      softCap: 500,
      hardCap: 5000,
      chainId: 31337,
      tokenSymbol: 'NFT',
      tokenName: 'Collection Token',
    },
  ];

  const projectIds: string[] = [];
  for (const p of projectData) {
    const proj = await prisma.project.upsert({
      where: { slug: p.slug },
      create: {
        ...p,
        totalRaised: p.totalRaised,
        createdBy: admin.id,
        updatedBy: admin.id,
        publishedAt: p.status === 'PUBLISHED' ? new Date() : null,
      },
      update: {
        status: p.status,
        totalRaised: p.totalRaised,
        publishedAt: p.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    projectIds.push(proj.id);
  }
  console.log('Projects:', projectIds.length);

  // ─── Transactions (mixed statuses) ───────────────────────────────────────
  const publishedProjectIds = projectIds.filter((_, i) => projectData[i].status === 'PUBLISHED');
  const txData: Array<{ userId: string; projectId: string; amount: number; status: string; txHash: string }> = [];

  if (publishedProjectIds.length >= 1 && userIds.length >= 2) {
    txData.push(
      { userId: userIds[0], projectId: publishedProjectIds[0], amount: 500, status: 'CONFIRMED', txHash: '0xabc1000000000000000000000000000000000000000000000000000000000001' },
      { userId: userIds[1], projectId: publishedProjectIds[0], amount: 1000, status: 'CONFIRMED', txHash: '0xabc2000000000000000000000000000000000000000000000000000000000002' },
      { userId: userIds[0], projectId: publishedProjectIds[0], amount: 200, status: 'PENDING', txHash: '0xabc3000000000000000000000000000000000000000000000000000000000003' },
    );
  }
  if (publishedProjectIds.length >= 2 && userIds.length >= 1) {
    txData.push(
      { userId: userIds[0], projectId: publishedProjectIds[1], amount: 800, status: 'CONFIRMED', txHash: '0xdef1000000000000000000000000000000000000000000000000000000000001' },
    );
  }

  for (const t of txData) {
    const walletAddress = userIdToWallet.get(t.userId) ?? '0x0000000000000000000000000000000000000000';
    await prisma.transaction.upsert({
      where: { txHash: t.txHash },
      create: {
        userId: t.userId,
        projectId: t.projectId,
        amount: t.amount,
        walletAddress,
        chainId: 31337,
        status: t.status as 'CONFIRMED' | 'PENDING' | 'SUBMITTED',
        txHash: t.txHash,
      },
      update: {},
    });
  }
  console.log('Transactions:', txData.length);

  // ─── Platform Settings ──────────────────────────────────────────────────
  const settings = [
    { key: 'site_name', valueJson: 'ChainLaunch', isPublic: true, category: 'general', description: 'Platform display name' },
    { key: 'maintenance_mode', valueJson: false, isPublic: true, category: 'general', description: 'Maintenance mode flag' },
    { key: 'max_contribution_usd', valueJson: 10000, isPublic: true, category: 'limits', description: 'Max contribution per user (USD)' },
    { key: 'admin_notify_email', valueJson: 'ops@chainlaunch.io', isPublic: false, category: 'admin', description: 'Admin notification email' },
  ];

  for (const s of settings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      create: s,
      update: { valueJson: s.valueJson, isPublic: s.isPublic, category: s.category, description: s.description },
    });
  }
  console.log('Platform settings:', settings.length);

  console.log('Seed complete.');
  console.log('Admin login: ' + ADMIN_EMAIL + ' / ' + ADMIN_PASSWORD);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
