import { pinyin } from 'pinyin-pro';
import type { Dictionary, DictionaryEntry } from './pinyin.js';

/**
 * The pinyin dictionary of pinyin-pro, shaped for `toSyllables`. Server only: the dictionary
 * is large, so lines are annotated here when content is loaded and never in the browser
 * (outline §7). Keep it out of `src/common/`, which browser code may import.
 */
export const dictionary: Dictionary = (text: string): DictionaryEntry[] =>
  pinyin(text, { type: 'all' }).map((entry) => ({
    pinyin: entry.pinyin,
    isZh: entry.isZh,
  }));
