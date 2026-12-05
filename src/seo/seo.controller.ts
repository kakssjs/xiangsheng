import { Controller, Get, Header, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { ContentService } from '../content/content.service.js';

/**
 * /sitemap.xml and /robots.txt (outline §6, §14). The sitemap is generated from the
 * content index, so published pages are listed automatically and drafts never are.
 */
@Controller()
export class SeoController {
  constructor(
    private readonly content: ContentService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  sitemap(): string {
    const base = this.config.get('SITE_URL').replace(/\/+$/, '');
    const urls: string[] = [];
    const add = (path: string, changefreq: string, priority: string) =>
      urls.push(
        `  <url><loc>${base}${path}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`,
      );

    add('/', 'weekly', '1.0');
    add('/learn', 'weekly', '0.9');
    for (const course of this.content.listCourses()) {
      const coursePath = `/learn/${course.slug}`;
      add(coursePath, 'weekly', '0.8');
      for (const lesson of course.lessons) {
        add(`${coursePath}/${lesson.slug}`, 'weekly', '0.7');
      }
    }
    add('/glossary', 'monthly', '0.5');
    add('/practice', 'monthly', '0.5');
    add('/practice/raokouling', 'monthly', '0.4');
    for (const piece of this.content.listPieces()) {
      add(`/practice/guankou/${piece.slug}`, 'monthly', '0.4');
    }

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
      '',
    ].join('\n');
  }

  @Get('robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  robots(): string {
    const base = this.config.get('SITE_URL').replace(/\/+$/, '');
    return [
      'User-agent: *',
      'Disallow:',
      '',
      `Sitemap: ${base}/sitemap.xml`,
      '',
    ].join('\n');
  }
}
