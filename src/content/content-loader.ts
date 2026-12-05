import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import MarkdownIt from 'markdown-it';
import { parse as parseYaml } from 'yaml';
import type { ZodType } from 'zod';
import { pinyinInitial } from '../common/glossary.js';
import { platformByKey } from '../common/platforms.js';
import {
  courseFileSchema,
  glossaryFileSchema,
  lessonFrontMatterSchema,
  pieceFileSchema,
  slugSchema,
  timingFileSchema,
  linkGroupSchema,
  timelineFileSchema,
  type PieceFile,
  type Timing,
} from './content.schemas.js';
import type {
  Course,
  GlossaryTerm,
  Lesson,
  Link,
  LinkGroup,
  Piece,
  TimelineEntry,
} from './content.types.js';
import { dictionary } from './pinyin-pro-dictionary.js';
import { toSyllables, type AnnotatedTiming } from './pinyin.js';

export interface ContentIssue {
  /** Path relative to the content folder, with forward slashes. */
  file: string;
  message: string;
}

export interface LoadedContent {
  courses: Course[];
  glossary: GlossaryTerm[];
  pieces: Piece[];
  linkGroups: LinkGroup[];
  timeline: TimelineEntry[];
  issues: ContentIssue[];
}

type Report = (file: string, message: string) => void;

const LESSON_FOLDER = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const FRONT_MATTER = /^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/;
const markdown = new MarkdownIt({ html: false, linkify: true });

/**
 * Reads, validates and cross-checks everything under the content folder. Collects every
 * problem instead of stopping at the first one, so authors can fix them in one pass.
 */
export async function loadContent(contentDir: string): Promise<LoadedContent> {
  const issues: ContentIssue[] = [];
  const report: Report = (file, message) =>
    issues.push({
      file: relative(contentDir, file).replaceAll('\\', '/'),
      message,
    });

  const performers = new Set(
    (await listEntries(join(contentDir, 'performers'), 'file'))
      .filter((name) => name.endsWith('.md'))
      .map((name) => name.slice(0, -'.md'.length)),
  );

  const courses: Course[] = [];
  const coursesDir = join(contentDir, 'courses');
  for (const slug of await listEntries(coursesDir, 'dir')) {
    const dir = join(coursesDir, slug);
    if (!slugSchema.safeParse(slug).success) {
      report(dir, 'folder name must be lowercase ASCII kebab-case');
      continue;
    }
    const file = join(dir, 'course.yaml');
    const meta = await readYamlFile(file, courseFileSchema, report);
    if (!meta) continue;
    courses.push({
      slug,
      title: meta.title,
      titleEn: meta.title_en,
      skill: meta.skill,
      level: meta.level,
      status: meta.status,
      summary: meta.summary,
      lessons: await loadLessons(
        slug,
        join(dir, 'lessons'),
        performers,
        report,
      ),
    });
  }
  const lessonRefs = new Set<string>();
  for (const course of courses) {
    for (const lesson of course.lessons) {
      lessonRefs.add(`${course.slug}/${lesson.slug}`);
    }
  }
  const glossary = await loadGlossary(
    join(contentDir, 'glossary', 'terms.yaml'),
    lessonRefs,
    report,
  );
  const pieces = await loadPieces(join(contentDir, 'pieces'), courses, report);
  const linkGroups = await loadLinkGroups(
    join(contentDir, 'links'),
    performers,
    new Set(pieces.map((piece) => piece.slug)),
    report,
  );
  const timeline = await loadTimeline(
    join(contentDir, 'history', 'timeline.yaml'),
    report,
  );
  return { courses, glossary, pieces, linkGroups, timeline, issues };
}

export function formatIssues(issues: readonly ContentIssue[]): string {
  return issues.map((issue) => `  ${issue.file}: ${issue.message}`).join('\n');
}

async function loadLessons(
  courseSlug: string,
  lessonsDir: string,
  performers: ReadonlySet<string>,
  report: Report,
): Promise<Lesson[]> {
  const lessons: Lesson[] = [];
  for (const folder of await listEntries(lessonsDir, 'dir')) {
    const dir = join(lessonsDir, folder);
    const match = LESSON_FOLDER.exec(folder);
    if (!match) {
      report(dir, 'folder name must look like "01-lesson-slug"');
      continue;
    }
    const [, order, slug] = match;
    const file = join(dir, 'lesson.md');
    const text = await readText(file, report);
    if (text === undefined) continue;
    const parts = FRONT_MATTER.exec(text);
    if (!parts) {
      report(file, 'must start with YAML front matter between two "---" lines');
      continue;
    }
    const [, frontMatter, body] = parts;
    const parsed = parseYamlText(frontMatter, file, report);
    const meta =
      parsed && validate(lessonFrontMatterSchema, parsed.data, file, report);
    const timing = await loadTiming(join(dir, 'timing.yaml'), report);
    if (!meta || timing === null) continue;
    if (meta.source && timing) {
      report(
        file,
        'external observation lessons must not reuse a local timing.yaml',
      );
      continue;
    }

    for (const performer of meta.performers) {
      if (!performers.has(performer)) {
        report(
          file,
          `performers: there is no content/performers/${performer}.md`,
        );
      }
    }
    if (lessons.some((lesson) => lesson.slug === slug)) {
      report(
        dir,
        `another lesson in this course already uses the slug "${slug}"`,
      );
    }
    lessons.push({
      slug,
      courseSlug,
      order: Number(order),
      title: meta.title,
      titleEn: meta.title_en,
      skill: meta.skill,
      level: meta.level,
      durationMin: meta.duration_min,
      status: meta.status,
      video: meta.video,
      source: meta.source,
      poster: meta.poster,
      performers: meta.performers,
      rights: meta.rights,
      bodyHtml: markdown.render(body),
      timing,
    });
  }
  return lessons.sort((a, b) => a.order - b.order);
}

