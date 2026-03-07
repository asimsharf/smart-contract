/**
 * ChainLaunch API — Auth Response DTOs
 */

export class AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class UserAuthResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    status: string;
    walletAddress?: string;
    profile?: {
      displayName?: string;
      avatarUrl?: string;
    };
  };
}

export class AdminAuthResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  admin: {
    id: string;
    email: string;
    name?: string;
    role: string;
  };
}

export class NonceResponseDto {
  message: string;
  expiresAt: string;
}
