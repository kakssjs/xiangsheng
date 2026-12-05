import { expect, test } from '@playwright/test';

// The lesson page at the widths WORKFLOW.md §5 asks for: 360, 768 and 1280 px. Besides the
// checks, each run leaves a screenshot under test-results/ for looking at by hand.

const WIDTHS = [
  { name: 'phone', width: 360, height: 740 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

for (const { name, width, height } of WIDTHS) {
  test.describe(`lesson page at ${width}px`, () => {
    test.use({ viewport: { width, height } });

    test('fits the viewport and keeps its controls usable', async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.goto('/learn/shuo-basics/baocaiming');
      await expect(page.locator('[data-player-controls]')).toBeVisible();

      // Nothing may force the page to scroll sideways.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      // The speed and loop buttons wrap rather than run off the edge.
      for (const control of await page
        .locator('[data-player-controls] button')
        .all()) {
        const box = await control.boundingBox();
        expect(box, 'button is laid out').not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 0.5);
      }

      expect(errors).toEqual([]);

      await page.screenshot({
        path: testInfo.outputPath(`lesson-${name}-${width}.png`),
        fullPage: true,
      });
    });
  });
}
