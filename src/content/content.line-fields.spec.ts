import { timingFileSchema } from './content.schemas.js';

// timing.yaml's per-line additions: `note` and `readings`. Kept apart from
// content-loader.spec.ts, which other work in flight also extends.

const timingWithLine = (extra: Record<string, unknown>) => ({
  duration: 10,
  sections: [],
  beats: [],
  lines: [{ start: 0, end: 3, role: '甲', text: '小肚儿', ...extra }],
});

const problems = (data: unknown) =>
  timingFileSchema
    .safeParse(data)
    .error?.issues.map(
      (issue) => `${issue.path.map(String).join('.')}: ${issue.message}`,
    ) ?? [];

describe('a line without the new fields', () => {
  it('is still valid: existing timing files need no change', () => {
    expect(timingFileSchema.safeParse(timingWithLine({})).success).toBe(true);
  });
});

describe('note', () => {
  it('accepts a short note', () => {
    expect(
      timingFileSchema.safeParse(
        timingWithLine({ note: '“肚儿”读 dǔr，不读 dù。' }),
      ).success,
    ).toBe(true);
  });

  it('rejects an empty or blank note, and one that is too long to show under a line', () => {
    expect(problems(timingWithLine({ note: '' }))).toEqual([
      'lines.0.note: Too small: expected string to have >=1 characters',
    ]);
    expect(problems(timingWithLine({ note: '   ' }))).not.toHaveLength(0);
    expect(problems(timingWithLine({ note: '字'.repeat(201) }))[0]).toMatch(
      /lines\.0\.note/,
    );
  });
});

describe('readings', () => {
  it('accepts readings with tone marks, including erhua and ü', () => {
    for (const reading of ['dǔ', 'qìr', 'lǜ', 'ḿ', 'nǚ']) {
      expect(
        timingFileSchema.safeParse(
          timingWithLine({ readings: { 肚: reading } }),
        ).success,
        reading,
      ).toBe(true);
    }
  });

  it('rejects readings written the way dictionaries type them, not the way they are shown', () => {
    for (const reading of ['du3', 'DǓ', 'dǔ ér', '', 'dǔ,', 'dù-']) {
      expect(
        problems(timingWithLine({ readings: { 肚: reading } })),
        reading,
      ).toEqual([
        expect.stringMatching(
          /^lines\.0\.readings\.肚: must be one syllable in lower-case pinyin/,
        ),
      ]);
    }
  });

  it('rejects a key that is not a single character', () => {
    // zod reports a bad record key as invalid_key, with the key in the path.
    for (const key of ['肚儿', '']) {
      expect(
        problems(timingWithLine({ readings: { [key]: 'dǔr' } })),
        key,
      ).toEqual([`lines.0.readings.${key}: Invalid key in record`]);
    }
  });

  it('rejects a reading for a character the line does not contain', () => {
    expect(problems(timingWithLine({ readings: { 尾: 'yǐ' } }))).toEqual([
      'lines.0.readings.尾: the line has no "尾" to give a reading to',
    ]);
  });

  it('accepts a reading for a character the line does contain, wherever it stands', () => {
    expect(
      timingFileSchema.safeParse(timingWithLine({ readings: { 儿: 'ér' } }))
        .success,
    ).toBe(true);
  });

  it('rejects a field it does not know, like the rest of the content files', () => {
    // pinyin is computed from the text, never written by hand (outline §7).
    expect(problems(timingWithLine({ pinyin: 'xiǎo dǔr' }))).toEqual([
      'lines.0: Unrecognized key: "pinyin"',
    ]);
  });
});
