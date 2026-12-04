import { findActiveIndex, makeLoop, shadowPause } from './timing.js';

const lines = [
  { start: 0, end: 2 },
  { start: 2, end: 5 },
  { start: 6, end: 8 },
];

describe('findActiveIndex', () => {
  it('finds the line being spoken', () => {
    expect(findActiveIndex(lines, 0)).toBe(0);
    expect(findActiveIndex(lines, 2)).toBe(1);
    expect(findActiveIndex(lines, 7.9)).toBe(2);
  });

  it('returns -1 in gaps and outside the script', () => {
    expect(findActiveIndex(lines, 5.5)).toBe(-1);
    expect(findActiveIndex(lines, 8)).toBe(-1);
    expect(findActiveIndex(lines, -1)).toBe(-1);
    expect(findActiveIndex([], 1)).toBe(-1);
  });
});

describe('makeLoop', () => {
  it('orders the two points', () => {
    expect(makeLoop(9, 3)).toEqual({ start: 3, end: 9 });
  });

  it('rejects loops shorter than half a second', () => {
    expect(makeLoop(3, 3.2)).toBeNull();
  });
});

describe('shadowPause', () => {
  it('waits 1.2 times the length of the line', () => {
    expect(shadowPause({ start: 9, end: 14 })).toBeCloseTo(6);
    expect(shadowPause({ start: 0, end: 10 })).toBeCloseTo(12);
  });

  it('never waits less than a second, so there is time to breathe', () => {
    expect(shadowPause({ start: 3.5, end: 4 })).toBe(1);
  });
});
