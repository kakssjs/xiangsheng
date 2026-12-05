import type { Timing } from '../content/content.schemas.js';

/**
 * WebVTT captions for a lesson's timed script, served next to the lesson page and
 * referenced from the demo video's <track> element (outline §11). Browsers show them
 * through the video's own caption button, which also helps learners who can't play audio.
 */

export function toWebVtt(timing: Timing): string {
  const cues = timing.lines.map(
    (line) =>
      `${timestamp(line.start)} --> ${timestamp(line.end)}\n<v ${line.role}>${escape(line.text)}`,
  );
  return ['WEBVTT', '', ...cues.flatMap((cue) => [cue, ''])].join('\n');
}

/** WebVTT timestamps are HH:MM:SS.mmm, with every field present. */
function timestamp(seconds: number): string {
  const total = Math.round(seconds * 1000);
  const ms = total % 1000;
  const s = Math.floor(total / 1000) % 60;
  const m = Math.floor(total / 60_000) % 60;
  const h = Math.floor(total / 3_600_000);
  return (
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:` +
    `${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
  );
}

/** `<`, `>` and `&` are markup in cue text. Ampersands first, so the entities survive. */
function escape(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
