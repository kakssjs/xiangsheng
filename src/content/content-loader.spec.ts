import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { loadContent } from './content-loader.js';

describe('loadContent', () => {
  it('accepts the content in this repository', async () => {
    const { courses, issues } = await loadContent(
      join(process.cwd(), 'content'),
    );
    expect(issues).toEqual([]);
    expect(courses.length).toBeGreaterThan(0);
  });

  describe('with fixture files', () => {
    let dir: string;

    const write = async (path: string, text: string) => {
      await mkdir(dirname(join(dir, path)), { recursive: true });
      await writeFile(join(dir, path), text);
    };
    const messages = async () =>
      (await loadContent(dir)).issues.map(
        (issue) => `${issue.file}: ${issue.message}`,
      );

    const course =
      'title: 课\nskill: shuo\nlevel: 1\nstatus: draft\nsummary: 摘要\n';
    const lesson = (extra: string) =>
      '---\ntitle: 一课\nskill: shuo\nlevel: 1\nduration_min: 5\nvideo: lessons/a.mp4\n' +
      `${extra}---\n\n## 正文\n`;
    const placeholderDraft = lesson(
      'status: draft\nrights:\n  script: traditional\n  video: placeholder\n',
    );
    const timing = (lines: string) => `duration: 10\nlines:\n${lines}`;

    beforeEach(async () => {
      dir = await mkdtemp(join(tmpdir(), 'content-'));
      await write('courses/c/course.yaml', course);
    });

    afterEach(async () => {
      await rm(dir, { recursive: true, force: true });
    });

    it('loads a course with its lessons in folder order', async () => {
      await write('courses/c/lessons/02-second/lesson.md', placeholderDraft);
      await write('courses/c/lessons/01-first/lesson.md', placeholderDraft);
      await write(
        'courses/c/lessons/01-first/timing.yaml',
        timing('  - { start: 0, end: 2, role: 甲, text: 一句 }\n'),
      );

      const { courses, issues } = await loadContent(dir);

      expect(issues).toEqual([]);
      const [loaded] = courses;
      expect(loaded.lessons.map((item) => item.slug)).toEqual([
        'first',
        'second',
      ]);
      expect(loaded.lessons[0].timing?.lines).toHaveLength(1);
      expect(loaded.lessons[0].bodyHtml).toContain('<h2>正文</h2>');
    });

    it('keeps placeholder videos out of published lessons', async () => {
      await write(
        'courses/c/lessons/01-a/lesson.md',
        lesson(
          'status: published\nrights:\n  script: traditional\n  video: placeholder\n',
        ),
      );
      expect(await messages()).toEqual([
        'courses/c/lessons/01-a/lesson.md: status: a lesson with a placeholder video must stay draft',
      ]);
    });

    it('requires a permission ID for a real demonstration video', async () => {
      await write(
        'courses/c/lessons/01-a/lesson.md',
        lesson(
          'status: draft\nrights:\n  script: traditional\n  video: original\n',
        ),
      );
      expect(await messages()).toEqual([
        'courses/c/lessons/01-a/lesson.md: rights.permission: required: the ID of the performer agreement in the rights register',
      ]);
    });

    it('rejects overlapping script lines and lines past the end of the video', async () => {
      await write('courses/c/lessons/01-a/lesson.md', placeholderDraft);
      await write(
        'courses/c/lessons/01-a/timing.yaml',
        timing(
          '  - { start: 0, end: 3, role: 甲, text: 一 }\n' +
            '  - { start: 2, end: 11, role: 乙, text: 二 }\n',
        ),
      );
      expect(await messages()).toEqual([
        'courses/c/lessons/01-a/timing.yaml: lines.1.end: is past the end of the video (10s)',
        'courses/c/lessons/01-a/timing.yaml: lines.1.start: overlaps the previous line: lines must be in order and must not overlap',
      ]);
    });

    it('reports a byte-order mark, a bad folder name and an unknown performer together', async () => {
      await write('courses/c/lessons/1-no-number/lesson.md', placeholderDraft);
      await write(
        'courses/c/lessons/01-a/lesson.md',
        '﻿' +
          placeholderDraft.replace('rights:', 'performers: [nobody]\nrights:'),
      );
      expect(await messages()).toEqual([
        'courses/c/lessons/01-a/lesson.md: starts with a byte-order mark (BOM): save it as UTF-8 without BOM',
        'courses/c/lessons/01-a/lesson.md: performers: there is no content/performers/nobody.md',
        'courses/c/lessons/1-no-number: folder name must look like "01-lesson-slug"',
      ]);
    });
  });
});
