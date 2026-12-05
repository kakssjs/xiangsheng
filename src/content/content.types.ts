import type { Rights, Skill, Status, Timing } from './content.schemas.js';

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
  /** Absent when the lesson has no timing.yaml. */
  timing?: Timing;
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
