import type { Timing } from './content.schemas.js';

/** One character of a script line with how it is read, for annotating the line with pinyin. */
export interface Syllable {
  /** The character as written. */
  char: string;
  /**
   * How it is read, with tone marks: "jīn", "zán", "dǔr". Empty for punctuation and other
   * characters that are not read as a syllable, for a 儿 that is part of the syllable
   * before it, and for every character of a line the dictionary could not align with.
   */
  pinyin: string;
}

/**
 * A lesson's timing once its lines have been read: what `loadTiming` returns. Each line
 * gains the readings of its characters, so pages need no dictionary to show pinyin.
 */
export type AnnotatedTiming = Omit<Timing, 'lines'> & {
  lines: (Timing['lines'][number] & { syllables: Syllable[] })[];
};

/** Readings the author gave for characters in one line of timing.yaml: { 肚: dǔ }. */
export type Readings = Record<string, string>;

/** What the dictionary says about one character: how it is read, if it is Chinese at all. */
export interface DictionaryEntry {
  pinyin: string;
  isZh: boolean;
}

/**
 * Reads a whole line at once. Tone sandhi ("一段" is yí duàn) and neutral tones ("咱们" is
 * zán men) depend on the words around a character, so characters are never asked about alone.
 * Returns one entry per character of the line, in the same order.
 */
export type Dictionary = (text: string) => DictionaryEntry[];

/**
 * Splits a line into its characters, each with its reading.
 *
 * - Punctuation and Latin text keep their place and have no reading.
 * - A 儿 right after a Chinese character is erhua: it is not a syllable of its own, so the
 *   one before it is written with a final "r" ("dǔ" + "儿" gives "dǔr"). A 儿 whose reading
 *   the author gave is a syllable of its own and stays.
 * - `readings` replaces what the dictionary suggests for a character, in this line only:
 *   the dictionary does not know every word of the stage ("肚儿" is dǔr, not dù ér).
 *
 * If the dictionary does not answer with one entry per character, the line is left without
 * readings: a reading on the wrong character is worse than none.
 */
export function toSyllables(
  text: string,
  dictionary: Dictionary,
  readings: Readings = {},
): Syllable[] {
  // One entry per code point, which is how the dictionary splits a line too (checked with
  // emoji, flags and combining marks), so the two line up. Not by grapheme: that would
  // split differently from the dictionary. A character that is several code points comes
  // out as several unread entries, which render next to each other as the one character.
  const chars = Array.from(text);
  const entries = dictionary(text);
  const aligned = entries.length === chars.length;

  // Which characters the author gave a reading: a 儿 among them keeps to itself.
  const given = new Set<number>();
  const syllables: Syllable[] = chars.map((char, index) => {
    if (char in readings) {
      given.add(index);
      return { char, pinyin: readings[char] };
    }
    const entry = aligned ? entries[index] : undefined;
    return { char, pinyin: entry?.isZh ? entry.pinyin : '' };
  });

  // A 儿 the author gave a reading is a syllable of its own; the others are folded into
  // the syllable before them. Not after a syllable that already ends in r ("rr").
  for (let i = 1; i < syllables.length; i++) {
    const before = syllables[i - 1].pinyin;
    if (
      syllables[i].char !== '儿' ||
      given.has(i) ||
      !before ||
      before.endsWith('r')
    ) {
      continue;
    }
    syllables[i - 1].pinyin = `${before}r`;
    syllables[i].pinyin = '';
  }
  return syllables;
}
