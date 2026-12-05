/**
 * Extracts the uppercase ASCII initial letter from a pinyin string (e.g. "bāofu" -> "B",
 * "dòugén" -> "D"). Falls back to "#" if no ASCII letter is found.
 */
export function pinyinInitial(pinyin: string): string {
  const plain = pinyin
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '');
  const match = /[A-Za-z]/.exec(plain);
  return match ? match[0].toUpperCase() : '#';
}

export interface GlossaryFilterItem {
  initial: string;
  searchText: string;
}

/**
 * Returns true when a glossary entry matches both the selected initial letter (empty or
 * "ALL" means any letter) and the free-text search query (case-insensitive substring).
 */
export function matchesGlossaryFilter(
  item: GlossaryFilterItem,
  query: string,
  letter: string,
): boolean {
  const normalizedLetter = letter.trim().toUpperCase();
  if (
    normalizedLetter &&
    normalizedLetter !== 'ALL' &&
    item.initial !== normalizedLetter
  ) {
    return false;
  }
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return item.searchText.toLowerCase().includes(normalizedQuery);
}
