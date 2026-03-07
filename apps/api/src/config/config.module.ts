/**
 * ChainLaunch API — Config Module
 * Loads and validates environment configuration.
 */

import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { resolve } from 'path';
import configuration from './configuration';
import { validate } from './env.validation';

// Resolve .env relative to project root (apps/api)
const projectRoot = resolve(__dirname, '..', '..');
const envFilePath = [resolve(projectRoot, '.env'), resolve(projectRoot, '.env.local')];

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
      envFilePath,
    }),
  ],
})
export class ConfigModule {}
