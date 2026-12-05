import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { envSchema } from './config/env.schema.js';
import { ContentModule } from './content/content.module.js';
import { ExploreModule } from './explore/explore.module.js';
import { LinksModule } from './links/links.module.js';
import { HealthModule } from './health/health.module.js';
import { LearnModule } from './learn/learn.module.js';
import { PracticeModule } from './practice/practice.module.js';
import { SeoModule } from './seo/seo.module.js';
import { SearchModule } from './search/search.module.js';
import { AboutModule } from './about/about.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    ContentModule,
    ExploreModule,
    HealthModule,
    LearnModule,
    LinksModule,
    PracticeModule,
    SearchModule,
    SeoModule,
    AboutModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
