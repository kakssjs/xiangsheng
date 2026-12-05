import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  // Test our controls independently of Bilibili availability and login policies.
  await page.route('https://player.bilibili.com/**', (route) =>
    route.fulfill({
      body: '<html lang="zh"><title>播放器</title></html>',
      contentType: 'text/html',
    }),
  );
});

test('switches programs, wraps the queue and changes modes without restarting playback', async ({
  page,
}) => {
  await page.goto('/links');
  const programs = page.locator('[data-program]');
  const player = page.locator('[data-theater-player]');
  const first = await player.getAttribute('src');
  expect(await programs.count()).toBeGreaterThan(1);
  await page.locator('[data-next]').click();
  await expect(player).toHaveAttribute(
    'src',
    (await programs.nth(1).getAttribute('data-src'))!,
  );
  const second = await player.getAttribute('src');
  await page.getByRole('button', { name: '听相声', exact: true }).click();
  await expect(page.locator('[data-listen-note]')).toBeVisible();
  await expect(page.locator('[data-now-note]')).toBeHidden();
  await expect(page.locator('[data-program-list]')).toBeHidden();
  await expect(player).toHaveAttribute('src', second!);
  await page.getByRole('button', { name: '看相声', exact: true }).click();
  await expect(page.locator('[data-now-note]')).toBeVisible();
  await page.locator('[data-previous]').click();
  await expect(player).toHaveAttribute('src', first!);
  await page.locator('[data-previous]').click();
  await expect(programs.last()).toHaveAttribute('aria-pressed', 'true');
});

test('searches and persists favorites, with an honest empty state', async ({
  page,
}) => {
  await page.goto('/links');
  await page.locator('[data-favorites-only]').check();
  await expect(page.locator('[data-program-empty]')).toBeVisible();
  await page.locator('[data-favorite]').click();
  await expect(page.locator('[data-program-item]:visible')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('[data-favorite]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.locator('[data-program-search]').fill('岳云鹏');
  await expect(page.locator('[data-program-item]:visible')).toHaveCount(1);
  await page.locator('[data-program-search]').fill('no-matching-program');
  await expect(page.locator('[data-program-empty]')).toBeVisible();
});

test('fits a mobile viewport and has no automatic accessibility violations', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/links');
  await expect(page.locator('[data-enhanced-controls]')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  const result = await new AxeBuilder({ page }).exclude('iframe').analyze();
  expect(result.violations).toEqual([]);
});
