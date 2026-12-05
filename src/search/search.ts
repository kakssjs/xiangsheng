/**
 * In-memory search over the content index (outline §8, SearchModule; §6, /search?q=).
 * The index is built from the validated content the service already holds: courses,
 * lessons, glossary terms and pieces, each as a typed result with one route.
 *
 * Matching is a case-insensitive substring over the entry's searchable text. Chinese
 * needs no tokenization at this size; glossary terms are also matched by their pinyin
 * ("baofu" finds 包袱), so an English keyboard can reach the Chinese entries. Meilisearch
 * takes over in P3 (§8) — this module is the P1 fallback, not a placeholder to rewrite.
 */

export type SearchResultType = 'course' | 'lesson' | 'glossary' | 'piece';

export interface SearchResult {
  type: SearchResultType;
  /** Page route of the result. */
  href: string;
  title: string;
  /** One line of context: the course's or term's summary, or the piece's origin. */
  description: string;
  /** What matched: the title, the description, or (glossary) the pinyin. */
  matchedOn: 'title' | 'description' | 'pinyin';
}

/** One entry of the search index, built by SearchService from the content service. */
export interface SearchDocument {
  type: SearchResultType;
  href: string;
  title: string;
  description: string;
  /** Lowercase haystack: title plus description plus, for glossary terms, the pinyin. */
  text: string;
}

/** Lowercase and strip tone marks, so "bāofu" is found by typing "baofu". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** The searchable needle: normalized and trimmed. */
function needleOf(query: string): string {
  return normalize(query).trim();
}

/** Builds the documents of one searchable item. */
export function documentFor(
  type: SearchResultType,
  href: string,
  title: string,
  description: string,
  pinyin?: string,
): SearchDocument {
  const text = normalize([title, description, pinyin ?? ''].join(' '));
  return { type, href, title, description, text };
}

/**
 * Runs one query over the index: case-insensitive substring per document, ordered —
 * title matches first, then pinyin matches (glossary), then description matches — and
 * within a class, the index order. An empty or blank query returns nothing (the page
 * shows its hint instead of everything).
 */
export function runSearch(
  documents: readonly SearchDocument[],
  query: string,
): SearchResult[] {
  const needle = needleOf(query);
  if (!needle) return [];
  const rank = (doc: SearchDocument): number => {
    const title = normalize(doc.title);
    const description = normalize(doc.description);
    if (title.includes(needle)) return 0;
    // A pinyin-only hit ("baofu" for 包袱) ranks last, a description hit in between.
    const hit = doc.text.indexOf(needle);
    if (hit < 0) return 3;
    const pinyinStart = `${title} ${description} `.length;
    return hit >= pinyinStart ? 2 : 1;
  };
  return documents
    .map((doc) => ({ doc, score: rank(doc) }))
    .filter(({ score }) => score < 3)
    .sort((a, b) => a.score - b.score)
    .map(({ doc, score }) => ({
      type: doc.type,
      href: doc.href,
      title: doc.title,
      description: doc.description,
      matchedOn:
        score === 0
          ? 'title'
          : score === 1
            ? 'description'
            : 'pinyin',
    }));
}
