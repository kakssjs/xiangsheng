import { Controller, Get, NotFoundException, Param, Render } from '@nestjs/common';
import { ContentService } from '../content/content.service.js';
import { BilibiliService } from './bilibili.service.js';
import { bvidFromUrl } from '../common/bilibili.js';

/**
 * /links (the directory) and /links/:group/:index.json (one link's live metadata from
 * Bilibili, for pages and tools that want more than the card). `group` and `index` are
 * the position of a curated group and of a link inside it (both from 0), because group
 * titles are Chinese and carry no ASCII slug. The JSON route reads only links that exist
 * in the content directory, so arbitrary ids can't be fetched through the site.
 */
@Controller('links')
export class LinksController {
  constructor(
    private readonly content: ContentService,
    private readonly bilibili: BilibiliService,
  ) {}

  @Get()
  @Render('pages/links')
  directory() {
    // No embeds on the directory page: a link card always shows the official URL, so the
    // learner lands on the platform itself and the CSP never needs frame-src here.
    return { groups: this.content.listLinkGroups() };
  }

  @Get(':group/:index.json')
  async linkMetadata(@Param('group') group: string, @Param('index') index: string) {
    const groupPosition = Number(group);
    const linkPosition = Number(index);
    if (!Number.isInteger(groupPosition) || !Number.isInteger(linkPosition)) {
      throw new NotFoundException();
    }
    const link =
      this.content.listLinkGroups()[groupPosition]?.links[linkPosition];
    if (!link) throw new NotFoundException();

    if (link.platform !== 'bilibili') {
      return {
        url: link.url,
        platform: link.platform,
        checkedAt: link.checkedAt,
        detail: null,
        note: 'metadata lookup is only wired for bilibili so far',
      };
    }
    const bvid = bvidFromUrl(link.url);
    if (!bvid) throw new NotFoundException();
    try {
      const video = await this.bilibili.getVideo(bvid);
      return {
        url: link.url,
        platform: link.platform,
        checkedAt: link.checkedAt,
        detail: video,
      };
    } catch {
      // The API is unreachable (rate limits, network): the directory link is still
      // valid, so answer with the card data and no detail rather than a 500.
      return {
        url: link.url,
        platform: link.platform,
        checkedAt: link.checkedAt,
        detail: null,
        note: 'metadata lookup is unavailable in this environment',
      };
    }
  }
}
