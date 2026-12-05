import { fill } from './player-text.js';

describe('fill', () => {
  it('fills named placeholders', () => {
    expect(fill('循环 {a}–{b}', { a: '0:09', b: '0:14' })).toBe(
      '循环 0:09–0:14',
    );
  });

  it('accepts numbers', () => {
    expect(fill('速度 {rate}×', { rate: 1.25 })).toBe('速度 1.25×');
  });

  it('leaves a placeholder it has no value for', () => {
    expect(fill('A 点 {a}，B 点 {b}', { a: '0:03' })).toBe(
      'A 点 0:03，B 点 {b}',
    );
  });
});
