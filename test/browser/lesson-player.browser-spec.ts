import { expect, test, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The demo player on the lesson page (outline §11): what the unit tests can't reach, because
// it only exists once a browser plays the video.

const LESSON = '/learn/shuo-basics/baocaiming';
const video = (page: Page) => page.locator('[data-player-video]');
const status = (page: Page) => page.locator('[data-loop-status]');
const currentLine = (page: Page) =>
  page.locator('[data-line][aria-current="true"]');

/** A percentage the island set as an inline style (computed styles come back in pixels). */
const inlineLeft = (locator: Locator) =>
  locator.evaluate((element) => (element as HTMLElement).style.left);

/**
 * The characters of the current line, without the readings inside its ruby annotations:
 * the line now renders each character with its pinyin, so matching the raw text (which
 * includes the readings) can't find the words the learner reads.
 */
const currentLineCharacters = (page: Page) =>
  currentLine(page)
    .locator('[data-line-text]')
    .evaluate((element) => {
      const clone = element.cloneNode(true) as HTMLElement;
      for (const rt of clone.querySelectorAll('rt')) rt.remove();
      return clone.textContent ?? '';
    });

/**
 * Records what the video element does, inside the page, so a failed media test can show
 * its timeline in the report. Polling from the test can miss an event; this can't.
 * readyState: 0 nothing, 1 metadata, 2 current frame, 3 future data, 4 enough data.
 */
async function recordVideoEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __videoEvents: string[] };
    w.__videoEvents = [];
    const media = document.querySelector<HTMLVideoElement>(
      '[data-player-video]',
    )!;
    const started = performance.now();
    const note = (what: string) =>
      w.__videoEvents.push(
        `${((performance.now() - started) / 1000).toFixed(2)}s ${what.padEnd(9)} t=${media.currentTime.toFixed(3)} ready=${media.readyState} paused=${media.paused}`,
      );
    for (const type of [
      'play',
      'pause',
      'seeking',
      'seeked',
      'ended',
      'waiting',
      'playing',
      'canplay',
      'suspend',
      'abort',
      'error',
    ]) {
      media.addEventListener(type, () => note(type));
    }
  });
}

const videoEvents = (page: Page) =>
  page.evaluate(() =>
    (
      (window as unknown as { __videoEvents?: string[] }).__videoEvents ?? []
    ).join('\n'),
  );

/**
 * Puts the video at `seconds`, playing, and returns once it is really underway: the clock
 * has moved past `seconds`. `paused` turns false as soon as play is requested, while the
 * browser may still be waiting for the data to play; acting on the video in that window
 * means seeking a seek that hasn't finished, which stalls playback under load.
 */
async function playFrom(page: Page, seconds: number): Promise<void> {
  await video(page).evaluate((element, time) => {
    const media = element as HTMLVideoElement;
    media.currentTime = time;
    void media.play();
  }, seconds);
  await expect
    .poll(() =>
      video(page).evaluate(
        (element) => (element as HTMLVideoElement).currentTime,
      ),
    )
    .toBeGreaterThan(seconds + 0.2);
}

test.beforeEach(async ({ page }, testInfo) => {
  // A test annotated "navigates-itself" opens the page on its own, e.g. to hold the video
  // request back before the page asks for it.
  if (testInfo.annotations.some((a) => a.type === 'navigates-itself')) return;
  await page.goto(LESSON);
  // The island only mounts once the video can be sought; wait for the controls it reveals.
  await expect(page.locator('[data-player-controls]')).toBeVisible();
  await recordVideoEvents(page);
});

// A failed media test shows what the video actually did, since the assertion alone can't
// say whether the video paused, stalled or never got its data.
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    const events = await videoEvents(page).catch(() => '(page gone)');
    if (events) console.log(`\nvideo events:\n${events}`);
  }
});

