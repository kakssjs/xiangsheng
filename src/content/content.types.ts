import type {
  PieceFile,
  PieceForm,
  PieceType,
  Rights,
  Skill,
  Status,
  Timing,
  VideoSource,
} from './content.schemas.js';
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
  video?: string;
  source?: VideoSource;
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

/** A piece to practise (content/pieces/<slug>.yaml) with the timing of its source lesson. */
export interface Piece {
  slug: string;
  title: string;
  titleEn?: string;
  type: PieceType;
  form: PieceForm;
  /** Traditional, or the attributed author. */
  origin: string;
  status: Status;
  /** The recitation, one breath group per entry. */
  text: string[];
  /** The lesson whose demo gives the pace and the breath marks, and which of its lines this piece is. */
  source: PieceFile['source'];
  rights: PieceFile['rights'];
  timing: Timing;
}

export interface GlossaryTerm {
  slug: string;
  term: string;
  pinyin: string;
  /** Uppercase ASCII initial letter derived from pinyin, e.g. "B" for "bāofu". */
  initial: string;
  definitionZh: string;
  definitionEn: string;
  exampleZh: string;
  exampleEn: string;
  /** Lesson references in "course-slug/lesson-slug" form. */
  relatedLessons: string[];
}

/** A curated link to an official upload or account (outline §13), as the pages see it. */
export interface Link {
  title: string;
  url: string;
  /** Key in the platform registry (src/common/platforms.ts). */
  platform: string;
  platformName: string;
  type: 'video' | 'audio' | 'live' | 'account' | 'article';
  performers: string[];
  pieces: string[];
  language: 'zh' | 'en';
  /** True only when both the entry and the platform registry allow an official embed. */
  embeddable: boolean;
  /** YYYY-MM-DD: when the URL was last confirmed to work. */
  checkedAt: string;
  note?: string;
}

/** One group of curated links, from content/links/<group>.yaml. */
export interface LinkGroup {
  title: string;
  description?: string;
  links: Link[];
}

/** One dated entry of the Tianjin crosstalk timeline, as the page sees it. */
export interface TimelineEntry {
  /** The date as written in the file: YYYY, YYYY-MM or YYYY-MM-DD. */
  date: string;
  /** The year, for grouping entries into decades. */
  year: number;
  title: string;
  description: string;
  sources: string[];
}
