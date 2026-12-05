import { BilibiliApiClient, type BilibiliVideo } from '../common/bilibili.js';
import { BilibiliService } from './bilibili.service.js';

/**
 * The service around the client: cache hits don't re-fetch, misses do, and failures are
 * not cached (the next caller retries). The underlying client is replaced with a stub.
 */
const video = (bvid: string): BilibiliVideo => ({
  bvid,
  title: `视频 ${bvid}`,
  owner: '测试UP主',
  ownerId: '1',
  duration: 100,
  url: `https://www.bilibili.com/video/${bvid}`,
});

/** Builds a service whose client's getVideo is stubbed, exposing the stub. */
function serviceWith() {
  const service = new BilibiliService();
  const stub = vi.spyOn(
    service['client'] as BilibiliApiClient,
    'getVideo',
  ) as unknown as ReturnType<typeof vi.fn>;
  return { service, stub };
}

describe('BilibiliService', () => {
  it('caches one lookup: two calls, one request', async () => {
    const { service, stub } = serviceWith();
    stub.mockResolvedValue(video('BV1xT4y1E7ha'));
    await service.getVideo('BV1xT4y1E7ha');
    await service.getVideo('BV1xT4y1E7ha');
    expect(stub).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures: the next caller retries', async () => {
    const { service, stub } = serviceWith();
    stub
      .mockRejectedValueOnce(new Error('HTTP 502'))
      .mockResolvedValueOnce(video('BV1xT4y1E7ha'));
    await expect(service.getVideo('BV1xT4y1E7ha')).rejects.toThrow('HTTP 502');
    await expect(service.getVideo('BV1xT4y1E7ha')).resolves.toBeTruthy();
    expect(stub).toHaveBeenCalledTimes(2);
  });

  it('treats a null answer (no such video) as cacheable', async () => {
    const { service, stub } = serviceWith();
    stub.mockResolvedValue(null);
    await expect(service.getVideo('BVmissing000')).resolves.toBeNull();
    await expect(service.getVideo('BVmissing000')).resolves.toBeNull();
    expect(stub).toHaveBeenCalledTimes(1);
  });

  it('clears the cache when the module is destroyed', async () => {
    const { service, stub } = serviceWith();
    stub.mockResolvedValue(video('BV1xT4y1E7ha'));
    await service.getVideo('BV1xT4y1E7ha');
    service.onModuleDestroy();
    await service.getVideo('BV1xT4y1E7ha');
    expect(stub).toHaveBeenCalledTimes(2);
  });
});
