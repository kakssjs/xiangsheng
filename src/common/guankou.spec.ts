import {
  breathLineIndexes,
  buildTrainer,
  buildTrainerText,
  charsPerMinute,
  countChars,
  demoPace,
  hiddenPhraseIndexes,
  splitPhrases,
  STAGES,
} from './guankou.js';

const DISHES = '蒸羊羔、蒸熊掌、蒸鹿尾儿、烧花鸭、烧雏鸡、烧子鹅';

// Lines 4 to 6 of the sample lesson's timing.yaml: the dish list.
const DISH_SPANS = [
  { start: 9, end: 14.5, text: DISHES },
  { start: 14.5, end: 20, text: '卤猪、卤鸭、酱鸡、腊肉、松花、小肚儿' },
  { start: 20, end: 24, text: '晾肉、香肠儿……' },
];

/** The phrase texts of a piece, in order. */
const phraseTexts = (lines: string[]) =>
  buildTrainerText(lines).lines.flatMap((line) =>
    line.phrases.map((phrase) => phrase.text),
  );

describe('splitPhrases', () => {
  it('splits at 、 and keeps the punctuation for display', () => {
    expect(splitPhrases('蒸羊羔、蒸熊掌')).toEqual([
      { text: '蒸羊羔', display: '蒸羊羔、' },
      { text: '蒸熊掌', display: '蒸熊掌' },
    ]);
  });

  it('splits at ，。 too, and keeps a run of marks with the phrase before it', () => {
    expect(splitPhrases('晾肉、香肠儿……')).toEqual([
      { text: '晾肉', display: '晾肉、' },
      { text: '香肠儿', display: '香肠儿……' },
    ]);
  });

  it('leaves out a phrase with nothing to say', () => {
    expect(splitPhrases('……、')).toEqual([]);
    expect(splitPhrases('')).toEqual([]);
  });
});

describe('countChars', () => {
  it('counts Han characters only', () => {
    expect(countChars('蒸羊羔、蒸熊掌')).toBe(6);
    expect(countChars('Hello 世界')).toBe(2);
    expect(countChars('……')).toBe(0);
  });
});

describe('charsPerMinute', () => {
  it('is characters per 60 seconds', () => {
    expect(charsPerMinute(60, 30)).toBe(120);
  });

  it('is 0 when there is nothing to divide by or nothing said', () => {
    expect(charsPerMinute(50, 0)).toBe(0);
    expect(charsPerMinute(0, 10)).toBe(0);
  });
});

describe('demoPace', () => {
  it('counts only the lines, not the pauses between them', () => {
    // 37 characters over 15 seconds of speech.
    expect(demoPace(DISH_SPANS)).toEqual({ chars: 37, seconds: 15, cpm: 148 });
  });

  it('is zero with no lines', () => {
    expect(demoPace([])).toEqual({ chars: 0, seconds: 0, cpm: 0 });
  });
});

describe('buildTrainer', () => {
  it('puts the breath mark after the line the demo breathes after', () => {
    const trainer = buildTrainer(DISH_SPANS, [14.5]);
    // The demo breathes at 14.5s, the moment the dish list ends.
    expect(trainer.text.lines.map((line) => line.breath)).toEqual([
      true,
      false,
      false,
    ]);
    expect(trainer.phrases).toHaveLength(14);
    expect(trainer.pace.cpm).toBe(148);
  });
});

describe('breathLineIndexes', () => {
  // The ends of the sample lesson's lines (content/courses/shuo-basics/01-baocaiming).
  const spans = [3.5, 5.5, 9, 14.5, 20, 24, 27, 31, 35, 39].map((end) => ({
    end,
  }));

  it('gives the last line that has ended by the beat', () => {
    // The sample's breath beat is at 14.5s, the moment line 4 ends.
    expect([...breathLineIndexes(spans, [14.5])]).toEqual([3]);
    expect([...breathLineIndexes(spans, [14.6])]).toEqual([3]);
  });

  it('is empty without beats, or when a beat comes before the first line ends', () => {
    expect([...breathLineIndexes(spans, [])]).toEqual([]);
    expect([...breathLineIndexes(spans, [0.1])]).toEqual([]);
  });
});

describe('buildTrainerText', () => {
  it('counts lines, phrases and characters', () => {
    const text = buildTrainerText([DISHES, '卤猪、卤鸭']);
    expect(text.lines).toHaveLength(2);
    expect(text.phrases).toBe(8);
    // 19 characters in the dish list, 4 in 卤猪、卤鸭.
    expect(text.chars).toBe(23);
  });

  it('marks the lines a breathing point follows', () => {
    const text = buildTrainerText([DISHES, '卤猪、卤鸭'], new Set([0]));
    expect(text.lines.map((line) => line.breath)).toEqual([true, false]);
  });
});

describe('hiddenPhraseIndexes', () => {
  // 20 phrases: 30% is 6 and 60% is 12.
  const many = Array.from({ length: 20 }, (_, index) => `第${index}句`);

  it.each([
    ['read', 0],
    ['hide30', 2],
    ['hide60', 4],
    ['first-char', 0],
    ['recall', 0],
    ['speed', 0],
  ] as const)('in the %s stage hides %i phrases of six', (stage, count) => {
    expect(hiddenPhraseIndexes(phraseTexts([DISHES]), stage).size).toBe(count);
  });
  it('hides the share the stage asks for, rounded', () => {
    expect(hiddenPhraseIndexes(many, 'hide30').size).toBe(6);
    expect(hiddenPhraseIndexes(many, 'hide60').size).toBe(12);
  });

  it('always hides the same phrases for the same text', () => {
    const phrases = phraseTexts([DISHES]);
    const first = hiddenPhraseIndexes(phrases, 'hide30');
    expect(hiddenPhraseIndexes([...phrases], 'hide30')).toEqual(first);
    expect(hiddenPhraseIndexes([...phrases].reverse(), 'hide30')).not.toEqual(
      first,
    );
  });

  it('hides a smaller share inside a larger one', () => {
    const phrases = phraseTexts([DISHES]);
    const fewer = hiddenPhraseIndexes(phrases, 'hide30');
    const more = hiddenPhraseIndexes(phrases, 'hide60');
    for (const index of fewer) expect(more.has(index)).toBe(true);
  });

  it('leaves a visible phrase between hidden ones where the share allows it', () => {
    // 30% of 20 is 6: plenty of room, so no two hidden phrases may touch.
    const hidden = [...hiddenPhraseIndexes(many, 'hide30')];
    for (const index of hidden) {
      expect(hidden).not.toContain(index + 1);
    }
  });

  it('still reaches the share when hiding that many means touching', () => {
    // 60% of 4 is 2, and with 4 phrases in a row the best is 1 and 3, which works. With 3
    // phrases, 60% is 2 of 3: two of them must touch.
    expect(hiddenPhraseIndexes(['一', '二', '三'], 'hide60').size).toBe(2);
  });

  it('hides nothing when the share rounds to nothing', () => {
    expect(hiddenPhraseIndexes(['一'], 'hide30').size).toBe(0);
  });

  it('offers every stage a set, so a page never has to special-case one', () => {
    for (const stage of STAGES) {
      expect(hiddenPhraseIndexes(many, stage)).toBeInstanceOf(Set);
    }
  });
});