/** content/pieces/<slug>.yaml, one file per piece. `source` must name a lesson that has timing. */
async function loadPieces(
  piecesDir: string,
  courses: Course[],
  report: Report,
): Promise<Piece[]> {
  const pieces: Piece[] = [];
  for (const name of await listEntries(piecesDir, 'file')) {
    if (!name.endsWith('.yaml')) continue;
    const slug = name.slice(0, -'.yaml'.length);
    const file = join(piecesDir, name);
    if (!slugSchema.safeParse(slug).success) {
      report(file, 'file name must be lowercase ASCII kebab-case');
      continue;
    }
    const meta = await readYamlFile(file, pieceFileSchema, report);
    if (!meta) continue;

    const lesson = courses
      .find((course) => course.slug === meta.source.course)
      ?.lessons.find((item) => item.slug === meta.source.lesson);
    if (!lesson) {
      report(
        file,
        `source: there is no lesson ${meta.source.course}/${meta.source.lesson}`,
      );
      continue;
    }
    if (!lesson.timing) {
      report(
        file,
        `source: lesson ${meta.source.course}/${meta.source.lesson} has no timing.yaml, so it has no pace or breath marks to compare with`,
      );
      continue;
    }
    if (!pieceFitsLesson(file, meta, lesson.timing, report)) continue;
    pieces.push({ slug, ...meta, timing: lesson.timing });
  }
  return pieces.sort((a, b) => a.title.localeCompare(b.title, 'zh'));
}

/**
 * Checks a piece against the timing of its source lesson: one line of text per source
 * line, each source line inside the lesson's script, no line used twice, in order.
 */
function pieceFitsLesson(
  file: string,
  piece: PieceFile,
  timing: Timing,
  report: Report,
): boolean {
  let fits = true;
  const fail = (message: string) => {
    fits = false;
    report(file, `source: ${message}`);
  };
  const { lines } = piece.source;
  if (lines.length !== piece.text.length) {
    fail(
      `lines has ${lines.length} entries but the piece has ${piece.text.length} lines of text: each line of text needs the demo line that speaks it`,
    );
  }
  lines.forEach((line, index) => {
    if (line > timing.lines.length) {
      fail(
        `lines.${index}: the lesson's script has ${timing.lines.length} lines, not ${line}`,
      );
      return;
    }
    if (index > 0 && line <= lines[index - 1]) {
      fail(`lines.${index}: source lines must be in order and must not repeat`);
    }
  });
  return fits;
}

/** undefined: the lesson has no timing file. null: the file is invalid (already reported). */
async function loadTiming(
  file: string,
  report: Report,
): Promise<AnnotatedTiming | undefined | null> {
  if (!(await exists(file))) return undefined;
  const timing = await readYamlFile(file, timingFileSchema, report);
  if (!timing) return null;
  // Pinyin is worked out here, once per load, so pages and the browser never need the
  // dictionary (outline §7).
  return {
    ...timing,
    lines: timing.lines.map((line) => ({
      ...line,
      syllables: toSyllables(line.text, dictionary, line.readings),
    })),
  };
}

