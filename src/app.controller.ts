import { Controller, Get, Render } from '@nestjs/common';
import { ContentService } from './content/content.service.js';
import { RAOKOULING_DRILLS } from './practice/raokouling.js';
import { QUIZ_TOPICS } from './practice/quiz.js';
import { bvidFromUrl } from './common/bilibili.js';

/** The home page. */
@Controller()
export class AppController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Render('pages/home')
  home() {
    // The home page follows the learning path, not the alphabetical folder order.
    const order = new Map(
      ['shuo', 'pengdou', 'stage'].map((skill, i) => [skill, i]),
    );
    const courses = this.content
      .listCourses()
      .sort(
        (a, b) =>
          (order.get(a.skill) ?? order.size) -
          (order.get(b.skill) ?? order.size),
      )
      .map((course) => ({
        ...course,
        lessons: course.lessons.filter(
          (lesson) => lesson.status === 'published',
        ),
      }));
    const terms = this.content.listGlossary();
    return {
      courses,
      lessonCount: courses.reduce(
        (sum, course) => sum + course.lessons.length,
        0,
      ),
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
      questionCount: QUIZ_TOPICS.reduce(
        (sum, topic) => sum + topic.questions.length,
        0,
      ),
      dailyDrill: RAOKOULING_DRILLS[0],
      featuredTerms: terms.filter((term) =>
        ['dougen', 'penggen', 'baofu', 'chicun'].includes(term.slug),
      ),
    };
  }
}
