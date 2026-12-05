import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from '../content/content.service.js';

@Controller()
export class ExploreController {
  constructor(private readonly content: ContentService) {}

  @Get('explore/history')
  @Render('pages/history')
  history() {
    const entries = this.content.listTimeline();
    // Group by decade, oldest first; every entry keeps its own sources (§9).
    const decades = [] as { label: string; entries: typeof entries }[];
    for (const entry of entries) {
      const label = `${Math.floor(entry.year / 10) * 10}s`;
      const decade = decades.at(-1);
      if (decade?.label === label) decade.entries.push(entry);
      else decades.push({ label, entries: [entry] });
    }
    return { decades, total: entries.length };
  }

  @Get('links')
  @Render('pages/links')
  links() {
    // No embeds on the directory page: a link card always shows the official URL, so the
    // learner lands on the platform itself and the CSP never needs frame-src here.
    return { groups: this.content.listLinkGroups() };
  }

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
