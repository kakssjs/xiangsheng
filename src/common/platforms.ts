/**
 * The platform registry (outline §13): the single source of truth for each platform's
 * URLs, official embed and Content-Security-Policy. Nothing else hard-codes platform
 * rules — content files name a platform by its key, and the pages and the CSP build on
 * what this file answers.
 *
 * Embeds use official players only. YouTube isn't reachable from mainland China, so pages
 * always show a plain link next to any embed. Platforms not listed here appear as link
 * cards until their official embed options and terms are confirmed.
 */
export interface Platform {
  /** Key used in content files (`platform: bilibili`). */
  key: string;
  /** Display name for link cards. */
  name: string;
  /** True when the site can embed the platform's official player. */
  embeddable: boolean;
  /** Origins the CSP frame-src must allow for the embed. Empty when not embeddable. */
  frameOrigins: string[];
  /**
   * Recognizes the platform's watch URLs. Used to fill in missing platforms in the
   * directory and to sanity-check a URL against its declared platform.
   */
  urlPattern: RegExp;
}

export const PLATFORMS: readonly Platform[] = [
  {
    key: 'bilibili',
    name: '哔哩哔哩',
    embeddable: true,
    frameOrigins: ['https://player.bilibili.com'],
    urlPattern: /^https?:\/\/(www\.)?bilibili\.com\/video\//,
  },
  {
    key: 'youtube',
    name: 'YouTube',
    embeddable: true,
    frameOrigins: ['https://www.youtube-nocookie.com'],
    urlPattern:
      /^https?:\/\/(www\.)?youtube\.com\/(watch\?|@|channel\/|c\/)|^https?:\/\/youtu\.be\//,
  },
  {
    key: 'douyin',
    name: '抖音',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\/(www\.)?douyin\.com\//,
  },
  {
    key: 'kuaishou',
    name: '快手',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\/(www\.)?kuaishou\.com\//,
  },
  {
    key: 'xigua',
    name: '西瓜视频',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\/(www\.)?ixigua\.com\//,
  },
  {
    key: 'ximalaya',
    name: '喜马拉雅',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\/(www\.)?ximalaya\.com\//,
  },
  {
    key: 'weixin',
    name: '微信视频号',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\/channels\.weixin\.qq\.com\//,
  },
  {
    key: 'other',
    name: '其他',
    embeddable: false,
    frameOrigins: [],
    urlPattern: /^https?:\/\//,
  },
];

const byKey = new Map(PLATFORMS.map((platform) => [platform.key, platform]));

/** The platform for a key from a content file, or undefined when the key is unknown. */
export function platformByKey(key: string): Platform | undefined {
  return byKey.get(key);
}

/** Every origin the embeddable platforms need in the CSP frame-src directive. */
export function embedFrameOrigins(): string[] {
  return PLATFORMS.flatMap((platform) => platform.frameOrigins);
}
