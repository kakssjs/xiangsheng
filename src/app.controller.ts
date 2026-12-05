import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from './content/content.service.js';

/** The home page. */
@Controller()
export class AppController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/home')
  home() {
    return { courses: this.content.listCourses() };
  }
}
