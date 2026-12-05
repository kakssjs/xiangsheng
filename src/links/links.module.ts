import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { BilibiliService } from './bilibili.service.js';
import { LinksController } from './links.controller.js';

/**
 * The external platform directory (/links) and the Bilibili client the app can call
 * anywhere (outline §13). The page itself needs no API calls — link cards render from
 * the content index — but the service is here for the P2 link checker and any future
 * page that wants a video's metadata at render time.
 */
@Module({
  imports: [ContentModule],
  controllers: [LinksController],
  providers: [BilibiliService],
  exports: [BilibiliService],
})
export class LinksModule {}
