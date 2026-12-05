import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { LearnController } from './learn.controller.js';
import { LinksModule } from '../links/links.module.js';

@Module({
  imports: [ContentModule, LinksModule],
  controllers: [LearnController],
})
export class LearnModule {}
