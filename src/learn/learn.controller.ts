import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Render,
} from '@nestjs/common';
import { toWebVtt } from '../common/captions.js';
import { SPEEDS, SKIP_SECONDS, sectionSpans } from '../common/player.js';
import { PLAYER_MESSAGES } from '../common/player-text.js';
import { bvidFromUrl } from '../common/bilibili.js';
import { ContentService } from '../content/content.service.js';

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
    return {
      course: {
        ...course,
        lessons: [...course.lessons].sort(
          (a, b) => Number(a.status === 'draft') - Number(b.status === 'draft'),
        ),
      },
    };
  }

  @Get(':course/:lesson')
  @Render('pages/lesson')
  lesson(
    @Param('course') courseSlug: string,
    @Param('lesson') lessonSlug: string,
  ) {
    const found = this.content.getLesson(courseSlug, lessonSlug);
    if (!found) throw new NotFoundException();
    // The player island reads the speeds back from the rendered buttons.
    return {
      ...found,
      embedUrl:
        found.lesson.source?.platform === 'bilibili'
          ? `https://player.bilibili.com/player.html?bvid=${bvidFromUrl(found.lesson.source.url)}&page=1&autoplay=0&muted=0&danmaku=0`
          : undefined,
      speeds: SPEEDS,
      skipSeconds: SKIP_SECONDS,
      messages: PLAYER_MESSAGES,
      sections: found.lesson.timing ? sectionSpans(found.lesson.timing) : [],
      captionsUrl: found.lesson.timing
        ? `/learn/${courseSlug}/${lessonSlug}/captions.vtt`
        : undefined,
      // The 注释 toggle is only offered when at least one line has a note to show.
      hasNotes: (found.lesson.timing?.lines ?? []).some(
        (line) => line.note !== undefined,
      ),
    };
  }

  /** Captions for the demo video, generated from timing.yaml. Lessons without timing have none. */
  @Get(':course/:lesson/captions.vtt')
  @Header('Content-Type', 'text/vtt; charset=utf-8')
  captions(
    @Param('course') courseSlug: string,
    @Param('lesson') lessonSlug: string,
  ): string {
    const found = this.content.getLesson(courseSlug, lessonSlug);
    if (!found?.lesson.timing) throw new NotFoundException();
    return toWebVtt(found.lesson.timing);
  }
}
