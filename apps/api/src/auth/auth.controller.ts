/**
 * ChainLaunch API — Auth Controller
 */

import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { Public } from '../common/decorators/public.decorator';
import { RequestWalletNonceDto } from './dto/request-wallet-nonce.dto';
import { VerifyWalletSignatureDto } from './dto/verify-wallet-signature.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { OptionalAuthGuard } from './guards/optional-auth.guard';
import { UserJwtAuthGuard } from './guards/user-jwt-auth.guard';
import { AdminJwtAuthGuard } from './guards/admin-jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ─── Wallet Auth (Public) ─────────────────────────────────────────────────

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('wallet/nonce')
  async requestNonce(@Body() dto: RequestWalletNonceDto) {
    const result = await this.authService.requestWalletNonce(dto.address);
    return {
      success: true,
      message: 'Nonce generated',
      data: {
        message: result.message,
        expiresAt: result.expiresAt.toISOString(),
      },
    };
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('wallet/verify')
  async verifyWallet(@Body() dto: VerifyWalletSignatureDto, @Req() req: Request) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip ?? req.socket?.remoteAddress;
    const result = await this.authService.verifyWalletSignature(
      dto.address,
      dto.signature,
      userAgent,
      ipAddress,
    );
    return { success: true, message: 'Authenticated', data: result };
  }

  // ─── User Token (Public) ──────────────────────────────────────────────────

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshUser(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshUserToken(dto.refreshToken);
    return { success: true, message: 'Token refreshed', data: result };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logoutUser(@Body() dto: RefreshTokenDto) {
    await this.authService.logoutUser(dto.refreshToken);
    return { success: true, message: 'Logged out' };
  }

  // ─── Admin Auth (Public) ───────────────────────────────────────────────────

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  async adminLogin(@Body() dto: AdminLoginDto, @Req() req: Request) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip ?? req.socket?.remoteAddress;
    const result = await this.authService.adminLogin(
      dto.email,
      dto.password,
      userAgent,
      ipAddress,
    );
    return { success: true, message: 'Admin authenticated', data: result };
  }

  @Public()
  @Post('admin/refresh')
  @HttpCode(HttpStatus.OK)
  async refreshAdmin(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshAdminToken(dto.refreshToken);
    return { success: true, message: 'Admin token refreshed', data: result };
  }

  @Public()
  @Post('admin/logout')
  @HttpCode(HttpStatus.OK)
  async logoutAdmin(@Body() dto: RefreshTokenDto) {
    await this.authService.logoutAdmin(dto.refreshToken);
    return { success: true, message: 'Admin logged out' };
  }

  // ─── Auth Me (Protected — User or Admin) ───────────────────────────────────

  @Get('me')
  @UseGuards(OptionalAuthGuard)
  async me(@Req() req: Request) {
    const principal = req.user as { type: 'user' | 'admin'; user?: unknown; admin?: unknown };

    if (principal.type === 'user' && principal.user) {
      const u = principal.user as { id: string; profile?: { displayName?: string; avatarUrl?: string }; walletAccounts?: { address: string; isPrimary: boolean }[] };
      const primaryWallet = u.walletAccounts?.find((w) => w.isPrimary) ?? u.walletAccounts?.[0];
      return {
        success: true,
        message: 'User',
        data: {
          type: 'user',
          id: u.id,
          profile: u.profile,
          walletAddress: primaryWallet?.address,
        },
      };
    }

    if (principal.type === 'admin' && principal.admin) {
      const a = principal.admin as { id: string; email: string; name?: string; role: string };
      return {
        success: true,
        message: 'Admin',
        data: {
          type: 'admin',
          id: a.id,
          email: a.email,
          name: a.name,
          role: a.role,
        },
      };
    }

    throw new Error('Invalid principal');
  }

  // ─── User-only / Admin-only me (alternative) ───────────────────────────────

  @Get('me/user')
  @UseGuards(UserJwtAuthGuard)
  async meUser(@Req() req: Request) {
    const { user } = req.user as { user: { id: string; profile?: unknown; walletAccounts?: { address: string; isPrimary: boolean }[] } };
    const primaryWallet = user.walletAccounts?.find((w) => w.isPrimary) ?? user.walletAccounts?.[0];
    return {
      success: true,
      message: 'User',
      data: {
        type: 'user',
        id: user.id,
        profile: user.profile,
        walletAddress: primaryWallet?.address,
      },
    };
  }

  @Get('me/admin')
  @UseGuards(AdminJwtAuthGuard)
  async meAdmin(@Req() req: Request) {
    const { admin } = req.user as { admin: { id: string; email: string; name?: string; role: string } };
    return {
      success: true,
      message: 'Admin',
      data: {
        type: 'admin',
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    };
  }
}
