import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { envSchema } from './config/env.schema.js';
import { ContentModule } from './content/content.module.js';
import { HealthModule } from './health/health.module.js';
import { LearnModule } from './learn/learn.module.js';
import { PracticeModule } from './practice/practice.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    ContentModule,
    HealthModule,
    LearnModule,
    PracticeModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
