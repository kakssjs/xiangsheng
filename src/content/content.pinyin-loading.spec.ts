import { join } from 'node:path';
import { loadContent } from './content-loader.js';

// The join between the two layers: content is loaded, and comes out read. Without this, a
// change to loadTiming could drop the readings while every other test still passes.
// Kept apart from content-loader.spec.ts, which other work in flight also extends.

describe('loading a lesson with timing', () => {
  const lines = async () => {
    const { courses, issues } = await loadContent(
      join(process.cwd(), 'content'),
    );
    expect(issues).toEqual([]);
    const sample = courses.find(course => course.slug === 'shuo-basics')?.lessons.find(lesson => lesson.slug === 'baocaiming');
    expect(sample?.timing).toBeDefined();
    return sample?.timing?.lines ?? [];
  };

  it('gives every line its characters, one reading entry per character', async () => {
    const loaded = await lines();
    expect(loaded.length).toBeGreaterThan(0);
    for (const line of loaded) {
      expect(line.syllables.map((s) => s.char).join(''), line.text).toBe(
        line.text,
      );
    }
  });

  it('reads the sample lines as they are spoken', async () => {
    const loaded = await lines();
    const spoken = (line: (typeof loaded)[number]) =>
      line.syllables
        .map((s) => s.pinyin)
        .filter(Boolean)
        .join(' ');

    // 一 before a fourth tone is yí; 们, 着 and 了 are neutral.
    expect(spoken(loaded[0])).toBe('jīn tiān zán men liàn yí duàn guàn kǒu');
    expect(spoken(loaded[2])).toBe('bào cài míng nín tīng hǎo le');
    expect(spoken(loaded[9])).toBe('tōu zhe chuǎn de');
  });

  it('keeps punctuation in place, unread, so readings line up with the text', async () => {
    const loaded = await lines();
    const title = loaded[2];
    expect(title.syllables.slice(0, 4)).toEqual([
      { char: '《', pinyin: '' },
      { char: '报', pinyin: 'bào' },
      { char: '菜', pinyin: 'cài' },
      { char: '名', pinyin: 'míng' },
    ]);
  });
});
