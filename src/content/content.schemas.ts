import { z } from 'zod';

/** Lowercase ASCII kebab-case, e.g. "shuo-basics". Used for folder names and URLs. */
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase ASCII kebab-case');

/** A file in the media store, e.g. "lessons/shuo-basics/baocaiming.mp4", resolved against MEDIA_BASE_URL. */
const mediaKeySchema = z
  .string()
  .regex(
    /^[a-z0-9][a-z0-9._/-]*$/,
    'must be a relative media key: lowercase, no leading "/"',
  )
  .refine((key) => !key.split('/').includes('..'), 'must not contain ".."');

export const skillSchema = z.enum([
  'shuo',
  'xue',
  'dou',
  'chang',
  'pengdou',
  'repertoire',
  'stage',
]);
export const statusSchema = z.enum(['draft', 'published']);
const levelSchema = z.number().int().min(0).max(4);
const secondsSchema = z.number().nonnegative();

/** content/courses/<course>/course.yaml */
export const courseFileSchema = z.strictObject({
  title: z.string().min(1),
  title_en: z.string().min(1).optional(),
  skill: skillSchema,
  level: levelSchema,
  status: statusSchema,
  summary: z.string().min(1),
});

export const rightsSchema = z.strictObject({
  script: z.enum(['traditional', 'original', 'licensed']),
  video: z.enum(['original', 'licensed', 'placeholder', 'linked']),
  /** ID of the agreement in the private rights register, which is kept outside this repository. */
  permission: z.string().min(1).optional(),
});

/** Public source pages, linked or played through the platform's official player only. */
export const videoSourceSchema = z
  .strictObject({
    platform: z.enum(['bilibili', 'cctv']),
    url: z.url(),
    title: z.string().min(1),
    publisher: z.string().min(1),
    checked_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .superRefine((source, ctx) => {
    const allowed =
      source.platform === 'bilibili'
        ? /^https:\/\/www\.bilibili\.com\/video\/BV[0-9A-Za-z]{10}\/?$/
        : /^https:\/\/tv\.cctv\.com\/\d{4}\/\d{2}\/\d{2}\/VIDE[A-Za-z0-9]+\.shtml$/;
    if (!allowed.test(source.url))
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'must be a canonical watch URL on the declared platform',
      });
  });
export type VideoSource = z.infer<typeof videoSourceSchema>;

/** Front matter of content/courses/<course>/lessons/<nn>-<lesson>/lesson.md */
export const lessonFrontMatterSchema = z
  .strictObject({
    title: z.string().min(1),
    title_en: z.string().min(1).optional(),
    skill: skillSchema,
    level: levelSchema,
    duration_min: z.number().positive(),
    status: statusSchema,
    video: mediaKeySchema.optional(),
    source: videoSourceSchema.optional(),
    poster: mediaKeySchema.optional(),
    performers: z.array(slugSchema).default([]),
    rights: rightsSchema,
  })
  .superRefine((lesson, ctx) => {
    if (lesson.rights.video === 'linked') {
      if (!lesson.source || lesson.video || lesson.poster)
        ctx.addIssue({
          code: 'custom',
          path: ['source'],
          message:
            'linked video requires a source and must not include local video or poster media',
        });
      return;
    }
    if (!lesson.video || lesson.source)
      ctx.addIssue({
        code: 'custom',
        path: ['video'],
        message:
          'local video is required; external sources must declare rights.video: linked',
      });
    if (lesson.rights.video === 'placeholder') {
      if (lesson.status !== 'draft') {
        ctx.addIssue({
          code: 'custom',
          path: ['status'],
          message: 'a lesson with a placeholder video must stay draft',
        });
      }
    } else if (!lesson.rights.permission) {
      ctx.addIssue({
        code: 'custom',
        path: ['rights', 'permission'],
        message:
          'required: the ID of the performer agreement in the rights register',
      });
    }
  });

/** Script roles: 甲 leads (逗哏), 乙 supports (捧哏); group pieces add 丙 and 丁. */
export const ROLES = ['甲', '乙', '丙', '丁'] as const;

/** What a beat in timing.yaml marks: a breathing point, a gag, a change of pace, ... */
export const BEAT_KINDS = [
  'breath',
  'baofu',
  'rhythm',
  'gesture',
  'dialect',
  'note',
] as const;
export type BeatKind = (typeof BEAT_KINDS)[number];

