/**
 * ChainLaunch API — Auth Module
 */

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserJwtStrategy } from './strategies/user-jwt.strategy';
import { AdminJwtStrategy } from './strategies/admin-jwt.strategy';
import { SignatureVerificationService } from './services/signature-verification.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'user-jwt' }),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserJwtStrategy,
    AdminJwtStrategy,
    SignatureVerificationService,
  ],
  exports: [AuthService],
})
export class AuthModule {}
