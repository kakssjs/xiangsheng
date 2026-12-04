import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Render,
} from '@nestjs/common';
import { ContentService } from '../content/content.service.js';

/** Speeds offered by the demo player; the browser island reads them from the rendered buttons. */
const PLAYBACK_SPEEDS = [0.5, 0.75, 0.9, 1, 1.25];

@Controller('learn')
export class LearnController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/learn')
  catalog() {
    return { courses: this.content.listCourses() };
  }

  @Get(':course')
  @Render('pages/course')
  course(@Param('course') courseSlug: string) {
    const course = this.content.getCourse(courseSlug);
    if (!course) throw new NotFoundException();
    return { course };
  }

  @Get(':course/:lesson')
  @Render('pages/lesson')
  lesson(
    @Param('course') courseSlug: string,
    @Param('lesson') lessonSlug: string,
  ) {
    const found = this.content.getLesson(courseSlug, lessonSlug);
    if (!found) throw new NotFoundException();
    return { ...found, speeds: PLAYBACK_SPEEDS };
  }
}
