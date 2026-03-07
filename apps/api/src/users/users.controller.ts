/**
 * ChainLaunch API — Users Controller
 */

import { Controller, Get, Patch, Post, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserJwtAuthGuard } from '../auth/guards/user-jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { LinkWalletDto } from './dto/link-wallet.dto';

@Controller('users')
@UseGuards(UserJwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async me(@CurrentUser('id') userId: string) {
    const user = await this.usersService.getMe(userId);
    return { success: true, message: 'User', data: user };
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    const user = await this.usersService.updateProfile(userId, dto);
    return { success: true, message: 'Profile updated', data: user };
  }

  @Get('me/wallets')
  async getWallets(@CurrentUser('id') userId: string) {
    const wallets = await this.usersService.getWallets(userId);
    return { success: true, message: 'Wallets', data: wallets };
  }

  @Post('me/wallets')
  async linkWallet(
    @CurrentUser('id') userId: string,
    @Body() dto: LinkWalletDto,
  ) {
    const wallets = await this.usersService.linkWallet(userId, dto);
    return { success: true, message: 'Wallet linked', data: wallets };
  }

  @Get('me/dashboard')
  async getDashboard(@CurrentUser('id') userId: string) {
    const dashboard = await this.usersService.getDashboard(userId);
    return { success: true, message: 'Dashboard', data: dashboard };
  }
}