test.describe('demo player', () => {
  test('shows its controls, captions and a timeline laid out from the content', async ({
    page,
  }) => {
    await expect(video(page)).toHaveAttribute('controls', '');
    const track = page.locator('track');
    await expect(track).toHaveAttribute('kind', 'captions');

    // Sections are positioned by the island, so the template carries no inline styles.
    const sections = page.locator('[data-timeline-track] [data-left]');
    await expect(sections).toHaveCount(3);
    // The middle section, 9–31s of 40s, covers 22.5% to 77.5% of the track.
    const middle = sections.nth(1);
    await expect.poll(() => inlineLeft(middle)).toBe('22.5%');
    // ...and is laid out 55% of the track wide, less a 2px gap before the next section.
    const widths = await page.evaluate(() => {
      const track = document.querySelector('[data-timeline-track]')!;
      const section = track.querySelectorAll('[data-left]')[1]!;
      return {
        track: track.getBoundingClientRect().width,
        section: section.getBoundingClientRect().width,
      };
    });
    expect(widths.section).toBeCloseTo(widths.track * 0.55 - 2, 0);

    const beats = page.locator('[data-timeline-track] [data-beat]');
    // The first beat, at 14.5s of 40s, is a breathing point.
    await expect(beats.first()).toHaveAttribute('data-beat', 'breath');
    await expect.poll(() => inlineLeft(beats.first())).toBe('36.25%');
  });

  test('changes speed from the buttons and with [ and ]', async ({ page }) => {
    await page.getByRole('button', { name: '0.75×' }).click();
    await expect(video(page)).toHaveJSProperty('playbackRate', 0.75);
    await expect(page.getByRole('button', { name: '0.75×' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: '1×' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // The shortcut works from anywhere in the player, not only on a button.
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press(']');
    await expect(video(page)).toHaveJSProperty('playbackRate', 0.9);
    await expect(status(page)).toHaveText('速度 0.9×');
    await page.keyboard.press('[');
    await page.keyboard.press('[');
    await expect(video(page)).toHaveJSProperty('playbackRate', 0.5);
    // Already at the slowest speed: nothing changes and nothing breaks.
    await page.keyboard.press('[');
    await expect(video(page)).toHaveJSProperty('playbackRate', 0.5);
  });

  test('skips five seconds with the buttons and the arrow keys', async ({
    page,
  }) => {
    await playFrom(page, 10);
    const position = () =>
      video(page).evaluate(
        (element) => (element as HTMLVideoElement).currentTime,
      );

    // Each step moves the video five seconds from wherever it is, however long the
    // click took and however far the video ran in the meantime.
    const beforeForward = await position();
    await page.getByRole('button', { name: '前进 5 秒' }).click();
    await expect.poll(position).toBeGreaterThan(beforeForward + 4.5);

    const beforeBack = await position();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(position).toBeLessThan(beforeBack - 4.5);
  });

  test('toggles play and pause with the space bar', async ({ page }) => {
    await playFrom(page, 2);
    await page.locator('h1').click();
    await page.keyboard.press('Space');
    await expect
      .poll(() =>
        video(page).evaluate((element) => (element as HTMLVideoElement).paused),
      )
      .toBe(true);
    await page.keyboard.press('Space');
    await expect
      .poll(() =>
        video(page).evaluate((element) => (element as HTMLVideoElement).paused),
      )
      .toBe(false);
  });

  test('lets Space on a focused script line play that line instead of pausing', async ({
    page,
  }) => {
    const fourth = page.locator('[data-line]').nth(3);
    await fourth.focus();
    await page.keyboard.press('Space');
    await expect.poll(() => currentLineCharacters(page)).toContain('蒸羊羔');
    await expect
      .poll(() =>
        video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      )
      .toBeGreaterThan(9);
  });

  test('loops the current line with the button and with L', async ({
    page,
  }) => {
    await playFrom(page, 10);
    await page.keyboard.press('l');
    await expect(status(page)).toHaveText('循环 0:09–0:14');
    await expect(page.locator('[data-loop="clear"]')).toBeEnabled();

    // Let the loop run past its end: it starts over instead of going on.
    await video(page).evaluate((element) => {
      (element as HTMLVideoElement).currentTime = 14.4;
    });
    await expect
      .poll(
        () =>
          video(page).evaluate(
            (element) => (element as HTMLVideoElement).currentTime,
          ),
        {
          timeout: 5_000,
        },
      )
      .toBeLessThan(13);
    await expect.poll(() => currentLineCharacters(page)).toContain('蒸羊羔');

    await page.keyboard.press('l');
    await expect(page.locator('[data-loop="clear"]')).toBeDisabled();
  });

  test('sets an A-B loop and clears it when the playhead leaves it', async ({
    page,
  }) => {
    await page.getByRole('button', { name: '设 B 点' }).click();
    await expect(status(page)).toHaveText('请先设 A 点');

    await playFrom(page, 9);
    await page.getByRole('button', { name: '设 A 点' }).click();
    // The video keeps playing while the click travels, so the A point may be a hair later
    // than 9s (WORKFLOW.md §10: assert the action, not where the video ended up).
    await expect(status(page)).toHaveText(/A 点 0:(09|10)/);
    await video(page).evaluate((element) => {
      (element as HTMLVideoElement).currentTime = 20;
    });
    await page.getByRole('button', { name: '设 B 点' }).click();
    // The loop is exactly A–20s; A itself drifted with the playing video (see above).
    await expect(status(page)).toHaveText(/循环 0:(09|10)–0:20/);

    // Seeking to a line outside the loop ends the loop rather than fighting the learner.
    await page.locator('[data-line]').last().click();
    await expect(page.locator('[data-loop="clear"]')).toBeDisabled();
  });

  test('pauses after each line in shadowing mode, then goes on to the next line', async ({
    page,
  }) => {
    await playFrom(page, 3.6);
    await page.getByRole('button', { name: '跟读' }).click();
    await expect(page.getByRole('button', { name: '跟读' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(status(page)).toHaveText('跟读：每句后暂停，跟着说一遍');
    // Shadowing rewinds to the start of the line being heard.
    await expect
      .poll(() =>
        video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      )
      .toBeLessThan(4);

    // Line 2 (练哪段？, 3.5–5.5s) ends: the video pauses with the highlight on that line.
    await expect
      .poll(
        () =>
          video(page).evaluate(
            (element) => (element as HTMLVideoElement).paused,
          ),
        {
          timeout: 4_000,
        },
      )
      .toBe(true);
    await expect.poll(() => currentLineCharacters(page)).toContain('练哪段');

    // The pause is 1.2 × the line's 2 seconds, after which line 3 plays.
    await expect
      .poll(
        () =>
          video(page).evaluate(
            (element) => (element as HTMLVideoElement).paused,
          ),
        {
          timeout: 4_000,
        },
      )
      .toBe(false);
    await expect.poll(() => currentLineCharacters(page)).toContain('您听好了');

    await page.getByRole('button', { name: '跟读' }).click();
    await expect(page.getByRole('button', { name: '跟读' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('ending shadowing during a pause leaves the video where it is', async ({
    page,
  }) => {
    await playFrom(page, 3.6);
    await page.getByRole('button', { name: '跟读' }).click();
    // Under load the video may take a while to reach the end of the line, so the pause
    // itself may be late; give the poll room (WORKFLOW.md §10: load makes timing move).
    await expect
      .poll(
        () =>
          video(page).evaluate(
            (element) => (element as HTMLVideoElement).paused,
          ),
        {
          timeout: 10_000,
        },
      )
      .toBe(true);
    const pausedAt = await video(page).evaluate(
      (element) => (element as HTMLVideoElement).currentTime,
    );

    await page.getByRole('button', { name: '跟读' }).click();
    // Longer than the pause would have lasted: the timer must be gone.
    await page.waitForTimeout(3_000);
    expect(
      await video(page).evaluate(
        (element) => (element as HTMLVideoElement).currentTime,
      ),
    ).toBeCloseTo(pausedAt, 1);
  });

  test(
    'plays on from the line, and pauses after it, when shadowing starts on a line still loading',
    {
      annotation: [
        {
          type: 'navigates-itself',
          description: 'holds the video request back first',
        },
      ],
    },
    async ({ page }) => {
      // A slow connection. Chromium fetches the start of the video with its first request
      // (that is enough to know its length and to play the opening seconds) and asks for
      // the rest only when the playhead moves there. Let the first request through and hold
      // the others, so a seek past the opening finds nothing to play.
      let release!: () => void;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      let requests = 0;
      let arrived!: () => void;
      const secondRequest = new Promise<void>((resolve) => {
        arrived = resolve;
      });
      await page.route('**/*.mp4', async (route) => {
        requests += 1;
        if (requests > 1) {
          arrived();
          await held;
        }
        await route.continue();
      });

      await page.goto(LESSON);
      await expect(page.locator('[data-player-controls]')).toBeVisible();
      await recordVideoEvents(page);
      // Line 5 (14.5–20s) lies beyond the opening the browser has buffered.
      await video(page).evaluate((element) => {
        const media = element as HTMLVideoElement;
        media.currentTime = 15;
        void media.play();
      });
      // Not paused, as far as `paused` says, with nothing to play yet. HAVE_FUTURE_DATA (3)
      // means the browser has data to go on with.
      await expect
        .poll(() =>
          video(page).evaluate(
            (element) => (element as HTMLVideoElement).readyState,
          ),
        )
        .toBeLessThan(3);
      // The browser has asked for the data the seek needs, and that request is on hold.
      await secondRequest;
      expect(
        await video(page).evaluate(
          (element) => (element as HTMLVideoElement).paused,
        ),
      ).toBe(false);

      await page.getByRole('button', { name: '跟读' }).click();
      release();

      // Once the data arrives the line must play, and shadowing must pause after it.
      await expect
        .poll(
          () =>
            video(page).evaluate(
              (element) => (element as HTMLVideoElement).paused,
            ),
          { timeout: 10_000 },
        )
        .toBe(true);
      expect(
        await video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      ).toBeGreaterThan(19);
      await expect.poll(() => currentLineCharacters(page)).toContain('卤猪');
    },
  );

  test('seeks from the timeline, the beat list and the script', async ({
    page,
  }) => {
    await page.locator('[data-timeline-track] [data-left]').nth(2).click();
    await expect
      .poll(() =>
        video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      )
      .toBeGreaterThanOrEqual(31);

    await page.locator('details summary').click();
    await page.getByRole('button', { name: /停半拍再抖/ }).click();
    await expect
      .poll(() =>
        video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      )
      .toBeGreaterThanOrEqual(35);

    await page.locator('[data-line]').nth(4).click();
    await expect.poll(() => currentLineCharacters(page)).toContain('卤猪');
  });

  test('moves the playhead along the timeline as the video plays', async ({
    page,
  }) => {
    await playFrom(page, 20);
    // Wherever the video has got to, the playhead stands at the same share of the track.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const media = document.querySelector<HTMLVideoElement>(
            '[data-player-video]',
          )!;
          const playhead = document.querySelector<HTMLElement>(
            '[data-timeline-playhead]',
          )!;
          const video = (media.currentTime / 40) * 100;
          return Math.abs(parseFloat(playhead.style.left) - video);
        }),
      )
      .toBeLessThan(0.5);
  });

  test(
    'seeks to the right place when the video has not loaded yet',
    {
      annotation: [
        {
          type: 'navigates-itself',
          description: 'holds the video request back first',
        },
      ],
    },
    async ({ page }) => {
      // Hold the video back, as on a slow connection, until the learner has clicked a line.
      let release!: () => void;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route('**/*.mp4', async (route) => {
        await held;
        await route.continue();
      });

      await page.goto(LESSON);
      await expect(page.locator('[data-player-controls]')).toBeVisible();
      await recordVideoEvents(page);
      expect(
        await video(page).evaluate(
          (element) => (element as HTMLVideoElement).duration,
        ),
      ).toBeNaN();

      await page.locator('[data-line]').nth(4).click();
      // Line 5 starts at 14.5s. Before the fix the seek was clamped to 0.
      expect(
        await video(page).evaluate(
          (element) => (element as HTMLVideoElement).currentTime,
        ),
      ).toBeCloseTo(14.5, 1);

      release();
      await expect.poll(() => currentLineCharacters(page)).toContain('卤猪');
    },
  );
});

test.describe('script toggles', () => {
  const pinyinButton = (page: Page) =>
    page.locator('[data-script-toggle="pinyin"]');
  const notesButton = (page: Page) =>
    page.locator('[data-script-toggle="notes"]');
  const script = (page: Page) => page.locator('[data-script]');
  /** The height of the first script line, so a test can tell whether readings take space. */
  const firstLineHeight = (page: Page) =>
    page.locator('[data-line]').first().evaluate((element) => element.clientHeight);

  test('shows and hides the pinyin and the notes of the script', async ({
    page,
  }) => {
    // The toggles are hidden without JavaScript; the island reveals them.
    await page.goto(LESSON);
    const toggles = page.locator('[data-script-toggles]');
    await expect(toggles).toBeVisible();

    // 拼音 off: the readings are in the page (e2e checks that) but take no space.
    await expect(pinyinButton(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(script(page)).not.toHaveAttribute('data-show-pinyin');
    const without = await firstLineHeight(page);
    expect(without).toBeGreaterThan(0);

    await pinyinButton(page).click();
    await expect(pinyinButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(script(page)).toHaveAttribute('data-show-pinyin', '');
    const withPinyin = await firstLineHeight(page);
    expect(withPinyin).toBeGreaterThan(without);

    await pinyinButton(page).click();
    await expect(script(page)).not.toHaveAttribute('data-show-pinyin');

    // 注释 off: the note is in the page; on, it is shown under its line.
    const notedLine = page
      .locator('[data-line]')
      .filter({ has: page.locator('[data-line-note]') })
      .first();
    await expect(notedLine).toHaveCount(1);
    await expect(
      notedLine.locator('[data-line-note]'),
    ).toBeHidden();
    await notesButton(page).click();
    await expect(script(page)).toHaveAttribute('data-show-notes', '');
    await expect(notedLine.locator('[data-line-note]')).toBeVisible();
    await notesButton(page).click();
    await expect(notedLine.locator('[data-line-note]')).toBeHidden();
  });

  test('remembers the choices on the next visit', async ({ page, context }) => {
    await page.goto(LESSON);
    await expect(pinyinButton(page)).toBeVisible();
    await pinyinButton(page).click();
    await expect(script(page)).toHaveAttribute('data-show-pinyin', '');

    const second = await context.newPage();
    await second.goto(LESSON);
    await expect(pinyinButton(second)).toHaveAttribute('aria-pressed', 'true');
    await expect(script(second)).toHaveAttribute('data-show-pinyin', '');
    await expect(notesButton(second)).toHaveAttribute('aria-pressed', 'false');

    // Turning it off again clears the memory, not just the attribute.
    await pinyinButton(second).click();
    await expect(pinyinButton(second)).toHaveAttribute('aria-pressed', 'false');
    const third = await context.newPage();
    await third.goto(LESSON);
    await expect(script(third)).not.toHaveAttribute('data-show-pinyin');
  });
});

test.describe('accessibility', () => {
  test('has no automatic accessibility violations on the lesson page', async ({
    page,
  }) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
