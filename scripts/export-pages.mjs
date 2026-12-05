import 'reflect-metadata';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, extname, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { NestFactory } from '@nestjs/core';
import { JSDOM } from 'jsdom';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/configure-app.js';
import { ContentService } from '../dist/content/content.service.js';
import { LinksController } from '../dist/links/links.controller.js';

// Render the existing controllers and Liquid templates; do not maintain a second site.
const site = new URL(
  process.argv[2] ?? 'https://kakssjs.github.io/xiangsheng/',
);
assert.equal(site.protocol, 'https:');
assert.match(site.pathname, /^\/(?:[a-zA-Z0-9_-]+\/)*$/);
const base = site.pathname.replace(/\/$/, '');
const output = resolve('pages-dist');
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });

// Vite's preload helper embeds the build base in JavaScript as well as in the HTML.
async function rewriteAssets(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) await rewriteAssets(file);
    else if (['.js', '.css'].includes(extname(file))) {
      const text = await readFile(file, 'utf8');
      await writeFile(file, text.replaceAll('/assets/', `${base}/assets/`));
    }
  }
}
await rewriteAssets(join(output, 'assets'));

const app = await NestFactory.create(AppModule, { logger: false });
configureApp(app);
await app.listen(0, '127.0.0.1');
const origin = await app.getUrl();
const pending = new Set([
  '/',
  '/learn',
  '/practice',
  '/glossary',
  '/links',
  '/explore/history',
  '/about',
  '/about/rights',
  '/search',
]);
const visited = new Set();
const assets = new Set();
const notice =
  'GitHub 展示版：真人观摩课通过B站或央视网原站播放。站内搜索需要运行服务端；旧播放器样例仍为无声技术素材。';

try {
  // Pages has no Node server: publish snapshots of the existing metadata API at build time.
  const generatedAt = new Date().toISOString();
  const groups = app.get(ContentService).listLinkGroups();
  const links = app.get(LinksController);
  for (const [groupIndex, group] of groups.entries()) {
    for (const [linkIndex, link] of group.links.entries()) {
      if (link.platform !== 'bilibili') continue;
      const metadata = await links.linkMetadata(
        String(groupIndex),
        String(linkIndex),
      );
      const directory = join(output, 'links', String(groupIndex));
      await mkdir(directory, { recursive: true });
      await writeFile(
        join(directory, `${linkIndex}.json`),
        JSON.stringify({ ...metadata, snapshot: true, generatedAt }, null, 2),
      );
    }
  }
  for (const route of pending) {
    if (visited.has(route)) continue;
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 200, `Cannot export ${route}`);
    const dom = new JSDOM(await response.text());
    const document = dom.window.document;
    assert.ok(document.querySelector('main'), `${route} must be an HTML page`);
    for (const element of document.querySelectorAll(
      '[href], [src], [poster], [action]',
    )) {
      for (const attribute of ['href', 'src', 'poster', 'action']) {
        const value = element.getAttribute(attribute);
        if (!value?.startsWith('/') || value.startsWith('//')) continue;
        const url = new URL(value, origin);
        const pathname = url.pathname;
        if (element.tagName === 'A' && !extname(pathname))
          pending.add(pathname.replace(/\/$/, '') || '/');
        else if (attribute !== 'action') assets.add(pathname);
        const pagePath =
          extname(pathname) || pathname.endsWith('/')
            ? pathname
            : `${pathname}/`;
        element.setAttribute(
          attribute,
          `${base}${pagePath}${url.search}${url.hash}`,
        );
      }
    }
    const note = document.createElement('details');
    note.className = 'mx-auto max-w-5xl px-4 pb-4 text-xs text-ink-soft';
    const summary = document.createElement('summary');
    summary.className = 'cursor-pointer';
    summary.textContent = '演示说明';
    const description = document.createElement('p');
    description.className = 'mt-2 leading-relaxed';
    description.textContent = notice;
    note.append(summary, description);
    document.querySelector('body > footer')?.append(note);
    if (route === '/search') {
      const hint = document.createElement('p');
      hint.className = 'mt-4 text-sm text-ink-soft';
      hint.textContent =
        '展示版请通过课程目录、词典筛选和练习入口浏览内容。运行完整应用后可使用站内搜索。';
      document.querySelector('form[role="search"]')?.replaceWith(hint);
    }
    const directory = join(output, route);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), dom.serialize());
    dom.window.close();
    visited.add(route);
  }
  // Publish only media referenced by a rendered page, never the whole local media folder.
  for (const asset of assets) {
    const file = join(output, asset);
    if (extname(asset) === '.vtt' || asset.startsWith('/media/')) {
      const response = await fetch(`${origin}${asset}`);
      assert.equal(response.status, 200, `Missing captions: ${asset}`);
      await mkdir(resolve(file, '..'), { recursive: true });
      await writeFile(file, Buffer.from(await response.arrayBuffer()));
    } else await readFile(file);
  }
  assert.ok(
    visited.size >= 10,
    'The export must include the existing content pages',
  );
  await writeFile(join(output, '.nojekyll'), '');
  await writeFile(
    join(output, 'version.json'),
    JSON.stringify(
      {
        commit: execFileSync('git', ['rev-parse', 'HEAD'], {
          encoding: 'utf8',
        }).trim(),
        generatedAt,
      },
      null,
      2,
    ),
  );
  await writeFile(
    join(output, 'robots.txt'),
    `User-agent: *\nDisallow:\nSitemap: ${site.href}sitemap.xml\n`,
  );
  await writeFile(
    join(output, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...visited].map((route) => `<url><loc>${site.origin}${base}${route === '/' ? '/' : `${route}/`}</loc></url>`).join('')}</urlset>\n`,
  );
  process.stdout.write(
    `Exported ${visited.size} pages; verified ${assets.size} local assets and captions.\n`,
  );
} finally {
  await app.close();
}
