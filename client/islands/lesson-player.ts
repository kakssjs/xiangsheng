import { SKIP_SECONDS, percent, stepSpeed } from '../../src/common/player.js';
import { fill, type PlayerMessages } from '../../src/common/player-text.js';
import { formatTime } from '../../src/common/time.js';
import {
  findActiveIndex,
  makeLoop,
  shadowPause,
  type TimedSpan,
} from '../lib/timing.js';

/**
 * Enhances the server-rendered demo player in views/pages/lesson.liquid: playback speed,
 * skips, fullscreen, single-line and A-B loops, shadowing, keyboard shortcuts, and a
 * timeline and script that follow the video. Without JavaScript the page still has the
 * video with native controls and captions, the timeline and the full script.
 *
 * The island reads its lines, speeds and messages from the markup, so it holds no content
 * and no user-visible text.
 */
export function mount(root: HTMLElement): void {
  const video = root.querySelector<HTMLVideoElement>('[data-player-video]');
  const controls = root.querySelector<HTMLElement>('[data-player-controls]');
  if (!video || !controls) return;

  const messages = readMessages(
    root.querySelector<HTMLScriptElement>('[data-player-messages]'),
  );
  const script = root.querySelector<HTMLElement>('[data-script]');
  const lineButtons = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-line]'),
  ];
  const lines: TimedSpan[] = lineButtons.map((button) => ({
    start: Number(button.dataset.start),
    end: Number(button.dataset.end),
  }));
  const speedButtons = [
    ...controls.querySelectorAll<HTMLButtonElement>('[data-speed]'),
  ];
  const clearButton = controls.querySelector<HTMLButtonElement>(
    '[data-loop="clear"]',
  );
  const shadowButton =
    controls.querySelector<HTMLButtonElement>('[data-shadow]');
  const status = controls.querySelector<HTMLElement>('[data-loop-status]');
  const track = root.querySelector<HTMLElement>('[data-timeline-track]');
  const playhead = track?.querySelector<HTMLElement>(
    '[data-timeline-playhead]',
  );
  const stage = root.querySelector<HTMLElement>('[data-player-stage]');
  const scriptToggles = root.querySelector<HTMLElement>('[data-script-toggles]');
  const scriptList = root.querySelector<HTMLElement>('[data-script]');

  let loop: TimedSpan | null = null;
  let pointA: number | null = null;
  let shadowing = false;
  /** The line the learner is repeating right now, or null when the video plays on. */
  let repeating: number | null = null;
  let pauseTimer = 0;
  let active = -1;
  let frame = 0;

  const say = (text: string) => {
    if (status) status.textContent = text;
  };

  /**
   * Asks the video to play. Always asks: a video waiting for data reports `paused` false
   * while nothing plays, and skipping the request then (as this used to) left it stuck for
   * good after the next seek. Asking an already playing video to play does nothing.
   */
  const play = () => {
    video.play().catch(() => undefined);
  };

  const highlight = (index: number) => {
    if (active >= 0) lineButtons[active]?.removeAttribute('aria-current');
    active = index;
    const button = lineButtons[index];
    if (!button) return;
    button.setAttribute('aria-current', 'true');
    if (script) keepInView(script, button);
  };

  /** Ends a shadowing pause without going on to the next line. */
  const stopRepeating = () => {
    clearTimeout(pauseTimer);
    repeating = null;
  };

  const setShadowing = (on: boolean) => {
    if (!on) stopRepeating();
    shadowing = on;
    shadowButton?.setAttribute('aria-pressed', String(on));
    say(on ? messages.shadowOn : messages.shadowOff);
  };

  const setLoop = (next: TimedSpan | null) => {
    loop = next;
    pointA = null;
    if (clearButton) clearButton.disabled = next === null;
    say(
      next
        ? fill(messages.loop, {
            a: formatTime(next.start),
            b: formatTime(next.end),
          })
        : '',
    );
    if (next) video.currentTime = next.start;
  };

  /** Loops the current line. A loop repeats one line, so it replaces shadowing. */
  const loopCurrentLine = () => {
    const index = findActiveIndex(lines, video.currentTime);
    if (index < 0) {
      say(messages.noLine);
      return;
    }
    setShadowing(false);
    setLoop({ ...lines[index] });
    play();
  };

  /**
   * Pauses after line `index` so the learner can repeat it, then plays on from the next
   * line. The highlight moves to that next line first, so `sync` doesn't take the move for a
   * line heard in full and pause again.
   */
  const pauseForLine = (index: number) => {
    repeating = index;
    // The highlight stays on the line being repeated until the video moves on.
    highlight(index);
    video.pause();
    pauseTimer = window.setTimeout(
      () => {
        repeating = null;
        const next = lines[index + 1];
        if (!next) {
          setShadowing(false);
          return;
        }
        highlight(index + 1);
        video.currentTime = next.start;
        play();
      },
      shadowPause(lines[index]) * 1000,
    );
  };

  /** Wraps the loop, moves the playhead, highlights the line being spoken and pauses for shadowing. */
  const sync = () => {
    const now = video.currentTime;
    if (loop && now >= loop.end) video.currentTime = loop.start;

    if (playhead && track) {
      playhead.style.left = `${percent(now, Number(track.dataset.duration))}%`;
    }

    // While a line is being repeated the video stands still: keep its highlight where it is.
    if (repeating !== null) return;

    const index = findActiveIndex(lines, now);
    // Leaving a line while shadowing: that line has just been heard in full, so pause for it.
    // A seek or the end of a pause moves the highlight itself first, so it never counts.
    const heard = index !== active ? active : -1;
    highlight(index);
    if (heard >= 0 && shadowing && !video.paused) pauseForLine(heard);
  };

  // `timeupdate` (about 4 times a second) keeps loops and highlighting working even when the
  // browser pauses animation frames (background tabs, some in-app browsers). While frames do
  // run, checking on every frame makes the loop end precise.
  const tick = () => {
    sync();
    frame = requestAnimationFrame(tick);
  };

  /**
   * The video's length. Until the browser has loaded the metadata `duration` is NaN, so fall
   * back to what timing.yaml says: clamping a seek to 0 then would send the learner to the start.
   */
  const duration = () => {
    const loaded = video.duration;
    if (Number.isFinite(loaded) && loaded > 0) return loaded;
    const timed = Number(track?.dataset.duration);
    return Number.isFinite(timed) && timed > 0
      ? timed
      : Number.POSITIVE_INFINITY;
  };

  const seek = (time: number) => {
    // A pending shadowing pause would otherwise pull the video back to the line it was on.
    stopRepeating();
    if (loop && (time < loop.start || time >= loop.end)) setLoop(null);
    // Stopping a hair before the end keeps the video from finishing and resetting to its start.
    const end = Math.max(duration() - 0.05, 0);
    const target = Math.min(Math.max(time, 0), end);
    // The learner chose where to go: the line left behind wasn't heard in full.
    highlight(findActiveIndex(lines, target));
    video.currentTime = target;
    sync();
    play();
  };

  const skip = (seconds: number) => seek(video.currentTime + seconds);

  const setSpeed = (rate: number) => {
    video.playbackRate = rate;
    markSpeed(rate);
  };

  const markSpeed = (rate: number) => {
    for (const button of speedButtons) {
      button.setAttribute(
        'aria-pressed',
        String(Number(button.dataset.speed) === rate),
      );
    }
  };

  video.addEventListener('play', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  });
  video.addEventListener('pause', () => cancelAnimationFrame(frame));
  video.addEventListener('timeupdate', sync);
  video.addEventListener('seeked', sync);
  // Browsers reset playbackRate when the video loads: keep the buttons telling the truth.
  video.addEventListener('ratechange', () => markSpeed(video.playbackRate));

  for (const button of speedButtons) {
    button.addEventListener('click', () =>
      setSpeed(Number(button.dataset.speed)),
    );
  }

  for (const button of controls.querySelectorAll<HTMLButtonElement>(
    '[data-skip]',
  )) {
    button.addEventListener('click', () => skip(Number(button.dataset.skip)));
  }

  controls.querySelector('[data-fullscreen]')?.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void (stage ?? root).requestFullscreen();
  });

  lineButtons.forEach((button, index) => {
    button.addEventListener('click', () => seek(lines[index].start));
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    '[data-seek]',
  )) {
    button.addEventListener('click', () => seek(Number(button.dataset.seek)));
  }

  controls
    .querySelector('[data-loop="line"]')
    ?.addEventListener('click', loopCurrentLine);

  controls.querySelector('[data-loop="a"]')?.addEventListener('click', () => {
    stopRepeating();
    setLoop(null);
    pointA = video.currentTime;
    say(fill(messages.pointA, { a: formatTime(pointA) }));
  });

  controls.querySelector('[data-loop="b"]')?.addEventListener('click', () => {
    if (pointA === null) {
      say(messages.needPointA);
      return;
    }
    const next = makeLoop(pointA, video.currentTime);
    if (!next) {
      say(messages.pointsTooClose);
      return;
    }
    setShadowing(false);
    setLoop(next);
    play();
  });

  clearButton?.addEventListener('click', () => setLoop(null));

  shadowButton?.addEventListener('click', () => {
    const on = !shadowing;
    if (!on) {
      setShadowing(false);
      return;
    }
    // Start from the beginning of the line being heard, so the learner hears all of it.
    // Clearing the loop first: it also clears the status line that announces shadowing.
    setLoop(null);
    setShadowing(true);
    const index = findActiveIndex(lines, video.currentTime);
    if (index >= 0) seek(lines[index].start);
    else play();
  });

  layoutTimeline(track);
  markSpeed(video.playbackRate);
  controls.hidden = false;
  mountScriptToggles(scriptToggles, scriptList);
  sync();

  // On the document, not on the player: the shortcuts should work wherever the learner
  // left the cursor, without having to click into the player first.
  const onKeydown = (event: KeyboardEvent): void => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    const onControl =
      target?.closest('button, a, input, select, textarea, summary') != null;
    const typing =
      target?.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
      ) != null;

    // A focused control keeps Space and Enter for itself: on a script line they play that line.
    if (event.key === ' ' || event.key === 'Enter') {
      if (onControl) return;
      event.preventDefault();
      if (video.paused) play();
      else video.pause();
      return;
    }
    // Typing elsewhere on the page is not a shortcut.
    if (typing) return;
    // The video's own controls already use the arrow keys to seek.
    if (event.key.startsWith('Arrow') && target === video) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      skip(-SKIP_SECONDS);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      skip(SKIP_SECONDS);
    } else if (event.key === '[' || event.key === ']') {
      const rate = stepSpeed(video.playbackRate, event.key === '[' ? -1 : 1);
      if (rate !== null) {
        setSpeed(rate);
        say(fill(messages.speed, { rate }));
      }
    } else if (
      event.key.toLowerCase() === 'l' &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      if (loop) setLoop(null);
      else loopCurrentLine();
    }
  };
  document.addEventListener('keydown', onKeydown);
}

