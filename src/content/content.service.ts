import { watch, type FSWatcher } from 'node:fs';
import { join } from 'node:path';
import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { formatIssues, loadContent } from './content-loader.js';
import type {
  Course,
  GlossaryTerm,
  Lesson,
  LinkGroup,
  Piece,
  TimelineEntry,
} from './content.types.js';

/**
 * Holds the validated content from content/ in memory.
 * - Invalid content stops the app at startup.
 * - In development it reloads when files change, keeping the last good version if a change is invalid.
 * - Drafts are visible everywhere except production.
 */
@Injectable()
export class ContentService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ContentService.name);
  private readonly contentDir = join(process.cwd(), 'content');
  private readonly includeDrafts: boolean;
  private readonly reloadOnChange: boolean;
  private courses: Course[] = [];
  private glossary: GlossaryTerm[] = [];
  private pieces: Piece[] = [];
  private linkGroups: LinkGroup[] = [];
  private timeline: TimelineEntry[] = [];
  private watcher?: FSWatcher;
  private reloadTimer?: NodeJS.Timeout;

  constructor(config: ConfigService<Env, true>) {
    const env = config.get('NODE_ENV', { infer: true });
    this.includeDrafts = env !== 'production';
    this.reloadOnChange = env === 'development';
  }

  async onModuleInit(): Promise<void> {
    const { courses, glossary, pieces, linkGroups, timeline, issues } =
      await loadContent(this.contentDir);
    if (issues.length > 0) {
      throw new Error(
        `Content has ${issues.length} problem(s) (see "npm run content:validate"):\n${formatIssues(issues)}`,
      );
    }
    this.courses = courses;
    this.glossary = glossary;
    this.pieces = pieces;
    this.linkGroups = linkGroups;
    this.timeline = timeline;
    this.logger.log(
      `Loaded ${courses.length} course(s), ${glossary.length} glossary term(s), ${pieces.length} piece(s), ${linkGroups.length} link group(s) and ${timeline.length} timeline entr(y/ies) from ${this.contentDir}`,
    );
    if (this.reloadOnChange) this.watchForChanges();
  }

  onModuleDestroy(): void {
    this.watcher?.close();
    clearTimeout(this.reloadTimer);
  }

  listCourses(): Course[] {
    return this.courses
      .filter((course) => this.isVisible(course))
      .map((course) => ({
        ...course,
        lessons: course.lessons.filter((lesson) => this.isVisible(lesson)),
      }));
  }

  getCourse(slug: string): Course | undefined {
    return this.listCourses().find((course) => course.slug === slug);
  }

  getLesson(
    courseSlug: string,
    lessonSlug: string,
  ): { course: Course; lesson: Lesson } | undefined {
    const course = this.getCourse(courseSlug);
    const lesson = course?.lessons.find((item) => item.slug === lessonSlug);
    return course && lesson ? { course, lesson } : undefined;
  }

  listGlossary(): GlossaryTerm[] {
    return this.glossary;
  }

  listPieces(): Piece[] {
    return this.pieces.filter((piece) => this.isVisible(piece));
  }

  getPiece(slug: string): Piece | undefined {
    return this.listPieces().find((piece) => piece.slug === slug);
  }

  listLinkGroups(): LinkGroup[] {
    return this.linkGroups;
  }

  listTimeline(): TimelineEntry[] {
    return this.timeline;
  }

  private isVisible(item: Pick<Course, 'status'>): boolean {
    return this.includeDrafts || item.status === 'published';
  }

  private watchForChanges(): void {
    this.watcher = watch(this.contentDir, { recursive: true }, () => {
      clearTimeout(this.reloadTimer);
      this.reloadTimer = setTimeout(() => void this.reload(), 200);
    });
  }

  private async reload(): Promise<void> {
    try {
      const { courses, glossary, pieces, linkGroups, timeline, issues } =
        await loadContent(this.contentDir);
      if (issues.length > 0) {
        this.logger.error(
          `Content not reloaded; fix these problems first:\n${formatIssues(issues)}`,
        );
        return;
      }
      this.courses = courses;
      this.glossary = glossary;
      this.pieces = pieces;
      this.linkGroups = linkGroups;
      this.timeline = timeline;
      this.logger.log('Content reloaded');
    } catch (error) {
      this.logger.error(
        `Content reload failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
