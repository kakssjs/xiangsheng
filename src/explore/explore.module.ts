import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { ExploreController } from './explore.controller.js';

@Module({
  imports: [ContentModule],
  controllers: [ExploreController],
})
export class ExploreModule {}
