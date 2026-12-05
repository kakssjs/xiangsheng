import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { loadContent } from './content-loader.js';

describe('loadContent', () => {
  it('accepts the content in this repository', async () => {
    const { courses, glossary, issues } = await loadContent(
      join(process.cwd(), 'content'),
    );
    expect(issues).toEqual([]);
    expect(courses.length).toBeGreaterThan(0);
    expect(glossary.length).toBeGreaterThan(0);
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

    const observation = `---
title: 观摩课
skill: shuo
level: 0
duration_min: 10
status: published
source:
  platform: bilibili
  url: https://www.bilibili.com/video/BV1EP4y1G7mK/
  title: 原片
  publisher: 创作者
  checked_at: 2026-12-05
rights:
  script: original
  video: linked
---
本站独立编写的练习建议
`;

    it('loads attributed observation lessons without claiming video ownership', async () => {
      await write('courses/c/lessons/01-watch/lesson.md', observation);
      const { courses, issues } = await loadContent(dir);
      expect(issues).toEqual([]);
      expect(courses[0].lessons[0].video).toBeUndefined();
      expect(courses[0].lessons[0].source?.publisher).toBe('创作者');
      expect(courses[0].lessons[0].rights.video).toBe('linked');
    });

    it('rejects untrusted source hosts and local media disguised as external videos', async () => {
      await write(
        'courses/c/lessons/01-watch/lesson.md',
        observation.replace(
          'www.bilibili.com/',
          'www.bilibili.com.evil.example/',
        ),
      );
      expect((await messages()).join('\n')).toContain('canonical watch URL');
      await write(
        'courses/c/lessons/01-watch/lesson.md',
        observation.replace('source:', 'video: lessons/test.mp4\nsource:'),
      );
      expect((await messages()).join('\n')).toContain(
        'must not include local video',
      );
    });

    it('does not attach the sample timing to an unrelated external recording', async () => {
      await write('courses/c/lessons/01-watch/lesson.md', observation);
      await write(
        'courses/c/lessons/01-watch/timing.yaml',
        timing('  - { start: 0, end: 2, role: 甲, text: 一句 }\n'),
      );
      expect((await messages()).join('\n')).toContain(
        'must not reuse a local timing.yaml',
      );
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

    it('loads glossary terms sorted by initial and checks related_lessons', async () => {
      await write('courses/c/lessons/01-first/lesson.md', placeholderDraft);
      await write(
        'glossary/terms.yaml',
        'terms:\n' +
          '  - slug: dougen\n' +
          '    term: 逗哏\n' +
          '    pinyin: dòugén\n' +
          '    definition_zh: 叙述与制造笑料的一方。\n' +
          '    definition_en: Lead comic.\n' +
          '    example_zh: 逗哏在台上讲故事。\n' +
          '    example_en: The dougen tells the story.\n' +
          '    related_lessons: [c/first]\n' +
          '  - slug: baofu\n' +
          '    term: 包袱\n' +
          '    pinyin: bāofu\n' +
          '    definition_zh: 相声里的笑料。\n' +
          '    definition_en: A gag.\n' +
          '    example_zh: 把包袱抖响。\n' +
          '    example_en: Land the baofu.\n',
      );

      const { glossary, issues } = await loadContent(dir);
      expect(issues).toEqual([]);
      expect(glossary.map((item) => item.slug)).toEqual(['baofu', 'dougen']);
      expect(glossary[0].initial).toBe('B');
      expect(glossary[1].relatedLessons).toEqual(['c/first']);
    });

    it('rejects duplicate glossary slugs and unknown related_lessons', async () => {
      await write(
        'glossary/terms.yaml',
        'terms:\n' +
          '  - slug: baofu\n' +
          '    term: 包袱\n' +
          '    pinyin: bāofu\n' +
          '    definition_zh: 笑料。\n' +
          '    definition_en: Gag.\n' +
          '    example_zh: 抖包袱。\n' +
          '    example_en: Deliver a gag.\n' +
          '    related_lessons: [c/missing]\n' +
          '  - slug: baofu\n' +
          '    term: 包袱二\n' +
          '    pinyin: bāofu\n' +
          '    definition_zh: 重复。\n' +
          '    definition_en: Duplicate.\n' +
          '    example_zh: 例句。\n' +
          '    example_en: Example.\n',
      );
      expect(await messages()).toEqual([
        'glossary/terms.yaml: terms.1.slug: duplicate glossary slug "baofu"',
      ]);

      await write(
        'glossary/terms.yaml',
        'terms:\n' +
          '  - slug: baofu\n' +
          '    term: 包袱\n' +
          '    pinyin: bāofu\n' +
          '    definition_zh: 笑料。\n' +
          '    definition_en: Gag.\n' +
          '    example_zh: 抖包袱。\n' +
          '    example_en: Deliver a gag.\n' +
          '    related_lessons: [c/missing]\n',
      );
      expect(await messages()).toEqual([
        'glossary/terms.yaml: baofu: related_lessons: there is no lesson "c/missing"',
      ]);
    });

    describe('pieces', () => {
      /** A lesson with timing, which a piece needs as its source. */
      const timedLesson = async () => {
        await write('courses/c/lessons/01-a/lesson.md', placeholderDraft);
        await write(
          'courses/c/lessons/01-a/timing.yaml',
          timing(
            '  - { start: 0, end: 2, role: 甲, text: 一句 }\n' +
              '  - { start: 2, end: 4, role: 乙, text: 两句 }\n',
          ),
        );
      };
      const piece = (extra: string) =>
        'title: 一段\ntype: guankou\nform: dankou\norigin: traditional\nstatus: draft\n' +
        'text:\n  - 一句\nsource: { course: c, lesson: a, lines: [1] }\n' +
        `${extra}`;

      it('loads a piece with the timing of its source lesson', async () => {
        await timedLesson();
        await write(
          'pieces/dish-names.yaml',
          piece('rights:\n  script: traditional\n'),
        );
        const { pieces, issues } = await loadContent(dir);
        expect(issues).toEqual([]);
        expect(pieces).toHaveLength(1);
        expect(pieces[0]).toMatchObject({
          slug: 'dish-names',
          type: 'guankou',
          source: { course: 'c', lesson: 'a' },
        });
        expect(pieces[0].timing?.lines).toHaveLength(2);
      });

      it('requires a licensed script to name its agreement', async () => {
        await timedLesson();
        await write(
          'pieces/dish-names.yaml',
          piece('rights:\n  script: licensed\n'),
        );
        expect(await messages()).toEqual([
          'pieces/dish-names.yaml: rights.permission: required: the ID of the agreement in the rights register',
        ]);
      });

      it('requires the rights block', async () => {
        await timedLesson();
        await write('pieces/dish-names.yaml', piece(''));
        // zod reports every missing required key.
        expect((await messages()).filter((m) => m.includes('rights'))).toEqual([
          'pieces/dish-names.yaml: rights: Invalid input: expected object, received undefined',
        ]);
      });

      it('points at a lesson that exists and has timing', async () => {
        await timedLesson();
        await write(
          'pieces/dish-names.yaml',
          piece('rights:\n  script: traditional\n').replace(
            'lesson: a',
            'lesson: no-such',
          ),
        );
        const { pieces } = await loadContent(dir);
        expect(pieces).toEqual([]);
        expect(await messages()).toEqual([
          'pieces/dish-names.yaml: source: there is no lesson c/no-such',
        ]);
      });

      it('refuses a source lesson without timing', async () => {
        await write('courses/c/lessons/01-a/lesson.md', placeholderDraft);
        await write(
          'pieces/dish-names.yaml',
          piece('rights:\n  script: traditional\n'),
        );
        expect(await messages()).toEqual([
          'pieces/dish-names.yaml: source: lesson c/a has no timing.yaml, so it has no pace or breath marks to compare with',
        ]);
      });

      it('needs one source line for each line of text, inside the lesson and in order', async () => {
        await timedLesson();
        const rights = 'rights:\n  script: traditional\n';
        await write(
          'pieces/a-two-lines-of-text.yaml',
          piece(rights).replace('  - 一句', '  - 一句\n  - 两句'),
        );
        await write(
          'pieces/b-past-the-end.yaml',
          piece(rights).replace('lines: [1]', 'lines: [3]'),
        );
        await write(
          'pieces/c-out-of-order.yaml',
          piece(rights)
            .replace('  - 一句', '  - 一句\n  - 两句')
            .replace('lines: [1]', 'lines: [2, 2]'),
        );
        expect((await loadContent(dir)).pieces).toEqual([]);
        expect(await messages()).toEqual([
          'pieces/a-two-lines-of-text.yaml: source: lines has 1 entries but the piece has 2 lines of text: each line of text needs the demo line that speaks it',
          "pieces/b-past-the-end.yaml: source: lines.0: the lesson's script has 2 lines, not 3",
          'pieces/c-out-of-order.yaml: source: lines.1: source lines must be in order and must not repeat',
        ]);
      });
    });
  });
});
