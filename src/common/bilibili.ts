/**
 * A minimal client for Bilibili's public video API (outline §13). Read-only, no login:
 * it only answers what the /links directory and the P2 link checker need — that a video
 * URL exists, is available, and what its title and uploader are.
 *
 * Rules this client follows (outline §13): no scraping of live status, no downloads, no
 * re-hosting; requests are few and cached. The public endpoint
 * `https://api.bilibili.com/x/web-interface/view` takes a bvid or an aid and needs no
 * credentials; it is the same endpoint the website itself calls.
 */

/** What one video lookup returns. */
export interface BilibiliVideo {
  /** The platform's canonical id (BV...), useful as a stable key. */
  bvid: string;
  /** The video's title as the uploader wrote it. */
  title: string;
  /** The uploader (UP主) as they are named on the platform. */
  owner: string;
  /** The uploader's mid, for linking their space later. */
  ownerId: string;
  /** Duration in seconds. */
  duration: number;
  /** The video's canonical URL on www.bilibili.com. */
  url: string;
}

export interface BilibiliClientOptions {
  /** Timeout per request in milliseconds. */
  timeoutMs?: number;
  /** Overrides the endpoint (tests point it at a local server). */
  endpoint?: string;
  /** Overrides global fetch (tests stub it). */
  fetchImpl?: typeof fetch;
}

export class BilibiliApiClient {
  private readonly timeoutMs: number;
  private readonly endpoint: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: BilibiliClientOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 10_000;
    this.endpoint = options.endpoint ?? 'https://api.bilibili.com';
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  /**
   * Looks up one video by BV id (from a URL like /video/BV1xx411c7mD) or numeric aid.
   * Returns null when the video does not exist or is not available (the API answers
   * code -400 / -404); throws only when the network or the API itself is broken.
   */
  async getVideo(id: string): Promise<BilibiliVideo | null> {
    const params = new URLSearchParams(
      /^BV/i.test(id) ? { bvid: id } : { aid: id },
    );
    const response = await this.fetchImpl(
      `${this.endpoint}/x/web-interface/view?${params}`,
      {
        headers: {
          // A browser-like UA and the site's own referer are what the API expects.
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
          Referer: 'https://www.bilibili.com/',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      },
    );
    if (!response.ok) {
      throw new Error(`bilibili API HTTP ${response.status} for ${id}`);
    }
    const body = (await response.json()) as BilibiliViewResponse;
    // 0 ok; -400 bad id; -404 not found; 62002 not viewable. All "no video here".
    if ([-400, -404, 62002].includes(body.code)) return null;
    if (body.code !== 0) throw new Error(`bilibili API code ${body.code} for ${id}`);
    if (!body.data) return null;
    const video = body.data;
    return {
      bvid: video.bvid,
      title: video.title,
      owner: video.owner.name,
      ownerId: String(video.owner.mid),
      duration: video.duration,
      url: `https://www.bilibili.com/video/${video.bvid}`,
    };
  }
}

/** The slice of the API response this client reads. */
interface BilibiliViewResponse {
  code: number;
  message?: string;
  data?: {
    bvid: string;
    title: string;
    duration: number;
    owner: { mid: number; name: string };
  };
}

/** Pulls the BV id out of a bilibili video URL, or null when the URL has none. */
export function bvidFromUrl(url: string): string | null {
  const match = /\/video\/(BV[0-9A-Za-z]+)/.exec(url);
  return match ? (match[1] ?? null) : null;
}
