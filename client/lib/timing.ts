export interface TimedSpan {
  start: number;
  end: number;
}

/** Loops shorter than this are almost always mis-clicks. */
export const MIN_LOOP_SECONDS = 0.5;

/**
 * Index of the span playing at time `t` (start ≤ t < end), or -1 in a gap.
 * Spans must be sorted and must not overlap, which the content validator guarantees.
 */
export function findActiveIndex(
  spans: readonly TimedSpan[],
  t: number,
): number {
  let low = 0;
  let high = spans.length - 1;
  let candidate = -1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (spans[middle].start <= t) {
      candidate = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return candidate >= 0 && t < spans[candidate].end ? candidate : -1;
}

/** How long shadowing pauses after a line, as a multiple of the line's length (outline §11). */
export const SHADOW_PAUSE_RATIO = 1.2;

/** Shortest pause, so a very short line still leaves time to draw a breath before repeating it. */
export const SHADOW_MIN_PAUSE = 1;

/**
 * How long the player waits after `line` before going on in shadowing mode.
 * The learner repeats the line aloud during the pause.
 */
export function shadowPause(line: TimedSpan): number {
  return Math.max(
    (line.end - line.start) * SHADOW_PAUSE_RATIO,
    SHADOW_MIN_PAUSE,
  );
}

/** A loop between two points given in either order, or null if they are too close together. */
export function makeLoop(a: number, b: number): TimedSpan | null {
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  return end - start >= MIN_LOOP_SECONDS ? { start, end } : null;
}
