import { formatTime } from '../../src/common/time.js';
import { findActiveIndex, makeLoop, type TimedSpan } from '../lib/timing.js';

/**
 * Enhances the server-rendered demo player in views/pages/lesson.liquid: playback speed,
 * single-line and A-B loops, and a script that follows the video. Without JavaScript the
 * page still has the video with native controls and the full script.
 */
export function mount(root: HTMLElement): void {
  const video = root.querySelector<HTMLVideoElement>('[data-player-video]');
  const controls = root.querySelector<HTMLElement>('[data-player-controls]');
  if (!video || !controls) return;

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
  const status = controls.querySelector<HTMLElement>('[data-loop-status]');

  let loop: TimedSpan | null = null;
  let pointA: number | null = null;
  let active = -1;
  let frame = 0;

  const say = (text: string) => {
    if (status) status.textContent = text;
  };

  const play = () => {
    if (video.paused) video.play().catch(() => undefined);
  };

  const setLoop = (next: TimedSpan | null) => {
    loop = next;
    pointA = null;
    if (clearButton) clearButton.disabled = next === null;
    say(next ? `循环 ${formatTime(next.start)}–${formatTime(next.end)}` : '');
    if (next) video.currentTime = next.start;
  };

  /** Wraps the loop and highlights the line being spoken. */
  const sync = () => {
    if (loop && video.currentTime >= loop.end) video.currentTime = loop.start;
    const index = findActiveIndex(lines, video.currentTime);
    if (index === active) return;
    if (active >= 0) lineButtons[active].removeAttribute('aria-current');
    active = index;
    if (index >= 0) {
      lineButtons[index].setAttribute('aria-current', 'true');
      if (script) keepInView(script, lineButtons[index]);
    }
  };

  // `timeupdate` (about 4 times a second) keeps loops and highlighting working even when the
  // browser pauses animation frames (background tabs, some in-app browsers). While frames do
  // run, checking on every frame makes the loop end precise.
  const tick = () => {
    sync();
    frame = requestAnimationFrame(tick);
  };

  const seek = (time: number) => {
    if (loop && (time < loop.start || time >= loop.end)) setLoop(null);
    video.currentTime = time;
    sync();
    play();
  };

  video.addEventListener('play', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  });
  video.addEventListener('pause', () => cancelAnimationFrame(frame));
  video.addEventListener('timeupdate', sync);
  video.addEventListener('seeked', sync);

  for (const button of speedButtons) {
    button.addEventListener('click', () => {
      video.playbackRate = Number(button.dataset.speed);
      for (const other of speedButtons) {
        other.setAttribute('aria-pressed', String(other === button));
      }
    });
  }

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
    ?.addEventListener('click', () => {
      const index = findActiveIndex(lines, video.currentTime);
      if (index < 0) {
        say('先播放到一句台词，或在台本里点一句');
        return;
      }
      setLoop({ ...lines[index] });
      play();
    });

  controls.querySelector('[data-loop="a"]')?.addEventListener('click', () => {
    setLoop(null);
    pointA = video.currentTime;
    say(`A 点 ${formatTime(pointA)}：播放到要停的地方，再设 B 点`);
  });

  controls.querySelector('[data-loop="b"]')?.addEventListener('click', () => {
    if (pointA === null) {
      say('请先设 A 点');
      return;
    }
    const next = makeLoop(pointA, video.currentTime);
    if (!next) {
      say('A、B 两点离得太近了');
      return;
    }
    setLoop(next);
    play();
  });

  clearButton?.addEventListener('click', () => setLoop(null));

  controls.hidden = false;
  sync();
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
