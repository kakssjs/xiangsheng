import { Controller, Get, Query, Render } from '@nestjs/common';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Render('pages/search')
  search(@Query('q') q: string | undefined) {
    const query = (q ?? '').trim();
    return {
      query,
      results: query ? this.searchService.search(query) : [],
      resultCount: query ? this.searchService.search(query).length : 0,
    };
  }
}
