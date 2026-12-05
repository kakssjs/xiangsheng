/**
 * One character of a script line with how it is read. `pinyin` is empty for characters
 * that are not read as a syllable (punctuation, Latin text) and for a 儿 that is part of the
 * syllable before it.
 */
export interface Syllable {
  /** The character as written. */
  char: string;
  /** How it is read, with tone marks: "jīn", "zán", "dǔr". */
  pinyin: string;
}

/**
 * A script line as ruby annotations: each character with its reading above it. The lesson
 * page prints it with `| raw`, so everything that comes from the content file is escaped
 * here: only the tags this function writes itself are not.
 *
 * Characters without a reading (punctuation, Latin text) are printed as they are, so the
 * line still reads as written when the readings are hidden.
 *
 * A `<wbr>` follows every annotation: adjacent `<ruby>` elements give the browser no break
 * opportunity between them, so a long line could not wrap and pushed the script panel wider
 * than a phone screen.
 */
export function toRuby(syllables: readonly Syllable[]): string {
  const html: string[] = [];
  for (let i = 0; i < syllables.length; i++) {
    const { char, pinyin } = syllables[i];
    if (!pinyin) {
      html.push(escape(char));
      continue;
    }
    // Erhua: the 儿 that follows has no reading of its own and shares this one.
    const base = syllables[i + 1];
    const erhua = base?.char === '儿' && base.pinyin === '';
    const text = escape(erhua ? char + base.char : char);
    html.push(`<ruby>${text}<rt>${escape(pinyin)}</rt></ruby><wbr>`);
    if (erhua) i++;
  }
  return html.join('');
}

function escape(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
