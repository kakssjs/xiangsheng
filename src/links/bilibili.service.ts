import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { BilibiliApiClient, type BilibiliVideo } from '../common/bilibili.js';

/**
 * The app's single Bilibili client (outline §13): read-only lookups of public video
 * metadata, cached in memory so the same URL is asked about once per TTL no matter how
 * many pages or jobs want the answer. Inject it wherever Bilibili metadata is needed;
 * the CLI script (scripts/check-links.ts) uses the client class directly.
 *
 * The cache also keeps the request rate polite: one cache entry, one request.
 */
@Injectable()
export class BilibiliService implements OnModuleDestroy {
  private readonly logger = new Logger(BilibiliService.name);
  private readonly client: BilibiliApiClient;
  private readonly cache = new Map<
    string,
    { video: BilibiliVideo | null; expiresAt: number }
  >();

  /** One hour: video metadata is stable, and the checker runs weekly (P2). */
  private static readonly TTL_MS = 60 * 60 * 1000;
  /** Upper bound so a broken loop can't grow the cache without limit. */
  private static readonly CACHE_MAX = 500;

  constructor() {
    this.client = new BilibiliApiClient();
  }

  /** Looks up a video by BV id or aid, from cache when fresh. */
  async getVideo(id: string): Promise<BilibiliVideo | null> {
    const cached = this.cache.get(id);
    if (cached && cached.expiresAt > Date.now()) return cached.video;

    let video: BilibiliVideo | null;
    try {
      video = await this.client.getVideo(id);
    } catch (error) {
      this.logger.warn(
        `bilibili lookup for ${id} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }

    if (this.cache.size >= BilibiliService.CACHE_MAX) {
      // Drop everything expired, or the oldest entries when nothing is expired.
      const now = Date.now();
      for (const [key, entry] of this.cache) {
        if (entry.expiresAt <= now) this.cache.delete(key);
      }
      while (this.cache.size >= BilibiliService.CACHE_MAX) {
        const oldest = this.cache.keys().next().value;
        if (oldest === undefined) break;
        this.cache.delete(oldest);
      }
    }
    this.cache.set(id, {
      video,
      expiresAt: Date.now() + BilibiliService.TTL_MS,
    });
    return video;
  }

  onModuleDestroy(): void {
    this.cache.clear();
  }
}
