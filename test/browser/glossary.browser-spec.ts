import { expect, test } from '@playwright/test';

test.describe('glossary page', () => {
  test('filters by initial letter and search query', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/glossary');
    const items = page.locator('[data-glossary-item]');
    const total = await items.count();
    expect(total).toBeGreaterThan(0);

    // Filter by initial letter "B" (e.g. 包袱, 板眼)
    await page.locator('[data-glossary-letter="B"]').click();
    await expect(page.locator('#baofu')).toBeVisible();
    await expect(page.locator('#guankou')).toBeHidden();

    // Reset to all, then search by English / Chinese
    await page.locator('[data-glossary-letter=""]').click();
    await expect(page.locator('#guankou')).toBeVisible();

    const search = page.locator('[data-glossary-search]');
    await search.fill('贯口');
    await expect(page.locator('#guankou')).toBeVisible();
    await expect(page.locator('#baofu')).toBeHidden();

    // Empty state when nothing matches
    await search.fill('zzzz-no-match');
    await expect(page.locator('[data-glossary-empty]')).toBeVisible();
    await expect(page.locator('[data-glossary-count]')).toContainText('0');

    expect(errors).toEqual([]);
  });

  test('fits 360px mobile viewport without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/glossary');
    await expect(page.locator('[data-glossary-list]')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
