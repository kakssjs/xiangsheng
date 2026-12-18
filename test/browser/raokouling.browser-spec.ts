import { expect, test } from '@playwright/test';

const KEY = 'xiangsheng.raokouling.progress.v1';

test('records a clear timed drill locally and restores it after reload', async ({
  page,
}) => {
  await page.goto('/practice/raokouling');
  const drill = page.locator('[data-slug="si-shi"]');
  await expect(drill.locator('[data-progress]')).toContainText('尚无完成记录');
  await drill.locator('[data-start]').click();
  await expect(drill.locator('[data-stop]')).toBeEnabled();
  await page.waitForTimeout(700);
  await drill.locator('[data-stop]').click();
  await expect(drill.locator('[data-confirm]')).toBeEnabled();
  await drill.locator('[data-confirm]').click();
  await expect(drill.locator('[data-result]')).toContainText(
    '已完成慢而清楚目标',
  );
  await expect(drill.locator('[data-progress]')).toContainText(
    '本机最佳：慢而清楚',
  );
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}')['si-shi'].slow,
      KEY,
    ),
  ).toBeGreaterThan(0);
  await page.reload();
  await expect(drill.locator('[data-progress]')).toContainText(
    '本机最佳：慢而清楚',
  );

  for (const [slug, seconds] of [
    ['haihe-huanfan', 21],
    ['gulou-nieniu', 26],
    ['jianbing-tan', 30],
  ] as const) {
    const other = page.locator(`[data-slug="${slug}"]`);
    await expect(other.locator('[data-progress]')).toContainText(
      '尚无完成记录',
    );
    await other.locator('[data-target]').selectOption('natural');
    await expect(other.locator('[data-result]')).toContainText(
      `自然，${seconds} 秒内`,
    );
  }
  await expect(drill.locator('[data-target]')).toHaveValue('slow');

  await drill.locator('[data-target]').selectOption('fast');
  await expect(drill.locator('[data-result]')).toContainText('快速，14 秒内');
  await drill.locator('[data-start]').click();
  await drill.locator('[data-reset]').click();
  await expect(drill.locator('[data-stop]')).toBeDisabled();
  await expect(drill.locator('[data-confirm]')).toBeDisabled();
});
