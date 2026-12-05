import { describe, expect, it } from 'vitest';
import {
  embedFrameOrigins,
  platformByKey,
  PLATFORMS,
} from './platforms.js';

describe('the platform registry', () => {
  it('answers for every key the content files may use', () => {
    for (const platform of PLATFORMS) {
      expect(platformByKey(platform.key)).toBe(platform);
    }
    expect(platformByKey('no-such-platform')).toBeUndefined();
  });

  it('keeps keys unique', () => {
    const keys = PLATFORMS.map((platform) => platform.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('only lists frame origins for embeddable platforms', () => {
    for (const platform of PLATFORMS) {
      if (!platform.embeddable) {
        expect(platform.frameOrigins).toEqual([]);
      }
    }
    expect(embedFrameOrigins()).toEqual([
      'https://player.bilibili.com',
      'https://www.youtube-nocookie.com',
    ]);
  });

  it('recognizes the watch URLs of its platforms', () => {
    expect(
      platformByKey('bilibili')!.urlPattern.test(
        'https://www.bilibili.com/video/BV1xx411c7mD',
      ),
    ).toBe(true);
    expect(
      platformByKey('youtube')!.urlPattern.test(
        'https://www.youtube.com/watch?v=abc123',
      ),
    ).toBe(true);
    expect(
      platformByKey('youtube')!.urlPattern.test('https://youtu.be/abc123'),
    ).toBe(true);
    expect(
      platformByKey('bilibili')!.urlPattern.test(
        'https://www.youtube.com/watch?v=abc123',
      ),
    ).toBe(false);
  });
});
