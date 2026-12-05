import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import MarkdownIt from 'markdown-it';
import { parse as parseYaml } from 'yaml';
import type { ZodType } from 'zod';
import {
  courseFileSchema,
  lessonFrontMatterSchema,
  slugSchema,
  timingFileSchema,
} from './content.schemas.js';
import type { Course, Lesson } from './content.types.js';
import { dictionary } from './pinyin-pro-dictionary.js';
import { toSyllables, type AnnotatedTiming } from './pinyin.js';

export interface ContentIssue {
  /** Path relative to the content folder, with forward slashes. */
  file: string;
  message: string;
}

export interface LoadedContent {
  courses: Course[];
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
  return { courses, issues };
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
      poster: meta.poster,
      performers: meta.performers,
      rights: meta.rights,
      bodyHtml: markdown.render(body),
      timing,
    });
  }
  return lessons.sort((a, b) => a.order - b.order);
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
