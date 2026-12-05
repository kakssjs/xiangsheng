import { matchesGlossaryFilter, pinyinInitial } from './glossary.js';

describe('pinyinInitial', () => {
  it('extracts uppercase ASCII initial from toned pinyin', () => {
    expect(pinyinInitial('bāofu')).toBe('B');
    expect(pinyinInitial('dòugén')).toBe('D');
    expect(pinyinInitial('xiàngsheng')).toBe('X');
    expect(pinyinInitial('èr')).toBe('E');
    expect(pinyinInitial('ān')).toBe('A');
  });

  it('falls back to # when no ASCII letter is present', () => {
    expect(pinyinInitial('123')).toBe('#');
  });
});

describe('matchesGlossaryFilter', () => {
  const item = {
    initial: 'B',
    searchText: '包袱 bāofu gag setup payoff 抖包袱',
  };

  it('matches everything when query and letter are empty', () => {
    expect(matchesGlossaryFilter(item, '', '')).toBe(true);
    expect(matchesGlossaryFilter(item, '   ', 'ALL')).toBe(true);
  });

  it('filters by initial letter case-insensitively', () => {
    expect(matchesGlossaryFilter(item, '', 'b')).toBe(true);
    expect(matchesGlossaryFilter(item, '', 'D')).toBe(false);
  });

  it('filters by search query across Chinese, pinyin, and English', () => {
    expect(matchesGlossaryFilter(item, '包袱', '')).toBe(true);
    expect(matchesGlossaryFilter(item, 'GAG', '')).toBe(true);
    expect(matchesGlossaryFilter(item, 'bāofu', 'B')).toBe(true);
    expect(matchesGlossaryFilter(item, '贯口', 'B')).toBe(false);
  });
});
