/**
 * ChainLaunch API — Auth Service
 * Wallet nonce/verify, user/admin sessions, token management.
 */

import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { SignatureVerificationService } from './services/signature-verification.service';
import { hashRefreshToken, generateSecureNonce } from './utils/hash.util';
import { UserStatus } from '@prisma/client';

const USER_TOKEN_EXPIRES_IN = '15m';
const USER_REFRESH_EXPIRES_IN = '7d';
const ADMIN_TOKEN_EXPIRES_IN = '15m';
const ADMIN_REFRESH_EXPIRES_IN = '7d';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly signatureVerification: SignatureVerificationService,
  ) {}

  // ─── Wallet Nonce ─────────────────────────────────────────────────────────

  async requestWalletNonce(address: string): Promise<{ message: string; expiresAt: Date }> {
    const normalizedAddress = address.toLowerCase();
    const nonce = generateSecureNonce();
    const domain = this.configService.get<string>('METAMASK_MESSAGE_DOMAIN', 'localhost');
    const message = `${domain} wants you to sign in with your Ethereum account:\n${normalizedAddress}\n\nSign in to ChainLaunch\n\nNonce: ${nonce}`;

    const expiresInMinutes = this.configService.get<number>('NONCE_EXPIRES_IN_MINUTES', 5);
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    await this.prisma.walletNonce.deleteMany({
      where: { address: normalizedAddress },
    });

    await this.prisma.walletNonce.create({
      data: {
        address: normalizedAddress,
        nonce,
        message,
        expiresAt,
      },
    });

    return { message, expiresAt };
  }

  // ─── Wallet Verify ───────────────────────────────────────────────────────

  async verifyWalletSignature(
    address: string,
    signature: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const normalizedAddress = address.toLowerCase();

    const nonceRecord = await this.prisma.walletNonce.findFirst({
      where: { address: normalizedAddress },
      orderBy: { createdAt: 'desc' },
    });

    if (!nonceRecord) {
      throw new BadRequestException('No nonce found. Request a new one.');
    }
    if (nonceRecord.usedAt) {
      throw new BadRequestException('Nonce already used. Request a new one.');
    }
    if (new Date() > nonceRecord.expiresAt) {
      await this.prisma.walletNonce.delete({ where: { id: nonceRecord.id } });
      throw new BadRequestException('Nonce expired. Request a new one.');
    }

    const result = await this.signatureVerification.verify(
      nonceRecord.message,
      signature,
      normalizedAddress,
    );

    if (!result.valid) {
      throw new UnauthorizedException(result.error ?? 'Invalid signature');
    }

    await this.prisma.walletNonce.update({
      where: { id: nonceRecord.id },
      data: { usedAt: new Date() },
    });

    let user = await this.prisma.user.findFirst({
      where: {
        walletAccounts: {
          some: { address: normalizedAddress },
        },
        deletedAt: null,
      },
      include: { profile: true, walletAccounts: true },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          status: UserStatus.ACTIVE,
          profile: { create: {} },
          walletAccounts: {
            create: {
              address: normalizedAddress,
              chainId: parseInt(String(this.configService.get('CHAIN_ID') ?? 31337), 10),
              isPrimary: true,
            },
          },
        },
        include: { profile: true, walletAccounts: true },
      });
    }
    // User found by wallet — address already linked. Never create duplicate.
    // If address were linked to another user, findFirst would have returned that user.

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastSeenAt: new Date() },
    });

    const accessToken = this.jwtService.sign(
      { sub: user.id, type: 'user' },
      {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: USER_TOKEN_EXPIRES_IN,
      },
    );

    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'user', jti: generateSecureNonce() },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: USER_REFRESH_EXPIRES_IN,
      },
    );

    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: refreshExpiresAt,
        userAgent,
        ipAddress,
      },
    });

    const primaryWallet = user.walletAccounts.find((w) => w.isPrimary) ?? user.walletAccounts[0];

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: {
        id: user.id,
        status: user.status,
        walletAddress: primaryWallet?.address,
        profile: user.profile
          ? {
              displayName: user.profile.displayName,
              avatarUrl: user.profile.avatarUrl,
            }
          : undefined,
      },
    };
  }

  // ─── User Refresh ─────────────────────────────────────────────────────────

  async refreshUserToken(refreshToken: string) {
    const payload = this.jwtService.verify(refreshToken, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
    });

    if (payload.type !== 'user') {
      throw new UnauthorizedException('Invalid token type');
    }

    const hash = hashRefreshToken(refreshToken);
    const session = await this.prisma.userSession.findFirst({
      where: {
        refreshTokenHash: hash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: { include: { profile: true } } },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const newAccessToken = this.jwtService.sign(
      { sub: session.userId, type: 'user' },
      {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: USER_TOKEN_EXPIRES_IN,
      },
    );

    const newRefreshToken = this.jwtService.sign(
      { sub: session.userId, type: 'user', jti: generateSecureNonce() },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: USER_REFRESH_EXPIRES_IN,
      },
    );

    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.userSession.create({
      data: {
        userId: session.userId,
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: refreshExpiresAt,
        userAgent: session.userAgent,
        ipAddress: session.ipAddress,
      },
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: 900,
    };
  }

  // ─── User Logout ──────────────────────────────────────────────────────────

  async logoutUser(refreshToken: string): Promise<void> {
    const hash = hashRefreshToken(refreshToken);
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: hash },
      data: { revokedAt: new Date() },
    });
  }

  // ─── Admin Login ──────────────────────────────────────────────────────────

  async adminLogin(
    email: string,
    password: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const admin = await this.prisma.adminUser.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });

    if (!admin || admin.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = this.jwtService.sign(
      { sub: admin.id, type: 'admin', email: admin.email, role: admin.role },
      {
        secret: this.configService.get<string>('ADMIN_JWT_ACCESS_SECRET'),
        expiresIn: ADMIN_TOKEN_EXPIRES_IN,
      },
    );

    const refreshToken = this.jwtService.sign(
      { sub: admin.id, type: 'admin', jti: generateSecureNonce() },
      {
        secret: this.configService.get<string>('ADMIN_JWT_REFRESH_SECRET'),
        expiresIn: ADMIN_REFRESH_EXPIRES_IN,
      },
    );

    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.adminSession.create({
      data: {
        adminUserId: admin.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: refreshExpiresAt,
        userAgent,
        ipAddress,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    };
  }

  // ─── Admin Refresh ───────────────────────────────────────────────────────

  async refreshAdminToken(refreshToken: string) {
    const payload = this.jwtService.verify(refreshToken, {
      secret: this.configService.get<string>('ADMIN_JWT_REFRESH_SECRET'),
    });

    if (payload.type !== 'admin') {
      throw new UnauthorizedException('Invalid token type');
    }

    const hash = hashRefreshToken(refreshToken);
    const session = await this.prisma.adminSession.findFirst({
      where: {
        refreshTokenHash: hash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { adminUser: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.adminSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const newAccessToken = this.jwtService.sign(
      {
        sub: session.adminUserId,
        type: 'admin',
        email: session.adminUser.email,
        role: session.adminUser.role,
      },
      {
        secret: this.configService.get<string>('ADMIN_JWT_ACCESS_SECRET'),
        expiresIn: ADMIN_TOKEN_EXPIRES_IN,
      },
    );

    const newRefreshToken = this.jwtService.sign(
      { sub: session.adminUserId, type: 'admin', jti: generateSecureNonce() },
      {
        secret: this.configService.get<string>('ADMIN_JWT_REFRESH_SECRET'),
        expiresIn: ADMIN_REFRESH_EXPIRES_IN,
      },
    );

    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.adminSession.create({
      data: {
        adminUserId: session.adminUserId,
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: refreshExpiresAt,
        userAgent: session.userAgent,
        ipAddress: session.ipAddress,
      },
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: 900,
    };
  }

  // ─── Admin Logout ─────────────────────────────────────────────────────────

  async logoutAdmin(refreshToken: string): Promise<void> {
    const hash = hashRefreshToken(refreshToken);
    await this.prisma.adminSession.updateMany({
      where: { refreshTokenHash: hash },
      data: { revokedAt: new Date() },
    });
  }
}
