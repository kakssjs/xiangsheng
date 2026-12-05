import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from './content/content.service.js';

/** The home page. */
@Controller()
export class AppController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/home')
  home() {
    const courses = this.content.listCourses();
    return {
      courses,
      watchLessons: courses.flatMap((course) =>
        course.lessons.filter((lesson) => lesson.source),
      ),
    };
  }
}