/**
 * A reading an author gives for one character, with tone marks: "dǔ", not "du3" or "DǓ".
 * Lower-case letters with their tone marks; a final "r" is erhua ("qìr").
 */
const readingSchema = z
  .string()
  .regex(
    /^[\p{Ll}\p{M}]+r?$/u,
    'must be one syllable in lower-case pinyin with tone marks, e.g. "dǔ" (a final r marks erhua)',
  );

/** Readings for characters of one line, each keyed by one character of that line. */
const readingsSchema = z.record(z.string().length(1), readingSchema);

/** A note on how a line is said: a Tianjin pronunciation, a dialect word, what a phrase means. */
const lineNoteSchema = z.string().trim().min(1).max(200);

/** content/courses/<course>/lessons/<nn>-<lesson>/timing.yaml. Times are seconds from the start of the video. */
export const timingFileSchema = z
  .strictObject({
    duration: z.number().positive(),
    sections: z
      .array(z.strictObject({ start: secondsSchema, label: z.string().min(1) }))
      .default([]),
    beats: z
      .array(
        z.strictObject({
          at: secondsSchema,
          kind: z.enum(BEAT_KINDS),
          note: z.string().min(1),
        }),
      )
      .default([]),
    lines: z
      .array(
        z.strictObject({
          start: secondsSchema,
          end: secondsSchema,
          role: z.enum(ROLES),
          text: z.string().min(1),
          note: lineNoteSchema.optional(),
          readings: readingsSchema.optional(),
        }),
      )
      .min(1),
  })
  .superRefine((timing, ctx) => {
    const report = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message });
    timing.lines.forEach((line, index) => {
      if (line.end <= line.start) {
        report(['lines', index, 'end'], 'must be later than start');
      }
      if (line.end > timing.duration) {
        report(
          ['lines', index, 'end'],
          `is past the end of the video (${timing.duration}s)`,
        );
      }
      const previous = index > 0 ? timing.lines[index - 1] : undefined;
      if (previous && line.start < previous.end) {
        report(
          ['lines', index, 'start'],
          'overlaps the previous line: lines must be in order and must not overlap',
        );
      }
    });
    timing.sections.forEach((section, index) => {
      if (section.start >= timing.duration) {
        report(['sections', index, 'start'], 'is past the end of the video');
      }
      const previous = index > 0 ? timing.sections[index - 1] : undefined;
      if (previous && section.start <= previous.start) {
        report(['sections', index, 'start'], 'sections must be in order');
      }
    });
    timing.beats.forEach((beat, index) => {
      if (beat.at > timing.duration) {
        report(['beats', index, 'at'], 'is past the end of the video');
      }
    });
    // A reading is for a character of this line. One for a character that isn't there would
    // never be used, so it is reported rather than quietly ignored.
    timing.lines.forEach((line, index) => {
      for (const char of Object.keys(line.readings ?? {})) {
        if (!line.text.includes(char)) {
          report(
            ['lines', index, 'readings', char],
            `the line has no "${char}" to give a reading to`,
          );
        }
      }
    });
  });

/** Kinds of piece (outline §9). A 贯口 trainer piece is 贯口活. */
export const PIECE_TYPES = [
  'guankou',
  'liuhuo',
  'tuizihuo',
  'zimugen',
  'yitouchen',
  'dankou',
] as const;

/** Rights of a piece. A piece carries a script, not a video: the video rights belong to its source lesson. */
const pieceRightsSchema = z
  .strictObject({
    script: z.enum(['traditional', 'original', 'licensed']),
    /** ID of the agreement in the private rights register, which is kept outside this repository. */
    permission: z.string().min(1).optional(),
  })
  .superRefine((rights, ctx) => {
    // A licensed script names its agreement (outline §15).
    if (rights.script === 'licensed' && !rights.permission) {
      ctx.addIssue({
        code: 'custom',
        path: ['permission'],
        message: 'required: the ID of the agreement in the rights register',
      });
    }
  });

/**
 * The lesson whose demo this piece is practised against, and which of its timed lines the
 * piece is made of (1-based indexes into the lesson's timing.yaml). Those lines give the
 * pace to compare with, and their breathing points become the piece's breath marks.
 */
export const pieceSourceSchema = z.strictObject({
  course: slugSchema,
  lesson: slugSchema,
  lines: z.array(z.number().int().positive()).min(1),
});

