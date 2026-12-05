import {
  Controller,
  Get,
  Query,
  Render,
  StandardSchemaValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { z } from 'zod';
import { SearchService } from './search.service.js';

@Controller('search')
@UsePipes(new StandardSchemaValidationPipe())
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Render('pages/search')
  search(
    @Query('q', { schema: z.string().trim().max(200).optional() })
    q: string | undefined,
  ) {
    const query = q ?? '';
    const results = query ? this.searchService.search(query) : [];
    return {
      query,
      searchIndex: this.searchService.buildIndex(),
      results,
      resultCount: results.length,
    };
  }
}
