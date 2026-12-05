import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from './content/content.service.js';
import { RAOKOULING_DRILLS } from './practice/raokouling.js';
import { bvidFromUrl } from './common/bilibili.js';

/** The home page. */
@Controller()
export class AppController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/home')
  home() {
    const courses = this.content.listCourses();
    const terms = this.content.listGlossary();
    const watchLessons = courses.flatMap((course) =>
      course.lessons.filter((lesson) => lesson.source),
    );
    return {
      courses,
      watchLessons,
      directVideos: this.content
        .listLinkGroups()
        .flatMap((group) =>
          group.links.filter(
            (link) =>
              link.type === 'video' &&
              link.platform === 'bilibili' &&
              link.embeddable,
          ),
        )
        .map((link) => ({ ...link, bvid: bvidFromUrl(link.url) })),
      videoLinks: this.content
        .listLinkGroups()
        .flatMap((group) =>
          group.links.filter((link) => link.type === 'video'),
        ),
      termCount: terms.length,
      drillCount: RAOKOULING_DRILLS.length,
      dailyDrill: RAOKOULING_DRILLS[0],
      featuredTerms: terms.filter((term) =>
        ['dougen', 'penggen', 'baofu', 'chicun'].includes(term.slug),
      ),
    };
  }
}
