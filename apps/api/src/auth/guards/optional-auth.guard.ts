/**
 * ChainLaunch API — Optional Auth Guard for /auth/me
 * Tries user JWT first, then admin JWT. Attaches principal if either valid.
 */

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7);

    const userPayload = await this.tryUserToken(token);
    if (userPayload) {
      const user = await this.prisma.user.findFirst({
        where: { id: userPayload.sub, deletedAt: null },
        include: { profile: true, walletAccounts: true },
      });
      if (user && user.status === 'ACTIVE') {
        request.user = { id: user.id, type: 'user' as const, user };
        return true;
      }
    }

    const adminPayload = await this.tryAdminToken(token);
    if (adminPayload) {
      const admin = await this.prisma.adminUser.findFirst({
        where: { id: adminPayload.sub, deletedAt: null },
      });
      if (admin && admin.status === 'ACTIVE') {
        request.user = { id: admin.id, type: 'admin' as const, admin };
        return true;
      }
    }

    throw new UnauthorizedException('Invalid or expired token');
  }

  private async tryUserToken(token: string): Promise<{ sub: string } | null> {
    try {
      const payload = this.jwtService.verify<{ sub: string }>(token, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      });
      return payload?.sub ? payload : null;
    } catch {
      return null;
    }
  }

  private async tryAdminToken(token: string): Promise<{ sub: string } | null> {
    try {
      const payload = this.jwtService.verify<{ sub: string }>(token, {
        secret: this.configService.get<string>('ADMIN_JWT_ACCESS_SECRET'),
      });
      return payload?.sub ? payload : null;
    } catch {
      return null;
    }
  }
}
