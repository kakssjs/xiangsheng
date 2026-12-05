import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

/**
 * In-memory search over the content index (outline §8). Meilisearch takes over in P3;
 * this module stays the fallback or the bootstrap until then.
 */
@Module({
  imports: [ContentModule],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
