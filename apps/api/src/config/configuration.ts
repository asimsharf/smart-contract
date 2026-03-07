/**
 * ChainLaunch API — Environment Configuration
 * Validated at startup. Fail fast on missing/invalid vars.
 */

export default () => ({
  app: {
    name: process.env.APP_NAME || 'ChainLaunch',
    url: process.env.APP_URL || 'http://localhost:3000',
    apiPrefix: process.env.API_PREFIX || 'api',
    apiVersion: process.env.API_VERSION || 'v1',
  },

  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  logLevel: process.env.LOG_LEVEL || 'debug',

  database: {
    url: process.env.DATABASE_URL,
  },

  jwt: {
    user: {
      accessSecret: process.env.JWT_ACCESS_SECRET,
      refreshSecret: process.env.JWT_REFRESH_SECRET,
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },
    admin: {
      accessSecret: process.env.ADMIN_JWT_ACCESS_SECRET,
      refreshSecret: process.env.ADMIN_JWT_REFRESH_SECRET,
      accessExpiresIn: process.env.ADMIN_JWT_ACCESS_EXPIRES_IN || '15m',
      refreshExpiresIn: process.env.ADMIN_JWT_REFRESH_EXPIRES_IN || '7d',
    },
  },

  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  },

  swagger: {
    enabled: process.env.SWAGGER_ENABLED !== 'false',
  },

  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    limit: parseInt(process.env.RATE_LIMIT_LIMIT || '100', 10),
  },

  blockchain: {
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
    chainId: parseInt(process.env.CHAIN_ID || '31337', 10),
  },

  walletAuth: {
    messageDomain: process.env.METAMASK_MESSAGE_DOMAIN || 'localhost',
    nonceExpiresInMinutes: parseInt(process.env.NONCE_EXPIRES_IN_MINUTES || '5', 10),
  },

  security: {
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  },

  storage: {
    driver: process.env.STORAGE_DRIVER || process.env.STORAGE_PROVIDER || 'local',
    bucket: process.env.STORAGE_BUCKET,
    region: process.env.STORAGE_REGION,
    accessKey: process.env.STORAGE_ACCESS_KEY || process.env.AWS_ACCESS_KEY_ID,
    secretKey: process.env.STORAGE_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY,
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  indexer: {
    enabled: process.env.INDEXER_ENABLED !== 'false',
    pollIntervalMs: parseInt(process.env.INDEXER_POLL_INTERVAL_MS || '30000', 10),
    confirmations: parseInt(process.env.INDEXER_CONFIRMATIONS || '3', 10),
  },

  cache: {
    enabled: process.env.CACHE_ENABLED !== 'false',
  },
});
