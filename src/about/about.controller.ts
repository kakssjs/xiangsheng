import { Controller, Get, Render } from '@nestjs/common';

/**
 * /about and /about/rights (outline §6): the site's own pages. The text lives in the
 * templates for now — it is site copy, not editorial content — and moves to content/
 * if it starts needing review cycles like the lessons do.
 */
@Controller('about')
export class AboutController {
  @Get()
  @Render('pages/about')
  about() {
    return {};
  }

  @Get('rights')
  @Render('pages/about-rights')
  rights() {
    return {};
  }
}
