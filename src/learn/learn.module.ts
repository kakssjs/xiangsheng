import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { LearnController } from './learn.controller.js';

@Module({
  imports: [ContentModule],
  controllers: [LearnController],
})
export class LearnModule {}
