/**
 * 贯口 (guankou) trainer logic shared by the server (which renders the page) and the
 * browser island (client/islands/guankou-trainer.ts). Pure functions, no DOM (outline §11).
 *
 * A piece is split into two levels:
 * - lines: the units of the recitation, one per entry in the piece's `text`; the demo
 *   speaks each line in one breath group, so this is also where a breath mark goes.
 * - phrases: what a line splits into at 、，。 etc. Hiding works per phrase, the smallest
 *   unit a learner can hold in mind.
 */

/** Stage ids in the order the learner goes through them. */
export const STAGES = [
  'read',
  'hide30',
  'hide60',
  'first-char',
  'recall',
  'speed',
] as const;
export type Stage = (typeof STAGES)[number];

/** The share of phrases a hiding stage hides. */
const HIDDEN_SHARE: Partial<Record<Stage, number>> = {
  hide30: 0.3,
  hide60: 0.6,
};

/** Punctuation that ends a phrase: `、` separates items, the others end clauses. */
const PHRASE_END = /[、，。！？；：…—]/;

/** Not spoken: whitespace, punctuation and symbols. */
const NOT_SPOKEN = /[\s\p{P}\p{S}]+/gu;

export interface Phrase {
  /** The characters the learner says, punctuation removed. */
  text: string;
  /** `text` plus the punctuation that follows it, as written. */
  display: string;
}

export interface TrainerLine {
  phrases: Phrase[];
  /** Characters the learner says in this line (punctuation excluded). */
  chars: number;
  /** A breathing point from the demo's timing follows this line. */
  breath: boolean;
}

/** A piece prepared for the trainer: its lines, phrases and where to breathe. */
export interface TrainerText {
  lines: TrainerLine[];
  /** Characters the learner says in the whole piece (punctuation excluded). */
  chars: number;
  /** Number of phrases; hiding stages hide a share of these. */
  phrases: number;
}

/** Everything the trainer page needs about a piece. */
export interface Trainer {
  text: TrainerText;
  /** The phrases in order, which is what the hiding stages pick from. */
  phrases: string[];
  pace: DemoPace;
}

/**
 * Assembles the trainer for a piece: its lines of text against the demo lines that speak
 * them (`spans`, in the same order), with the demo's breathing points and its pace.
 */
export function buildTrainer(
  spans: readonly { start: number; end: number; text: string }[],
  breathTimes: readonly number[],
): Trainer {
  // A breath beat marks the moment the performer breathes, just after a line ends, so it
  // belongs to the last line that has ended by then.
  const text = buildTrainerText(
    spans.map((span) => span.text),
    breathLineIndexes(spans, breathTimes),
  );
  return {
    text,
    phrases: text.lines.flatMap((line) => line.phrases.map((p) => p.text)),
    pace: demoPace(spans),
  };
}

/**
 * Splits a line into phrases at 、，。 etc. Each phrase carries the punctuation that
 * follows it, so the page shows the text as written; a run of marks (……, ！！！) stays
 * with the phrase before it.
 */
export function splitPhrases(line: string): Phrase[] {
  const phrases: Phrase[] = [];
  let raw = '';
  let afterMark = false;
  for (const char of line) {
    const isMark = PHRASE_END.test(char);
    // A mark right after another mark continues the same run: nothing was said between.
    if (afterMark && !isMark) {
      push(phrases, raw);
      raw = '';
    }
    raw += char;
    afterMark = isMark;
  }
  if (raw) push(phrases, raw);
  return phrases;
}

function push(list: Phrase[], raw: string): void {
  const text = raw.replace(NOT_SPOKEN, '');
  if (text) list.push({ text, display: raw });
}

/** Counts the characters a learner says: Han characters, so punctuation and spaces don't count. */
export function countChars(text: string): number {
  const han = text.match(/\p{Script=Han}/gu);
  return han ? han.length : 0;
}

/**
 * Characters per minute. `seconds` is how long the recitation took; nothing to divide by
 * gives 0 rather than Infinity.
 */
export function charsPerMinute(chars: number, seconds: number): number {
  if (seconds <= 0 || chars <= 0) return 0;
  return (chars / seconds) * 60;
}

/**
 * Builds the trainer text of a piece. `breathAfter` holds the indexes of the lines a
 * breathing point from the demo follows (see `breathLineIndexes`).
 */
export function buildTrainerText(
  lines: readonly string[],
  breathAfter: ReadonlySet<number> = new Set(),
): TrainerText {
  const trainerLines: TrainerLine[] = lines.map((line, index) => {
    const phrases = splitPhrases(line);
    return {
      phrases,
      chars: countChars(line),
      breath: breathAfter.has(index),
    };
  });
  return {
    lines: trainerLines,
    chars: trainerLines.reduce((sum, line) => sum + line.chars, 0),
    phrases: trainerLines.reduce((sum, line) => sum + line.phrases.length, 0),
  };
}

/** How fast the demo speaks the lines a piece is made of. */
export interface DemoPace {
  chars: number;
  /** How long the demo takes over those lines, in seconds. */
  seconds: number;
  /** Characters per minute; 0 when the lines add up to no time. */
  cpm: number;
}

/**
 * The demo's pace over `spans`: the timed lines of the lesson a piece is made of. Only the
 * lines themselves count, not the pauses between them.
 */
export function demoPace(
  spans: readonly { start: number; end: number; text: string }[],
): DemoPace {
  const chars = spans.reduce((sum, span) => sum + countChars(span.text), 0);
  const seconds = spans.reduce((sum, span) => sum + (span.end - span.start), 0);
  return { chars, seconds, cpm: charsPerMinute(chars, seconds) };
}

/**
 * Which lines a breathing point follows. A `breath` beat in the demo's timing marks the
 * moment the performer breathes, which is just after a line ends: the beat belongs to the
 * last line that has ended by then.
 */
export function breathLineIndexes(
  lineSpans: readonly { end: number }[],
  breathTimes: readonly number[],
): Set<number> {
  const indexes = new Set<number>();
  for (const time of breathTimes) {
    for (let index = lineSpans.length - 1; index >= 0; index -= 1) {
      if (lineSpans[index].end <= time) {
        indexes.add(index);
        break;
      }
    }
  }
  return indexes;
}

/**
 * The phrases a hiding stage hides, as indexes into the piece's phrases in order.
 * Exactly the share the stage asks for, rounded, and always the same phrases for the same
 * text: they are picked by a hash of the phrase, so reloading the page doesn't move what is
 * hidden. Two hidden phrases in a row are avoided where the share allows it, so that the
 * text stays readable between the gaps.
 */
export function hiddenPhraseIndexes(
  phrases: readonly string[],
  stage: Stage,
): Set<number> {
  const share = HIDDEN_SHARE[stage];
  if (share === undefined) return new Set();
  const target = Math.round(phrases.length * share);
  if (target === 0) return new Set();
  // Rank by a hash of the text: stable whatever the order of a Set or an object gives.
  const ranked = phrases
    .map((text, index) => ({ index, key: hash(text) }))
    .sort((a, b) => a.key - b.key || a.index - b.index);

  const hidden = new Set<number>();
  // First pass: take phrases that don't touch one already hidden.
  for (const { index } of ranked) {
    if (hidden.size >= target) break;
    if (!hidden.has(index - 1) && !hidden.has(index + 1)) hidden.add(index);
  }
  // Second pass: only when the share is too high to avoid neighbours altogether.
  for (const { index } of ranked) {
    if (hidden.size >= target) break;
    hidden.add(index);
  }
  return hidden;
}

/** A small stable hash (FNV-1a) of a string. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value >>> 0;
}
