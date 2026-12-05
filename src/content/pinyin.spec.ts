import { dictionary } from './pinyin-pro-dictionary.js';
import { toSyllables, type Dictionary } from './pinyin.js';

/** `toSyllables` with the real dictionary, as "字:拼音" pairs for easy comparison. */
const pairs = (text: string, readings = {}) =>
  toSyllables(text, dictionary, readings).map((s) => `${s.char}:${s.pinyin}`);

/** A dictionary that knows nothing: every character comes back unread. */
const empty: Dictionary = (text) =>
  Array.from(text).map(() => ({ pinyin: '', isZh: false }));

/** A dictionary that miscounts, as a bug or an odd input might make the real one do. */
const misaligned: Dictionary = () => [{ pinyin: 'cuò', isZh: true }];

describe('toSyllables', () => {
  it('gives one entry per character, in order', () => {
    expect(toSyllables('今天', dictionary)).toEqual([
      { char: '今', pinyin: 'jīn' },
      { char: '天', pinyin: 'tiān' },
    ]);
  });

  it('reads a line with the tone changes of speech, not of the dictionary', () => {
    // 一 before a fourth tone is yí; 们 in 咱们 is neutral.
    expect(pairs('一段')).toEqual(['一:yí', '段:duàn']);
    expect(pairs('咱们')).toEqual(['咱:zán', '们:men']);
  });

  it('keeps punctuation and Latin text in place without a reading', () => {
    expect(pairs('《报菜名》，您听好了。')).toEqual([
      '《:',
      '报:bào',
      '菜:cài',
      '名:míng',
      '》:',
      '，:',
      '您:nín',
      '听:tīng',
      '好:hǎo',
      '了:le',
      '。:',
    ]);
    expect(pairs('OK 天')).toEqual(['O:', 'K:', ' :', '天:tiān']);
  });

  it('reads the characters after one the dictionary does not know, in place', () => {
    // \u{2B740} is a rare character; it must not shift the readings of what follows it.
    expect(pairs('\u{2B740}今天')).toEqual(['\u{2B740}:', '今:jīn', '天:tiān']);
  });

  it('splits a line by code point, as the dictionary does, so the two stay aligned', () => {
    // An emoji with a skin tone is two code points but one character on screen. The
    // dictionary answers with one entry per code point, so the line is split the same way
    // and the readings after the emoji still land on the right characters.
    expect(pairs('好👍🏻的')).toEqual(['好:hǎo', '👍:', '🏻:', '的:de']);
    expect(pairs('好🇨🇳的')).toEqual(['好:hǎo', '🇨:', '🇳:', '的:de']);
  });

  describe('erhua', () => {
    it('folds a 儿 after a syllable into it', () => {
      expect(pairs('气儿')).toEqual(['气:qìr', '儿:']);
      expect(pairs('这儿')).toEqual(['这:zhèr', '儿:']);
    });

    it('does not fold a 儿 that starts a line or follows punctuation', () => {
      // 儿子 is a word of its own; nothing precedes to fold into.
      expect(pairs('儿子')).toEqual(['儿:ér', '子:zi']);
      expect(pairs('，儿')).toEqual(['，:', '儿:ér']);
    });

    it('does not add a second r after a reading that already ends in r', () => {
      // Only an author's reading can end in r here ("人" is rén, which ends in n).
      // The first 儿 must come out exactly as given, not as "érr".
      expect(pairs('儿儿', { 儿: 'ér' })).toEqual(['儿:ér', '儿:ér']);
    });

    it('keeps a 儿 as its own syllable when the author gave its reading', () => {
      // The author says this 儿 is a syllable of its own: it is not folded into 这.
      expect(pairs('这儿儿', { 儿: 'ér' })).toEqual([
        '这:zhè',
        '儿:ér',
        '儿:ér',
      ]);
    });

    it('still folds a 儿 when the author only corrected the character before it', () => {
      // The reading given for 气 says nothing about the 儿, so that is erhua as usual.
      expect(pairs('气儿', { 气: 'qì' })).toEqual(['气:qìr', '儿:']);
    });
  });

  describe('readings given by the author', () => {
    it('replaces the reading of one character in this line', () => {
      // The dictionary says dù for 肚儿; on the stage it is dǔr.
      expect(pairs('小肚儿', { 肚: 'dǔ' })).toEqual([
        '小:xiǎo',
        '肚:dǔr',
        '儿:',
      ]);
      expect(pairs('鹿尾儿', { 尾: 'yǐ' })).toEqual(['鹿:lù', '尾:yǐr', '儿:']);
    });

    it('applies to every occurrence of the character in the line', () => {
      expect(pairs('肚儿和肚', { 肚: 'dǔ' })).toEqual([
        '肚:dǔr',
        '儿:',
        '和:hé',
        '肚:dǔ',
      ]);
    });

    it('still applies when the dictionary knows nothing', () => {
      expect(toSyllables('肚', empty, { 肚: 'dǔ' })).toEqual([
        { char: '肚', pinyin: 'dǔ' },
      ]);
    });
  });

  describe('a dictionary that does not answer with one entry per character', () => {
    it('leaves the line without readings rather than put one on the wrong character', () => {
      expect(toSyllables('今天', misaligned)).toEqual([
        { char: '今', pinyin: '' },
        { char: '天', pinyin: '' },
      ]);
    });

    it('does not fold a 儿 when there is nothing to fold it into', () => {
      expect(toSyllables('气儿', misaligned)).toEqual([
        { char: '气', pinyin: '' },
        { char: '儿', pinyin: '' },
      ]);
    });
  });
});
