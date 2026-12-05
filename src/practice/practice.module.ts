import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { PracticeController } from './practice.controller.js';

@Module({
  imports: [ContentModule],
  controllers: [PracticeController],
})
export class PracticeModule {}
