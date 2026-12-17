import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';
import { BilibiliService } from './../src/links/bilibili.service.js';

describe('Site (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      // The e2e app must not call the real API: CI egress is rate-limited by the
      // platform (HTTP 412), and tests must be independent of the network anyway.
      .overrideProvider(BilibiliService)
      .useValue({
        getVideo: async () => ({
          bvid: 'BV1EP4y1G7mK',
          title: 'E2E stub',
          owner: 'stub',
          ownerId: '0',
          duration: 40,
          url: 'https://www.bilibili.com/video/BV1EP4y1G7mK/',
        }),
      })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  /** A request the way a browser makes it. */
  const browse = (path: string) =>
    request(app.getHttpServer()).get(path).set('Accept', 'text/html');

  it('serves the home page with the course list and security headers', async () => {
    const response = await browse('/').expect(200);
    expect(response.text).toContain('<title>逗你学</title>');
    expect(response.text).toContain('逗你学 · 从听到说');
    expect(response.text).toContain('逗你学 · 先听明白，再练清楚。');
    expect(response.text).toContain('说的基本功');
    expect(response.text).toContain('今天就开口');
    expect(response.text).toContain('四是四，十是十');
    expect(response.text).toContain('27');
    expect(response.text).toContain('href="/practice/raokouling#drill-si-shi"');
    expect(response.text).toContain('href="/explore/history"');
    expect(response.text).toContain('href="/glossary#baofu"');
    expect(response.text).toContain('直接点播 · 15 个真实视频');
    expect(response.text.match(/<iframe /g)).toHaveLength(5);
    expect(response.text).toContain('BV1LK421y7T6');
    expect(response.text).toContain('BV1SK421C7Dt');
    expect(response.text).toContain('其他原站资源（不计入直接点播数量）');
    expect(response.headers['content-security-policy']).toContain(
      "default-src 'self'",
    );
  });
  it('rejects repeated and oversized search parameters without a server crash', async () => {
    await browse('/search?q=a&q=b').expect(400);
    await browse('/search?q=' + 'a'.repeat(201)).expect(400);
    await browse('/search?q=baofu').expect(200);
  });

  it('lists the lessons of a course', async () => {
    const response = await browse('/learn/shuo-basics').expect(200);
    expect(response.text).toContain('href="/learn/shuo-basics/baocaiming"');
  });

  it('connects the expanded learning path and renders all nine new lessons', async () => {
    const catalog = await browse('/learn').expect(200);
    expect(catalog.text).toContain('3 门课，12 个正式课时');
    for (const course of ['shuo-basics', 'pengdou-basics', 'stage-basics']) {
      await browse(`/learn/${course}`).expect(200);
      expect(catalog.text).toContain(`href="/learn/${course}"`);
    }
    for (const route of [
      'shuo-basics/yaozi-qingchu',
      'shuo-basics/tinglian-huanqi',
      'shuo-basics/jiezou-zhongyin',
      'pengdou-basics/tingdong-zaijie',
      'pengdou-basics/pudian-yuqi',
      'pengdou-basics/duihua-chuangzuo',
      'stage-basics/renwu-yuqi',
      'stage-basics/qunkou-lunci',
      'stage-basics/zuopin-fupan',
    ]) {
      const page = await browse(`/learn/${route}`).expect(200);
      expect(page.text).toContain('player.bilibili.com');
      expect(page.text).toContain(`data-lesson-key="${route}"`);
      expect(page.text).toContain('自检');
      expect(page.text).not.toContain('无声画面仅用于测试播放器');
    }
  });

  it('serves the glossary page with terms, pinyin, bilingual definitions, and nav link', async () => {
    const response = await browse('/glossary').expect(200);
    expect(response.text).toContain('href="/glossary"');
    expect(response.text).toContain('data-island="glossary-filter"');
    expect(response.text).toContain('包袱');
    expect(response.text).toContain('bāofu');
    expect(response.text).toContain('comedic gag');
    expect(response.text).toContain('href="/learn/shuo-basics/baocaiming"');
  });

  it('renders a lesson with the demo player and the timed script', async () => {
    const response = await browse('/learn/shuo-basics/baocaiming').expect(200);
    expect(response.text).toContain('data-island="lesson-player"');
    expect(response.text).toContain(
      'src="/media/lessons/shuo-basics/baocaiming-sample.mp4"',
    );
    expect(response.text).toContain('data-start="9" data-end="14.5"');
    // Each character of a line is wrapped with its reading; drop the readings and the tags
    // to compare the characters the learner sees.
    expect(
      response.text.replace(/<rt>[^<]*<\/rt>/g, '').replace(/<[^>]+>/g, ''),
    ).toContain('蒸羊羔、蒸熊掌、蒸鹿尾儿');
    expect(response.text).toContain('<h2>本课目标</h2>');
  });

  it('renders the creator video with sound enabled, attribution and an original-site fallback', async () => {
    const page = await browse('/learn/shuo-basics/raokouling-rumen').expect(
      200,
    );
    expect(page.text).toContain(
      'https://player.bilibili.com/player.html?bvid=BV1EP4y1G7mK',
    );
    expect(page.text).toContain('muted=0');
    expect(page.text).toContain('新西兰曲艺社');
    expect(page.text).toContain('B站视频信息：E2E stub');
    expect(page.text).toContain('UP主：stub');
    expect(page.text).toContain('原片时长 0:40');
    expect(page.text).toContain(
      'href="https://www.bilibili.com/video/BV1EP4y1G7mK/"',
    );
    expect(page.text).not.toContain('data-island="lesson-player"');
    expect(page.text).not.toContain('baocaiming-sample.mp4');
    expect(page.headers['content-security-policy']).toContain(
      'https://player.bilibili.com',
    );
  });

  it('keeps CCTV recordings at the official source and pairs them with practice tasks', async () => {
    const page = await browse('/learn/shuo-basics/baocaiming-tinglian').expect(
      200,
    );
    expect(page.text).toContain(
      'https://tv.cctv.com/2014/11/05/VIDE1415197086681997.shtml',
    );
    expect(page.text).toContain('分三轮跟练');
    expect(page.text).toContain('自我检查');
    expect(page.text).not.toContain('<iframe');
    expect(page.text).not.toContain('<video');
    const catalog = await browse('/learn/shuo-basics').expect(200);
    expect(catalog.text.indexOf('/baocaiming-tinglian"')).toBeLessThan(
      catalog.text.indexOf('/baocaiming"'),
    );
  });

  it('keeps the lesson and source link usable when the Bilibili API rejects a request', async () => {
    const lookup = vi
      .spyOn(app.get(BilibiliService), 'getVideo')
      .mockRejectedValueOnce(new Error('HTTP 412'));
    try {
      const page = await browse('/learn/shuo-basics/raokouling-rumen').expect(
        200,
      );
      expect(page.text).toContain('暂时无法核对B站视频信息');
      expect(page.text).toContain('打开原站，观看有声视频');
      expect(page.text).not.toContain('B站视频信息：E2E stub');
    } finally {
      lookup.mockRestore();
    }
  });

  it('distinguishes an unavailable video from an API transport error', async () => {
    const lookup = vi
      .spyOn(app.get(BilibiliService), 'getVideo')
      .mockResolvedValueOnce(null);
    try {
      const page = await browse('/learn/shuo-basics/raokouling-rumen').expect(
        200,
      );
      expect(page.text).toContain('B站暂未返回可用视频');
      expect(page.text).not.toContain('暂时无法核对B站视频信息');
    } finally {
      lookup.mockRestore();
    }
  });

  it('annotates the script with pinyin and shows the notes of a line', async () => {
    const response = await browse('/learn/shuo-basics/baocaiming').expect(200);
    expect(response.text).toContain('<ruby>蒸<rt>zhēng</rt></ruby>');
    // Erhua: one reading over both characters, with the author's reading where given.
    expect(response.text).toContain('<ruby>尾儿<rt>yǐr</rt></ruby>');
    expect(response.text).toContain('<ruby>肚儿<rt>dǔr</rt></ruby>');
    expect(response.text).toContain('data-line-note');
    // Punctuation is printed as it is, not annotated; each annotation is followed by
    // a break opportunity (<wbr>, see script-ruby.ts).
    expect(response.text).toContain('<rt>gāo</rt></ruby><wbr>、<ruby>蒸');
  });

  it('links timed captions from the video and serves them as WebVTT', async () => {
    const page = await browse('/learn/shuo-basics/baocaiming').expect(200);
    const track = page.text.match(/<track[^>]*src="([^"]+)"/)?.[1];
    expect(track).toBeTruthy();

    const captions = await request(app.getHttpServer())
      .get(track!)
      .expect(200)
      .expect('Content-Type', /text\/vtt/);
    expect(captions.text).toMatch(/^WEBVTT\n/);
    expect(captions.text).toContain('<v 甲>蒸羊羔');
  });

  it('has no captions for a lesson that does not exist', async () => {
    await request(app.getHttpServer())
      .get('/learn/shuo-basics/no-such-lesson/captions.vtt')
      .expect(404);
  });

  it('lists the pieces to practise, each linking to its demo lesson', async () => {
    const response = await browse('/practice').expect(200);
    expect(response.text).toContain('href="/practice/guankou/baocaiming"');
    expect(response.text).toContain('href="/learn/shuo-basics/baocaiming"');
  });

  it('renders the 贯口 trainer with its phrases, breath mark and the demo pace', async () => {
    const response = await browse('/practice/guankou/baocaiming').expect(200);
    expect(response.text).toContain('data-island="guankou-trainer"');
    expect(response.text).toContain('data-chars="37"');
    expect(response.text).toContain('data-demo-cpm="148"');
    expect(response.text).toContain('蒸羊羔、');
    expect(response.text).toContain('aria-label="气口"');
    // Rights first: the page says where the script comes from.
    expect(response.text).toContain('台本：传统段子');
  });

  it('has no trainer for a piece that does not exist', async () => {
    await request(app.getHttpServer())
      .get('/practice/guankou/no-such-piece')
      .expect(404);
  });

  it('shows browsers the 404 page', async () => {
    const response = await browse('/learn/shuo-basics/no-such-lesson').expect(
      404,
    );
    expect(response.text).toContain('页面不存在');
  });

  it('answers other clients with JSON errors', async () => {
    await request(app.getHttpServer())
      .get('/no-such-page')
      .expect(404)
      .expect('Content-Type', /json/);
  });

  it('serves the links directory with curated groups and platform names', async () => {
    const response = await browse('/links').expect(200);
    expect(response.text).toContain('官方账号与经典演出');
    expect(response.text).toContain('href="https://www.youtube.com/@yunqushe"');
    expect(response.text).toContain('YouTube ·');
    expect(response.text).toContain('账号');
    expect(response.text).toContain('来源核对 2026-12-05');
    expect(response.text).toContain('BV1Qy4y1Y7VA');
    expect(response.text).toContain('7691556223061573294');
    expect(response.text).toContain('<iframe');
    // The nav carries the directory entry.
    expect(response.text).toContain('href="/links"');
  });

  it('serves the history timeline grouped by decade with cited sources', async () => {
    const response = await browse('/explore/history').expect(200);
    expect(response.text).toContain('天津相声历史');
    expect(response.text).toContain('1900s');
    expect(response.text).toContain('相声传入天津');
    // Every fact cites its source (outline §9).
    expect(response.text).toContain('https://www.tj.gov.cn/tj/tjwh/');
  });

  it('answers link metadata for bilibili entries in the directory, with the API stubbed', async () => {
    // The e2e app must not call the real API (CI egress is rate-limited by the platform);
    // the module overrides BilibiliService with one that always answers.
    const response = await request(app.getHttpServer())
      .get('/links/0/1.json')
      .expect(200);
    expect(response.body).toMatchObject({
      platform: 'bilibili',
      url: 'https://www.bilibili.com/video/BV1EP4y1G7mK/',
      detail: {
        bvid: 'BV1EP4y1G7mK',
        title: 'E2E stub',
      },
    });
  });
  it('answers 404 for metadata of a link the directory does not have', async () => {
    await request(app.getHttpServer()).get('/links/99/0.json').expect(404);
    await request(app.getHttpServer()).get('/links/0/99.json').expect(404);
    await request(app.getHttpServer()).get('/links/no-such/0.json').expect(404);
  });

  it('serves the search page with results for a Chinese query and by pinyin', async () => {
    // Blank query: the page shows its hint instead of everything.
    const empty = await browse('/search').expect(200);
    expect(empty.text).toContain('输入关键词');

    const found = await browse('/search?q=报菜名').expect(200);
    expect(found.text).toContain('找到');
    expect(found.text).toContain('href="/learn/shuo-basics/baocaiming"');

    // Plain pinyin reaches the Chinese glossary terms.
    const pinyin = await browse('/search?q=baofu').expect(200);
    expect(pinyin.text).toContain('包袱');
    expect(pinyin.text).toContain('href="/glossary#baofu"');
  });

  it('answers nothing for a query nothing matches', async () => {
    const response = await browse('/search?q=xyz-nothing').expect(200);
    expect(response.text).toContain('没有找到');
  });

  it('serves the about page and the rights page, linked from the footer', async () => {
    const about = await browse('/about').expect(200);
    expect(about.text).toContain('<title>关于本站 · 逗你学</title>');
    expect(about.text).toContain('关于本站');
    expect(about.text).toContain('href="/about/rights"');

    const rights = await browse('/about/rights').expect(200);
    expect(rights.text).toContain('版权与下架政策');
    expect(rights.text).toContain('三个工作日');
  });

  it('serves graded tongue twisters with timer controls and a practice link', async () => {
    const hub = await browse('/practice').expect(200);
    expect(hub.text).toContain('href="/practice/raokouling"');
    const page = await browse('/practice/raokouling').expect(200);
    expect(page.text).toContain('data-island="raokouling-trainer"');
    expect(page.text).toContain('四是四，十是十');
    expect(page.text).toContain('data-seconds="28"');
    expect(page.text).toContain('data-confirm disabled');
    const sitemap = await request(app.getHttpServer())
      .get('/sitemap.xml')
      .expect(200);
    expect(sitemap.text).toContain('/practice/raokouling</loc>');
  });

  it('reports health', async () => {
    const response = await request(app.getHttpServer())
      .get('/healthz')
      .expect(200);
    expect(response.body).toMatchObject({ status: 'ok' });
  });

  it('serves a sitemap built from the content index, without draft-only pages', async () => {
    const response = await request(app.getHttpServer())
      .get('/sitemap.xml')
      .expect(200)
      .expect('Content-Type', /xml/);
    expect(response.text).toContain('<loc>http://localhost:3000/learn</loc>');
    expect(response.text).toContain(
      '<loc>http://localhost:3000/learn/shuo-basics/baocaiming</loc>',
    );
    expect(response.text).toContain(
      '<loc>http://localhost:3000/practice/guankou/baocaiming</loc>',
    );
    expect(response.text).toContain(
      '<loc>http://localhost:3000/glossary</loc>',
    );
  });

  it('points robots.txt at the sitemap', async () => {
    const response = await request(app.getHttpServer())
      .get('/robots.txt')
      .expect(200)
      .expect('Content-Type', /text\/plain/);
    expect(response.text).toContain(
      'Sitemap: http://localhost:3000/sitemap.xml',
    );
  });
});
