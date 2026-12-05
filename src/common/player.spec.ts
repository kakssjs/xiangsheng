import type { Timing } from '../content/content.schemas.js';
import { percent, sectionSpans, stepSpeed } from './player.js';

const timing: Timing = {
  duration: 40,
  sections: [
    { start: 0, label: '垫话' },
    { start: 9, label: '正活' },
    { start: 31, label: '底' },
  ],
  beats: [],
  lines: [],
};

describe('sectionSpans', () => {
  it('runs each section to the next one, and the last to the end of the video', () => {
    expect(sectionSpans(timing)).toEqual([
      { label: '垫话', start: 0, end: 9, left: 0, width: 22.5 },
      { label: '正活', start: 9, end: 31, left: 22.5, width: 55 },
      { label: '底', start: 31, end: 40, left: 77.5, width: 22.5 },
    ]);
  });

  it('gives nothing for a lesson without sections', () => {
    expect(sectionSpans({ ...timing, sections: [] })).toEqual([]);
  });
});

describe('percent', () => {
  it('is a share of the whole, rounded so float noise stays out of the CSS', () => {
    expect(percent(22, 40)).toBe(55);
    expect(percent(1, 3)).toBe(33.33);
    expect(percent(0, 40)).toBe(0);
  });
});

describe('stepSpeed', () => {
  it('steps through the offered speeds', () => {
    expect(stepSpeed(1, -1)).toBe(0.9);
    expect(stepSpeed(1, 1)).toBe(1.25);
    expect(stepSpeed(0.5, 1)).toBe(0.75);
  });

  it('stops at the ends of the range', () => {
    expect(stepSpeed(0.5, -1)).toBeNull();
    expect(stepSpeed(1.25, 1)).toBeNull();
  });

  it('steps from an unoffered rate to the offered speed next to it', () => {
    // Browsers only reset playbackRate to 1, which is offered; these guard against anything else.
    expect(stepSpeed(1.1, -1)).toBe(1);
    expect(stepSpeed(1.1, 1)).toBe(1.25);
    // Faster than every offered speed: the first step down is to the fastest one.
    expect(stepSpeed(3, -1)).toBe(1.25);
    expect(stepSpeed(3, 1)).toBeNull();
    // Slower than every offered speed: the first step up is to the slowest one.
    expect(stepSpeed(0.2, 1)).toBe(0.5);
    expect(stepSpeed(0.2, -1)).toBeNull();
  });
});
