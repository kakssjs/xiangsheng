import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // These tests cover local navigation and storage, not third-party video availability.
  await page.route('https://player.bilibili.com/**', (route) =>
    route.fulfill({
      body: '<html lang="zh"><title>播放器</title></html>',
      contentType: 'text/html',
    }),
  );
});

test('inner pages share the favicon and a named link back to the home page', async ({
  page,
}) => {
  await page.goto('/learn');
  const brand = page.getByRole('link', { name: '逗你学', exact: true });
  const icon = page.locator('link[rel="icon"][type="image/svg+xml"]');
  const src = await icon.getAttribute('href');
  expect(src).toBeTruthy();
  await expect(brand.locator('img')).toHaveAttribute('src', src!);
  await brand.click();
  await expect(page).toHaveURL('/');
  await expect(icon).toHaveAttribute('href', src!);
  await expect(brand.locator('img')).toHaveAttribute('src', src!);
});

test('mobile pages link home from both the main navigation and footer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const nav = page.getByRole('navigation', { name: '主导航' });
  const home = nav.getByRole('link', { name: '首页', exact: true });
  const back = page
    .getByRole('navigation', { name: '页脚导航' })
    .getByRole('link', { name: '返回首页' });

  await page.goto('/learn/shuo-basics');
  await expect(home).toBeInViewport({ ratio: 1 });
  await expect(home).not.toHaveAttribute('aria-current', 'page');
  await home.click();
  await expect(page).toHaveURL('/');
  await expect(home).toHaveAttribute('aria-current', 'page');
  await expect(back).toHaveCount(0);

  await nav.getByRole('link', { name: '练习' }).click();
  await expect(page).toHaveURL('/practice');
  await back.click();
  await expect(page).toHaveURL('/');
});

test('home shows the stage and the three courses without covering their titles', async ({
  page,
}) => {
  await page.goto('/');
  const stage = page.getByRole('img', { name: /两位天津演员/ });
  await expect(stage).toBeVisible();
  await expect(page.locator('.course-cover h3')).toHaveText([
    '说的基本功',
    '捧逗与包袱入门',
    '人物与舞台表达',
  ]);
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  );
  for (const width of [360, 640, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 820 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    for (const cover of await page.locator('.course-cover').all()) {
      const title = await cover.getByRole('heading').boundingBox();
      const art = await cover.locator('img').boundingBox();
      expect(
        title &&
          art &&
          (title.x + title.width <= art.x || art.y + art.height <= title.y),
      ).toBe(true);
    }
  }
});

test('home opens published lessons in order and sends searches to the site index', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: '开始第一课' })).toHaveAttribute(
    'href',
    '/learn/shuo-basics/raokouling-rumen',
  );
  await expect(page.getByRole('link', { name: '去听相声' })).toHaveAttribute(
    'href',
    '/links',
  );
  const directories = page.locator('details[name="home-courses"]');
  await expect(directories).toHaveCount(3);
  for (const [index, count] of [6, 3, 3].entries()) {
    const directory = directories.nth(index);
    await directory.locator('summary').press('Enter');
    await expect(directory.getByRole('link')).toHaveCount(count);
    await expect(directory.getByRole('link').first()).toBeVisible();
  }
  await page.getByRole('searchbox').fill('baofu');
  await page.getByRole('searchbox').press('Enter');
  await expect(
    page.locator('[data-search-output] a[href="/glossary#baofu"]'),
  ).toBeVisible();
});

test('search supports direct queries, submissions and empty results', async ({
  page,
}) => {
  await page.goto('/search?q=baofu');
  const results = page.locator('[data-search-output]');
  await expect(
    results.getByRole('link', { name: '包袱', exact: true }),
  ).toHaveAttribute('href', '/glossary#baofu');
  await page.getByRole('searchbox').fill('不存在的关键词xyz');
  await page.getByRole('button', { name: '搜索', exact: true }).click();
  await expect(page.locator('[data-search-status]')).toHaveText(
    '找到 0 条结果',
  );
  await expect(results.getByRole('link')).toHaveCount(0);
  await page.getByRole('searchbox').fill('报菜名');
  await page.getByRole('button', { name: '搜索', exact: true }).click();
  await expect(results.getByRole('link').first()).toBeVisible();
});

test('lesson completion persists, appears in the course and can be undone', async ({
  page,
}) => {
  await page.goto('/learn/shuo-basics/raokouling-rumen');
  const lessonUrl = page.url();
  const key = await page
    .locator('[data-lesson-key]')
    .getAttribute('data-lesson-key');
  await page.locator('[data-complete]').click();
  await expect(page.locator('[data-complete]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(page.locator('[data-complete]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('link', { name: '返回课程目录', exact: true }).click();
  await expect(page.locator(`[data-progress-key="${key}"]`)).toBeVisible();
  await page.goto(lessonUrl);
  await page.locator('[data-complete]').click();
  await expect(page.locator('[data-complete]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page
    .getByRole('navigation', { name: '继续学习' })
    .getByRole('link', { name: /^下一课/ })
    .click();
  await expect(page).toHaveURL(/\/baocaiming-tinglian$/);
  await page
    .getByRole('navigation', { name: '继续学习' })
    .getByRole('link', { name: /^上一课/ })
    .click();
  await expect(page).toHaveURL(/\/raokouling-rumen$/);
});

test('blocked browser storage reports the failure without marking completion', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('blocked');
    };
  });
  await page.goto('/learn/shuo-basics/raokouling-rumen');
  await page.locator('[data-complete]').click();
  await expect(page.locator('[data-progress-status]')).toContainText(
    '无法保存记录',
  );
  await expect(page.locator('[data-complete]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
