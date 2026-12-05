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
  video: z.enum(['original', 'licensed', 'placeholder']),
  /** ID of the agreement in the private rights register, which is kept outside this repository. */
  permission: z.string().min(1).optional(),
});

/** Front matter of content/courses/<course>/lessons/<nn>-<lesson>/lesson.md */
export const lessonFrontMatterSchema = z
  .strictObject({
    title: z.string().min(1),
    title_en: z.string().min(1).optional(),
    skill: skillSchema,
    level: levelSchema,
    duration_min: z.number().positive(),
    status: statusSchema,
    video: mediaKeySchema,
    poster: mediaKeySchema.optional(),
    performers: z.array(slugSchema).default([]),
    rights: rightsSchema,
  })
  .superRefine((lesson, ctx) => {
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

export type Skill = z.infer<typeof skillSchema>;
export type Status = z.infer<typeof statusSchema>;
export type Rights = z.infer<typeof rightsSchema>;
export type RightsScript = Rights['script'];
export type RightsVideo = Rights['video'];
export type Timing = z.infer<typeof timingFileSchema>;
