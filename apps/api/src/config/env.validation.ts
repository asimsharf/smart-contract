/**
 * ChainLaunch API — Environment Validation
 * NestJS ConfigModule passes flat config (env file + process.env) to validate.
 */

export function validate(config: Record<string, unknown>): Record<string, unknown> {
  const missing: string[] = [];

  if (!config.DATABASE_URL) missing.push('DATABASE_URL');
  if (!config.JWT_ACCESS_SECRET) missing.push('JWT_ACCESS_SECRET');
  if (!config.JWT_REFRESH_SECRET) missing.push('JWT_REFRESH_SECRET');
  if (!config.ADMIN_JWT_ACCESS_SECRET) missing.push('ADMIN_JWT_ACCESS_SECRET');
  if (!config.ADMIN_JWT_REFRESH_SECRET) missing.push('ADMIN_JWT_REFRESH_SECRET');
  if (!config.CORS_ORIGIN) missing.push('CORS_ORIGIN');
  if (!config.RPC_URL) missing.push('RPC_URL');

  const chainId = parseInt(String(config.CHAIN_ID || '0'), 10);
  if (isNaN(chainId) || chainId < 1) {
    missing.push('CHAIN_ID (must be positive number)');
  }

  if (!config.METAMASK_MESSAGE_DOMAIN) missing.push('METAMASK_MESSAGE_DOMAIN');

  const bcryptRounds = parseInt(String(config.BCRYPT_SALT_ROUNDS || '0'), 10);
  if (isNaN(bcryptRounds) || bcryptRounds < 10) {
    missing.push('BCRYPT_SALT_ROUNDS (must be >= 10)');
  }

  if (missing.length > 0) {
    throw new Error(`Environment validation failed. Missing or invalid: ${missing.join(', ')}`);
  }

  return config;
}
