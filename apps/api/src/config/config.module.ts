import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { validateEnv } from './env';

/**
 * Loads and validates .env once, then makes it available everywhere
 * via NestJS's ConfigService (no need to import this module again elsewhere).
 *
 * The .env file lives at the repo root (one place for the whole monorepo),
 * not inside apps/api, so it's loaded from there explicitly.
 */
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env'],
      validate: validateEnv,
    }),
  ],
})
export class ConfigModule {}
