import { toRuby } from './script-ruby.js';

const s = (char: string, pinyin: string) => ({ char, pinyin });

describe('toRuby', () => {
  it('puts each reading above its character, and a break opportunity after each annotation', () => {
    expect(toRuby([s('今', 'jīn'), s('天', 'tiān')])).toBe(
      '<ruby>今<rt>jīn</rt></ruby><wbr><ruby>天<rt>tiān</rt></ruby><wbr>',
    );
  });

  it('prints characters without a reading as they are, in place', () => {
    expect(
      toRuby([
        s('《', ''),
        s('报', 'bào'),
        s('》', ''),
        s('A', ''),
        s(' ', ''),
      ]),
    ).toBe('《<ruby>报<rt>bào</rt></ruby><wbr>》A ');
  });

  it('puts one reading above the two characters of erhua', () => {
    // 气儿 is one syllable, qìr, written over both characters.
    expect(toRuby([s('气', 'qìr'), s('儿', ''), s('好', 'hǎo')])).toBe(
      '<ruby>气儿<rt>qìr</rt></ruby><wbr><ruby>好<rt>hǎo</rt></ruby><wbr>',
    );
  });

  it('keeps a 儿 that has a reading of its own as its own annotation', () => {
    expect(toRuby([s('儿', 'ér'), s('子', 'zi')])).toBe(
      '<ruby>儿<rt>ér</rt></ruby><wbr><ruby>子<rt>zi</rt></ruby><wbr>',
    );
  });

  it('does not join a 儿 to a character that has no reading', () => {
    // A line the dictionary could not read has no readings at all: nothing is joined.
    expect(toRuby([s('气', ''), s('儿', '')])).toBe('气儿');
  });

  it('escapes what comes from the content file', () => {
    expect(toRuby([s('<', ''), s('&', ''), s('"', '')])).toBe(
      '&lt;&amp;&quot;',
    );
    // A reading comes from the file too when the author gives it.
    expect(toRuby([s('好', '<b>')])).toBe(
      '<ruby>好<rt>&lt;b&gt;</rt></ruby><wbr>',
    );
  });

  it('gives an empty string for an empty line', () => {
    expect(toRuby([])).toBe('');
  });
});
