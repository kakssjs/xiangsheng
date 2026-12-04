import type { NestExpressApplication } from '@nestjs/platform-express';
import { Liquid } from 'liquidjs';
import { jsonForScript } from './json-for-script.js';
import { label, type LabelGroup } from './labels.js';
import { formatTime } from './time.js';
import type { ViteAssets } from './vite-assets.js';

export interface ViewEngineOptions {
  viewsDir: string;
  assets: ViteAssets;
  /** MEDIA_BASE_URL: a path such as "/media", or a CDN URL. */
  mediaBaseUrl: string;
  /** Cache parsed templates (production only, so template edits show up in development). */
  cache: boolean;
}

/**
 * LiquidJS with HTML escaping on by default. Use `| raw` only for HTML the server
 * generates itself: rendered Markdown (raw HTML disabled) and asset tags.
 */
export function createViewEngine(options: ViewEngineOptions): Liquid {
  const engine = new Liquid({
    root: options.viewsDir,
    extname: '.liquid',
    outputEscape: 'escape',
    strictFilters: true,
    cache: options.cache,
  });
  engine.registerFilter('vite_entry', (entry: string) =>
    options.assets.tags(entry),
  );
  engine.registerFilter('media_url', (key: string) =>
    mediaUrl(options.mediaBaseUrl, key),
  );
  engine.registerFilter('mmss', (seconds: number) => formatTime(seconds));
  engine.registerFilter('label', (value: string, group: LabelGroup) =>
    label(group, value),
  );
  // Already safe for `| raw`: "<" is written as \u003c so the value can't close the element.
  engine.registerFilter('json_script', (value: unknown) =>
    jsonForScript(value),
  );
  return engine;
}

export function setupViews(
  app: NestExpressApplication,
  options: ViewEngineOptions,
): void {
  app.engine('liquid', createViewEngine(options).express());
  app.setBaseViewsDir(options.viewsDir);
  app.setViewEngine('liquid');
}

/** Joins MEDIA_BASE_URL and a media key from the content files. */
export function mediaUrl(baseUrl: string, key: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${key}`;
}