/**
 * The 拼音 and 注释 toggles over the script (template hidden; no JavaScript, no toggles).
 * Each turns one attribute on the list on or off and the CSS does the rest; what the learner
 * chose is remembered on this device. Without a list or toggles the page has nothing to do.
 */
export function mountScriptToggles(
  toggles: HTMLElement | null,
  list: HTMLElement | null,
): void {
  if (!toggles || !list) return;
  toggles.hidden = false;
  for (const button of toggles.querySelectorAll<HTMLButtonElement>(
    '[data-script-toggle]',
  )) {
    const what = button.dataset.scriptToggle ?? '';
    const attribute = `data-show-${what}`;
    const apply = (on: boolean) => {
      if (on) list.setAttribute(attribute, '');
      else list.removeAttribute(attribute);
      button.setAttribute('aria-pressed', String(on));
    };
    apply(readChoice(what));
    button.addEventListener('click', () => {
      const on = !list.hasAttribute(attribute);
      apply(on);
      writeChoice(what, on);
    });
  }
}

const CHOICES_KEY = 'xiangsheng.script-toggles';

function readChoices(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(CHOICES_KEY) ?? '') as Record<
      string,
      boolean
    >;
  } catch {
    return {};
  }
}

function readChoice(what: string): boolean {
  return readChoices()[what] === true;
}

