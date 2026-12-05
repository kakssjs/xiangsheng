import { describe, expect, it } from 'vitest';
import { documentFor, runSearch, type SearchDocument } from './search.js';

const docs: SearchDocument[] = [
  documentFor('course', '/learn/shuo-basics', '说的基本功', 'Articulation, breath and recitation basics.'),
  documentFor(
    'lesson',
    '/learn/shuo-basics/baocaiming',
    '《报菜名》选段（示例）',
    'Excerpt: Reciting Dish Names (sample)',
  ),
  documentFor(
    'glossary',
    '/glossary#baofu',
    '包袱',
    '相声里的笑料或喜剧转折。',
    'bāofu',
  ),
  documentFor(
    'piece',
    '/practice/guankou/baocaiming',
    '报菜名（开头）',
    'Traditional, 贯口活',
  ),
];

describe('runSearch', () => {
  it('finds entries by a Chinese title substring', () => {
    const results = runSearch(docs, '报菜名');
    expect(results.map((r) => r.href)).toEqual([
      '/learn/shuo-basics/baocaiming',
      '/practice/guankou/baocaiming',
    ]);
    expect(results[0]).toMatchObject({ matchedOn: 'title', type: 'lesson' });
  });

  it('reaches Chinese glossary terms by plain pinyin, marked as pinyin matches', () => {
    const results = runSearch(docs, 'baofu');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      title: '包袱',
      matchedOn: 'pinyin',
      href: '/glossary#baofu',
    });
  });

  it('matches the description and marks it as such', () => {
    const results = runSearch(docs, 'breath');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ type: 'course', matchedOn: 'description' });
  });

  it('is case-insensitive and trims the query', () =>  {
    expect(runSearch(docs, '  DISH  ')).toHaveLength(1);
  });

  it('answers nothing for an empty query and for a query nothing matches', () => {
    expect(runSearch(docs, '')).toEqual([]);
    expect(runSearch(docs, '   ')).toEqual([]);
    expect(runSearch(docs, '不存在的内容xyz')).toEqual([]);
  });
});
