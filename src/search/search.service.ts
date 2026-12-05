import { Injectable } from '@nestjs/common';
import { ContentService } from '../content/content.service.js';
import {
  documentFor,
  runSearch,
  type SearchDocument,
  type SearchResult,
} from './search.js';

/**
 * Builds the search index from the content service on demand and answers queries
 * (outline §8: in-memory search over the content index for P1; Meilisearch in P3).
 * The index is rebuilt per request from the service's already-loaded, validated
 * content — at this size the rebuild costs microseconds and always reflects the
 * latest reload, with no invalidation to get wrong.
 */
@Injectable()
export class SearchService {
  constructor(private readonly content: ContentService) {}

  search(query: string): SearchResult[] {
    return runSearch(this.buildIndex(), query);
  }

  private buildIndex(): SearchDocument[] {
    const documents: SearchDocument[] = [];
    for (const course of this.content.listCourses()) {
      documents.push(
        documentFor(
          'course',
          `/learn/${course.slug}`,
          course.title,
          course.summary,
        ),
      );
      for (const lesson of course.lessons) {
        documents.push(
          documentFor(
            'lesson',
            `/learn/${course.slug}/${lesson.slug}`,
            lesson.title,
            `${course.title} · ${lesson.titleEn ?? ''}`,
          ),
        );
      }
    }
    for (const term of this.content.listGlossary()) {
      documents.push(
        documentFor(
          'glossary',
          `/glossary#${term.slug}`,
          term.term,
          term.definitionZh,
          term.pinyin,
        ),
      );
    }
    for (const piece of this.content.listPieces()) {
      documents.push(
        documentFor(
          'piece',
          `/practice/guankou/${piece.slug}`,
          piece.title,
          `${piece.origin}, ${piece.type}`,
        ),
      );
    }
    return documents;
  }
}
