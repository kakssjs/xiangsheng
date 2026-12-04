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

/** A loop between two points given in either order, or null if they are too close together. */
export function makeLoop(a: number, b: number): TimedSpan | null {
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  return end - start >= MIN_LOOP_SECONDS ? { start, end } : null;
}
