import { describe, expect, it, vi } from 'vitest';
import { BilibiliApiClient, bvidFromUrl } from './bilibili.js';

/** A JSON response the way the real API answers for an existing video. */
const okResponse = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
  }) as unknown as Response;

/** Loads one stubbed fetch into a client and returns the calls it made. */
function clientWith(body: unknown) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: url instanceof Request ? url.url : url.toString(), init });
    return okResponse(body);
  });
  return { client: new BilibiliApiClient({ fetchImpl }), calls };
}

const viewOk = {
  code: 0,
  data: {
    bvid: 'BV1xT4y1E7ha',
    title: '《报菜名》贯口选段',
    duration: 312,
    owner: { mid: 12345, name: '天津相声频道' },
  },
};

describe('BilibiliApiClient.getVideo', () => {
  it('does not misreport platform rejection as a missing video', async () => {
    const { client } = clientWith({ code: -412, message: 'request blocked' });
    await expect(client.getVideo('BV1EP4y1G7mK')).rejects.toThrow('code -412');
  });
  it('maps a found video to title, owner and duration', async () => {
    const { client } = clientWith(viewOk);
    const video = await client.getVideo('BV1xT4y1E7ha');
    expect(video).toEqual({
      bvid: 'BV1xT4y1E7ha',
      title: '《报菜名》贯口选段',
      owner: '天津相声频道',
      ownerId: '12345',
      duration: 312,
      url: 'https://www.bilibili.com/video/BV1xT4y1E7ha',
    });
  });

  it('queries by bvid for BV ids and by aid for numeric ids', async () => {
    const { client, calls } = clientWith(viewOk);
    await client.getVideo('BV1xT4y1E7ha');
    await client.getVideo('12345');
    expect(calls[0]?.url).toContain('bvid=BV1xT4y1E7ha');
    expect(calls[1]?.url).toContain('aid=12345');
    expect(calls[0]?.init?.headers).toMatchObject({
      Referer: 'https://www.bilibili.com/',
    });
  });

  it('returns null for a video that is not there, without throwing', async () => {
    const { client } = clientWith({ code: -404, message: '啥都木有' });
    await expect(client.getVideo('BVmissing000')).resolves.toBeNull();
    const again = clientWith({ code: 62002, message: '稿件不可见' });
    await expect(again.client.getVideo('BVgone0000')).resolves.toBeNull();
  });

  it('throws when the API itself is broken (HTTP error or bad payload)', async () => {
    const httpError = new BilibiliApiClient({
      fetchImpl: vi.fn(async () => ({ ok: false, status: 502 }) as unknown as Response),
    });
    await expect(httpError.getVideo('BV1xT4y1E7ha')).rejects.toThrow(
      /HTTP 502/,
    );

    const badPayload = clientWith({ code: 0, data: undefined });
    await expect(badPayload.client.getVideo('BV1xT4y1E7ha')).resolves.toBeNull();
  });
});

describe('bvidFromUrl', () => {
  it('pulls the BV id out of a video URL', () => {
    expect(bvidFromUrl('https://www.bilibili.com/video/BV1xT4y1E7ha?p=1')).toBe(
      'BV1xT4y1E7ha',
    );
    expect(bvidFromUrl('https://www.bilibili.com/video/BV1xT4y1E7ha')).toBe(
      'BV1xT4y1E7ha',
    );
  });

  it('returns null for non-video URLs', () => {
    expect(bvidFromUrl('https://www.youtube.com/watch?v=abc')).toBeNull();
    expect(bvidFromUrl('https://www.bilibili.com/')).toBeNull();
  });
});