async function loadGlossary(
  file: string,
  lessonRefs: ReadonlySet<string>,
  report: Report,
): Promise<GlossaryTerm[]> {
  if (!(await exists(file))) return [];
  const data = await readYamlFile(file, glossaryFileSchema, report);
  if (!data) return [];

  const terms: GlossaryTerm[] = [];
  for (const entry of data.terms) {
    for (const ref of entry.related_lessons) {
      if (!lessonRefs.has(ref)) {
        report(
          file,
          `${entry.slug}: related_lessons: there is no lesson "${ref}"`,
        );
      }
    }
    terms.push({
      slug: entry.slug,
      term: entry.term,
      pinyin: entry.pinyin,
      initial: pinyinInitial(entry.pinyin),
      definitionZh: entry.definition_zh,
      definitionEn: entry.definition_en,
      exampleZh: entry.example_zh,
      exampleEn: entry.example_en,
      relatedLessons: entry.related_lessons,
    });
  }
  return terms.sort(
    (a, b) =>
      a.initial.localeCompare(b.initial, 'en') ||
      a.pinyin.localeCompare(b.pinyin, 'en'),
  );
}

  async function loadLinkGroups(
  dir: string,
  performers: ReadonlySet<string>,
  pieceSlugs: ReadonlySet<string>,
  report: Report,
): Promise<LinkGroup[]> {
  const groups: LinkGroup[] = [];
  for (const name of await listEntries(dir, 'file')) {
    const file = join(dir, name);
    const data = await readYamlFile(file, linkGroupSchema, report);
    if (!data) continue;
    const seen = new Map<string, number>();
    const links: Link[] = [];
    for (const entry of data.links) {
      const seenAt = seen.get(entry.url);
      if (seenAt !== undefined) {
        report(
          file,
          `links.${seenAt}: the same URL already appears in links.${links.length}`,
        );
      }
      seen.set(entry.url, links.length);

      const platform = platformByKey(entry.platform);
      if (!platform) {
        report(
          file,
          `links.${links.length}.platform: "${entry.platform}" is not in the platform registry (src/common/platforms.ts)`,
        );
      } else if (!platform.urlPattern.test(entry.url)) {
        report(
          file,
          `links.${links.length}.url: does not look like a ${platform.name} URL`,
        );
      } else if (entry.embeddable && !platform.embeddable) {
        report(
          file,
          `links.${links.length}.embeddable: ${platform.name} does not offer an official embed yet`,
        );
      }
      for (const performer of entry.performers) {
        if (!performers.has(performer)) {
          report(
            file,
            `links.${links.length}.performers: there is no content/performers/${performer}.md`,
          );
        }
      }
      for (const piece of entry.pieces) {
        if (!pieceSlugs.has(piece)) {
          report(file, `links.${links.length}.pieces: there is no piece "${piece}"`);
        }
      }
      links.push({
        title: entry.title,
        url: entry.url,
        platform: entry.platform,
        platformName: platform?.name ?? entry.platform,
        type: entry.type,
        performers: entry.performers,
        pieces: entry.pieces,
        language: entry.language,
        embeddable:
          entry.embeddable && (platform?.embeddable ?? false),
        checkedAt: entry.checked_at,
        note: entry.note,
      });
    }
    groups.push({
      title: data.title,
      description: data.description,
      links,
    });
  }
  return groups;
}

/**
 * Like readYamlFile, but a missing file is fine: links and the timeline are optional
 * content, and a repository without them is valid (an empty directory view).
 */
async function readOptionalYamlFile<T>(
  file: string,
  schema: ZodType<T>,
  report: Report,
): Promise<T | undefined> {
  if (!(await exists(file))) return undefined;
  return readYamlFile(file, schema, report);
}

/** Sorts timeline entries by date, keeping the loader's validation order for duplicates. */
async function loadTimeline(
  file: string,
  report: Report,
): Promise<TimelineEntry[]> {
  const data = await readOptionalYamlFile(file, timelineFileSchema, report);
  if (!data) return [];
  return data.entries
    .map((entry) => ({
      date: entry.date,
      year: Number(entry.date.slice(0, 4)),
      title: entry.title,
      description: entry.description,
      sources: entry.sources,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'zh'));
}

async function readYamlFile<T>(
  file: string,
  schema: ZodType<T>,
  report: Report,
): Promise<T | undefined> {
  const text = await readText(file, report);
  if (text === undefined) return undefined;
  const parsed = parseYamlText(text, file, report);
  return parsed && validate(schema, parsed.data, file, report);
}

async function readText(
  file: string,
  report: Report,
): Promise<string | undefined> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch {
    report(file, 'file is missing');
    return undefined;
  }
  if (text.startsWith('﻿')) {
    report(
      file,
      'starts with a byte-order mark (BOM): save it as UTF-8 without BOM',
    );
    text = text.slice(1);
  }
  return text.replaceAll('\r\n', '\n');
}

/** Returns undefined when the YAML can't be parsed (already reported). */
function parseYamlText(
  text: string,
  file: string,
  report: Report,
): { data: unknown } | undefined {
  try {
    return { data: parseYaml(text) };
  } catch (error) {
    report(
      file,
      `invalid YAML: ${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  }
}

function validate<T>(
  schema: ZodType<T>,
  data: unknown,
  file: string,
  report: Report,
): T | undefined {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    const path = issue.path.map(String).join('.');
    report(file, path ? `${path}: ${issue.message}` : issue.message);
  }
  return undefined;
}

async function listEntries(
  dir: string,
  kind: 'dir' | 'file',
): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) =>
        kind === 'dir' ? entry.isDirectory() : entry.isFile(),
      )
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}
