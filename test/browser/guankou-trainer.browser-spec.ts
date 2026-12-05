import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The 贯口 trainer (outline §11): hiding by stage, first-character hints, the timer, and
// progress kept in the browser. What the unit tests can't reach, because it needs a DOM.

const PIECE = '/practice/guankou/baocaiming';
const PROGRESS = 'xiangsheng.guankou.progress';

const phrase = (page: Page, nth: number) =>
  page.locator('[data-phrase]').nth(nth);
const hiddenCount = (page: Page) =>
  page.locator('[data-phrase][data-state="hidden"]').count();

test.beforeEach(async ({ page }) => {
  await page.goto(PIECE);
  // The island only mounts once its module loads; wait for the stage it marks as current.
  await expect(page.locator('[data-stage="read"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test.describe('贯口 trainer', () => {
  test('shows the whole text to begin with', async ({ page }) => {
    expect(await hiddenCount(page)).toBe(0);
    await expect(page.locator('[data-phrase]')).toHaveCount(14);
    await expect(page.getByRole('img', { name: '气口' })).toHaveCount(1);
  });

  test('hides the share of phrases a stage asks for, and the same ones each time', async ({
    page,
  }) => {
    // 30% of 14 phrases is 4.
    await page.getByRole('button', { name: '遮住三成' }).click();
    await expect(page.locator('[data-stage="hide30"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await hiddenCount(page)).toBe(4);
    await expect(page.locator('[data-trainer-status]')).toContainText(
      '已遮住 4 个短语',
    );
    const hidden30 = await page
      .locator('[data-phrase][data-state="hidden"]')
      .evaluateAll((nodes) => nodes.map((node) => node.textContent));

    // More is hidden at 60%, including everything that was hidden at 30%.
    await page.getByRole('button', { name: '遮住六成' }).click();
    expect(await hiddenCount(page)).toBe(8);
    const hidden60 = await page
      .locator('[data-phrase][data-state="hidden"]')
      .evaluateAll((nodes) => nodes.map((node) => node.textContent));
    for (const text of hidden30) expect(hidden60).toContain(text);

    // Back to 30%: the same phrases are hidden as before.
    await page.getByRole('button', { name: '遮住三成' }).click();
    expect(
      await page
        .locator('[data-phrase][data-state="hidden"]')
        .evaluateAll((nodes) => nodes.map((node) => node.textContent)),
    ).toEqual(hidden30);
  });

  test('shows the first character of each phrase as a hint', async ({
    page,
  }) => {
    await page.getByRole('button', { name: '首字提示' }).click();
    expect(await hiddenCount(page)).toBe(14);
    const hints = page.locator('[data-hint]:not([hidden])');
    await expect(hints).toHaveCount(14);
    await expect(hints.first()).toHaveText('蒸');
    // A hidden phrase keeps its space in the line, so the layout doesn't jump.
    const box = await phrase(page, 0).boundingBox();
    expect(box!.width).toBeGreaterThan(0);
  });

  test('hides everything for recall, and shows it again for a check', async ({
    page,
  }) => {
    await page.getByRole('button', { name: '默写' }).click();
    expect(await hiddenCount(page)).toBe(14);
    await expect(page.locator('[data-hint]:not([hidden])')).toHaveCount(0);

    await page.getByRole('button', { name: '显示全文' }).click();
    await expect(
      page.getByRole('button', { name: '显示全文' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(await hiddenCount(page)).toBe(0);

    await page.getByRole('button', { name: '显示全文' }).click();
    expect(await hiddenCount(page)).toBe(14);
  });

  test('times a run and compares it with the demo', async ({ page }) => {
    // 37 characters in about 15 seconds is about 148 characters per minute, the demo's pace.
    await page.evaluate(() => {
      const start = performance.now.bind(performance);
      let now = 0;
      performance.now = () => start() + now;
      window.setInterval(() => {
        now += 50;
      }, 1);
    });
    await page.getByRole('button', { name: '开始计时' }).click();
    await expect(page.getByRole('button', { name: '停下' })).toBeEnabled();
    await expect
      .poll(async () =>
        (await page.locator('[data-timer-display]').textContent())?.trim(),
      )
      .not.toBe('0:00');
    await page.getByRole('button', { name: '停下' }).click();
    await expect(page.locator('[data-result]')).toContainText('每分钟');
    await expect(page.locator('[data-result]')).toContainText(
      '示范是每分钟 148 字',
    );
    await expect(page.locator('[data-best]')).toContainText('最好成绩');

    await page.getByRole('button', { name: '归零' }).click();
    await expect(page.locator('[data-timer-display]')).toHaveText('0:00');
  });

  test('remembers the stage and the best run after a reload', async ({
    page,
  }) => {
    await page.getByRole('button', { name: '遮住六成' }).click();
    await page.reload();
    await expect(page.locator('[data-stage="hide60"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await hiddenCount(page)).toBe(8);

    const saved = await page.evaluate(
      (key) => localStorage.getItem(key),
      PROGRESS,
    );
    expect(JSON.parse(saved!)).toMatchObject({
      baocaiming: { stage: 'hide60', best: 0 },
    });
  });

  test('works without browser storage', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new Error('blocked');
      };
      Storage.prototype.setItem = () => {
        throw new Error('blocked');
      };
    });
    await page.goto(PIECE);
    await page.getByRole('button', { name: '遮住三成' }).click();
    expect(await hiddenCount(page)).toBe(4);
  });

  test('does not count a run that is too short to be a recitation', async ({
    page,
  }) => {
    await page.getByRole('button', { name: '开始计时' }).click();
    await page.getByRole('button', { name: '停下' }).click();
    await expect(page.locator('[data-result]')).toHaveText(
      '这次太短了，不算成绩',
    );
    await expect(page.locator('[data-best]')).toHaveText('');
  });
});

test.describe('accessibility', () => {
  test('has no automatic accessibility violations on the trainer page', async ({
    page,
  }) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

for (const width of [360, 768, 1280]) {
  test.describe(`trainer page at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('fits the viewport and keeps its controls inside it', async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      for (const control of await page.locator('[data-island] button').all()) {
        const box = await control.boundingBox();
        expect(box, 'button is laid out').not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 0.5);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  });
}
