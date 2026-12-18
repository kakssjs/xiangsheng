import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('switches topics without losing feedback and retries only missed questions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/practice');
  const panel = page.locator('[data-quiz]:visible');
  const choices = panel.locator('[data-choice]');
  const next = panel.locator('[data-next]');
  const first = panel.locator('[data-scene]');
  await expect(first).toContainText('天津之眼');
  await choices.first().press('Enter');
  await expect(panel.locator('[data-miss]')).toContainText('您怎么拍的');
  await expect(choices.nth(1)).toHaveAttribute('data-result', 'right');
  await expect(panel.locator('[data-note]')).toBeFocused();
  await expect(panel.locator('[data-choice]:enabled')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: /找包袱/ }).click();
  await expect(first).toContainText('排练');
  await expect(choices.first()).toBeEnabled();
  await page.getByRole('button', { name: /捧哏接话/ }).click();
  await expect(panel.locator('[data-miss]')).toBeVisible();
  await next.press('Enter');
  await expect(panel.locator('[data-cue]')).toBeFocused();
  for (const correct of [0, 2, 0, 1]) {
    await choices.nth(correct).click();
    await expect(panel.locator('[data-hit]')).toBeVisible();
    await next.click();
  }
  await expect(panel.locator('[data-tally]')).toHaveText('4');
  await page.getByRole('button', { name: /只练错题/ }).click();
  await expect(first).toContainText('天津之眼');
  await expect(panel.locator('[data-total]')).toHaveText('1');
  await choices.nth(1).click();
  await next.click();
  await expect(panel.locator('[data-perfect]')).toBeVisible();
  await expect(panel.locator('[data-retry]')).toBeHidden();
  await page.getByRole('button', { name: '整组再练' }).click();
  await expect(panel.locator('[data-total]')).toHaveText('5');
  await expect(panel.locator('[data-score]')).toHaveText('0');
  await expect(panel.locator('[data-feedback]')).toBeHidden();
});

test('the home practice link opens three playable sets with related lessons', async ({
  page,
}) => {
  await page.route('https://player.bilibili.com/**', (route) =>
    route.fulfill({ body: '' }),
  );
  await page.goto('/');
  await page.getByRole('link', { name: /换你来捧一句/ }).click();
  await expect(page).toHaveURL('/practice');
  const topics = page.locator('[data-topic]');
  await expect(topics).toHaveCount(3);
  for (const topic of await topics.all()) {
    await topic.click();
    await expect(topic).toHaveAttribute('aria-pressed', 'true');
    const panel = page.locator('[data-quiz]:visible');
    const lesson = await panel
      .getByRole('link', { name: /回看相关课程/ })
      .getAttribute('href');
    expect((await page.request.get(lesson!)).status()).toBe(200);
    for (let i = 1; i <= 5; i++) {
      await expect(panel.locator('[data-position]')).toHaveText(String(i));
      await panel.locator('[data-choice]').first().click();
      await expect(panel.locator('[data-right]:visible')).toHaveCount(1);
      await expect(panel.locator('[data-explanation]')).not.toBeEmpty();
      await panel.locator('[data-next]').click();
    }
    await expect(panel.locator('[data-summary]')).toBeVisible();
  }
});
