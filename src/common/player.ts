/**
 * Demo player settings shared by the server (which renders the controls) and the browser
 * island (which handles the keyboard). Keep both reading from here.
 */

import type { Timing } from '../content/content.schemas.js';

/** One section of the timeline, positioned as a percentage of the video's length. */
export interface SectionSpan {
  label: string;
  start: number;
  end: number;
  /** Position and width of the section's block, in % of the timeline. */
  left: number;
  width: number;
}

/**
 * The sections of a timed script as blocks covering the whole video: each runs from its
 * start to the next section's start, and the last one to the end.
 */
export function sectionSpans(timing: Timing): SectionSpan[] {
  const { duration } = timing;
  return timing.sections.map((section, index) => {
    const next = timing.sections[index + 1];
    const end = next ? next.start : duration;
    return {
      label: section.label,
      start: section.start,
      end,
      left: percent(section.start, duration),
      width: percent(end - section.start, duration),
    };
  });
}

/** A share of the video's length, as a % of the timeline, rounded to two decimals. */
export function percent(seconds: number, duration: number): number {
  // Two decimals is far below a pixel on any screen, and keeps float noise out of the CSS.
  return Math.round((seconds / duration) * 10_000) / 100;
}

/** Speeds the player offers, slowest first. `[` and `]` step through them. */
export const SPEEDS = [0.5, 0.75, 0.9, 1, 1.25] as const;
export type Speed = (typeof SPEEDS)[number];

/** Seconds moved by the back and forward buttons and by the arrow keys. */
export const SKIP_SECONDS = 5;

/**
 * The next speed from `current` in `direction`, or null when already at that end of the range.
 * A rate that isn't offered (browsers reset playbackRate to 1 on some loads) steps to the
 * offered speed next to it.
 */
export function stepSpeed(current: number, direction: -1 | 1): number | null {
  // Faster than every offered speed: the first step down is to the fastest one.
  // Slower than every one: the first step up is to the slowest one.
  const slowest = SPEEDS[0];
  const fastest = SPEEDS[SPEEDS.length - 1];
  if (current > fastest) return direction === -1 ? fastest : null;
  if (current < slowest) return direction === 1 ? slowest : null;
  // The offered speed just before `current` when slowing down, just after it when speeding up.
  // There is none at an end of the range: the current speed is already the last one that way.
  return direction === -1
    ? (SPEEDS.findLast((speed) => speed < current) ?? null)
    : (SPEEDS.find((speed) => speed > current) ?? null);
}
