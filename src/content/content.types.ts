import type { Rights, Skill, Status } from './content.schemas.js';
import type { AnnotatedTiming } from './pinyin.js';

export interface Lesson {
  slug: string;
  courseSlug: string;
  /** From the folder name ("01-..."); lessons are listed in this order. */
  order: number;
  title: string;
  titleEn?: string;
  skill: Skill;
  level: number;
  durationMin: number;
  status: Status;
  /** Media keys, resolved against MEDIA_BASE_URL. */
  video: string;
  poster?: string;
  performers: string[];
  rights: Rights;
  /** Teaching notes rendered from the Markdown body (raw HTML disabled). */
  bodyHtml: string;
  /** Absent when the lesson has no timing.yaml. Its lines come with the readings of their characters. */
  timing?: AnnotatedTiming;
}

export interface Course {
  slug: string;
  title: string;
  titleEn?: string;
  skill: Skill;
  level: number;
  status: Status;
  summary: string;
  lessons: Lesson[];
}
