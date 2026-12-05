import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { SeoController } from './seo.controller.js';

@Module({
  imports: [ContentModule],
  controllers: [SeoController],
})
export class SeoModule {}
