import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from '../content/content.service.js';

@Controller()
export class ExploreController {
  constructor(private readonly content: ContentService) {}

  @Get('glossary')
  @Render('pages/glossary')
  glossary() {
    const terms = this.content.listGlossary().map((term) => ({
      ...term,
      lessons: term.relatedLessons.map((ref) => {
        const [courseSlug, lessonSlug] = ref.split('/');
        const found = this.content.getLesson(courseSlug, lessonSlug);
        return {
          href: `/learn/${ref}`,
          title: found?.lesson.title ?? ref,
        };
      }),
    }));
    const letters = [...new Set(terms.map((term) => term.initial))].sort(
      (a, b) => a.localeCompare(b, 'en'),
    );
    return {
      terms,
      letters,
      totalCount: terms.length,
    };
  }
}