/** content/pieces/<slug>.yaml */
export const pieceFileSchema = z.strictObject({
  title: z.string().min(1),
  title_en: z.string().min(1).optional(),
  type: z.enum(PIECE_TYPES),
  form: z.enum(['dankou', 'duikou', 'qunkou']),
  origin: z.string().min(1),
  status: statusSchema,
  /** The recitation, one breath group per entry; entry i is spoken in source line i. */
  text: z.array(z.string().min(1)).min(1),
  source: pieceSourceSchema,
  rights: pieceRightsSchema,
});

export type Skill = z.infer<typeof skillSchema>;
export type Status = z.infer<typeof statusSchema>;
export type Rights = z.infer<typeof rightsSchema>;
export type RightsScript = Rights['script'];
export type RightsVideo = Rights['video'];
export type Timing = z.infer<typeof timingFileSchema>;
export type PieceType = z.infer<typeof pieceFileSchema>['type'];
export type PieceForm = z.infer<typeof pieceFileSchema>['form'];
export type PieceFile = z.infer<typeof pieceFileSchema>;

const lessonRefSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'must be "course-slug/lesson-slug"',
  );

/** One entry in content/glossary/terms.yaml */
export const glossaryTermSchema = z.strictObject({
  slug: slugSchema,
  term: z.string().min(1),
  pinyin: z.string().min(1),
  definition_zh: z.string().min(1),
  definition_en: z.string().min(1),
  example_zh: z.string().min(1),
  example_en: z.string().min(1),
  related_lessons: z.array(lessonRefSchema).default([]),
});

/** content/glossary/terms.yaml */
export const glossaryFileSchema = z
  .strictObject({
    terms: z.array(glossaryTermSchema).min(1),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.terms.forEach((entry, index) => {
      if (seen.has(entry.slug)) {
        ctx.addIssue({
          code: 'custom',
          path: ['terms', index, 'slug'],
          message: `duplicate glossary slug "${entry.slug}"`,
        });
      }
      seen.add(entry.slug);
    });
  });

/** A curated link to an official upload or account on an external platform (outline §13). */
export const linkTypeSchema = z.enum(['video', 'audio', 'live', 'account', 'article']);

/** One entry in content/links/<group>.yaml */
export const linkEntrySchema = z.strictObject({
  title: z.string().min(1).max(120),
  url: z.url(),
  platform: z.string().min(1),
  type: linkTypeSchema,
  /** Performers of the upload, as slugs in content/performers (checked by the loader). */
  performers: z.array(z.string().min(1)).default([]),
  /** Pieces the upload shows, as piece slugs in content/pieces (checked by the loader). */
  pieces: z.array(slugSchema).default([]),
  language: z.enum(['zh', 'en']).default('zh'),
  /** Only true when the platform registry says the platform's official player is embeddable. */
  embeddable: z.boolean().default(false),
  /** When the URL was last confirmed to work (YYYY-MM-DD); the weekly checker updates it (P2). */
  checked_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a YYYY-MM-DD date'),
  note: z.string().min(1).max(300).optional(),
});

/** content/links/<group>.yaml: one curated group, rendered as its own section. */
export const linkGroupSchema = z.strictObject({
  title: z.string().min(1).max(60),
  description: z.string().min(1).max(300).optional(),
  links: z.array(linkEntrySchema).min(1),
});

/** One entry in content/history/timeline.yaml (outline §9): a dated fact with its sources. */
export const timelineEntrySchema = z.strictObject({
  /** Sortable date: YYYY for a year, YYYY-MM or YYYY-MM-DD for a finer date. */
  date: z.string().regex(/^\d{4}(-\d{2})?(-\d{2})?$/, 'must be YYYY, YYYY-MM or YYYY-MM-DD'),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(600),
  /** Where the fact comes from; every timeline entry cites at least one source (§9, §15). */
  sources: z.array(z.url()).min(1),
});

/** content/history/timeline.yaml */
export const timelineFileSchema = z
  .strictObject({
    entries: z.array(timelineEntrySchema).min(1),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.entries.forEach((entry, index) => {
      const key = `${entry.date}|${entry.title}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['entries', index],
          message: `duplicate timeline entry "${entry.title}" (${entry.date})`,
        });
      }
      seen.add(key);
    });
  });
