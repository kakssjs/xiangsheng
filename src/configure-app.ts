import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { HtmlExceptionFilter } from './common/html-exception.filter.js';
import { setupViews } from './common/view-engine.js';
import { ViteAssets } from './common/vite-assets.js';
import type { Env } from './config/env.schema.js';
import { embedFrameOrigins } from './common/platforms.js';

/**
 * App-wide HTTP setup, shared by main.ts and the e2e tests so the tests exercise it too.
 * Folders resolve from `root`: the project root, which is the working directory when the app runs.
 */
export function configureApp(
  app: NestExpressApplication,
  root = process.cwd(),
): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';
  const siteUrl = config.get('SITE_URL', { infer: true });
  const mediaBaseUrl = config.get('MEDIA_BASE_URL', { infer: true });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: cspDirectives(siteUrl, mediaBaseUrl, isProduction),
      },
    }),
  );
  app.useStaticAssets(join(root, 'public'));
  if (mediaBaseUrl.startsWith('/')) {
    app.useStaticAssets(join(root, 'media'), { prefix: mediaBaseUrl });
  }
  setupViews(app, {
    viewsDir: join(root, 'views'),
    assets: new ViteAssets(join(root, 'public', 'assets'), {
      cache: isProduction,
      required: isProduction,
    }),
    mediaBaseUrl,
    cache: isProduction,
  });
  app.useGlobalFilters(new HtmlExceptionFilter());
}

/** Helmet's default policy, plus the media origin when demo videos come from a CDN. */
function cspDirectives(
  siteUrl: string,
  mediaBaseUrl: string,
  isProduction: boolean,
) {
  const mediaOrigin = new URL(mediaBaseUrl, siteUrl).origin;
  const media =
    mediaOrigin === new URL(siteUrl).origin
      ? ["'self'"]
      : ["'self'", mediaOrigin];
  return {
    mediaSrc: media,
    imgSrc: [...media, 'data:'],
    frameSrc: ["'self'", ...embedFrameOrigins()],
    // Upgrading requests to HTTPS would break plain-HTTP local development.
    upgradeInsecureRequests: isProduction ? [] : null,
  };
}