function writeChoice(what: string, on: boolean): void {
  try {
    const choices = readChoices();
    if (on) choices[what] = true;
    else delete choices[what];
    localStorage.setItem(CHOICES_KEY, JSON.stringify(choices));
  } catch {
    // Storage unavailable (private mode, in-app browsers): the choice just doesn't stick.
  }
}

/** Positions the sections and beats of the timeline; templates carry no inline styles. */
function layoutTimeline(track: HTMLElement | null): void {
  if (!track) return;
  const duration = Number(track.dataset.duration);
  for (const section of track.querySelectorAll<HTMLElement>('[data-left]')) {
    section.style.left = `${section.dataset.left}%`;
    // 2px short of its share, so neighbouring sections read as separate blocks.
    section.style.width = `calc(${section.dataset.width}% - 2px)`;
  }
  for (const beat of track.querySelectorAll<HTMLElement>('[data-at]')) {
    beat.style.left = `${percent(Number(beat.dataset.at), duration)}%`;
  }
}

function readMessages(block: HTMLScriptElement | null): PlayerMessages {
  const text = block?.textContent;
  if (!text) throw new Error('The player has no messages block');
  return JSON.parse(text) as PlayerMessages;
}

/** Scrolls the script panel (not the page) so the current line stays visible. */
function keepInView(container: HTMLElement, element: HTMLElement): void {
  const top = element.offsetTop;
  const bottom = top + element.offsetHeight;
  if (top < container.scrollTop) {
    container.scrollTop = top;
  } else if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = bottom - container.clientHeight;
  }
}
