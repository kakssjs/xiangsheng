import {
  charsPerMinute,
  hiddenPhraseIndexes,
  type Stage,
} from '../../src/common/guankou.js';
import type { GuankouMessages } from '../../src/common/guankou-text.js';
import { fill } from '../../src/common/player-text.js';
import { formatTime } from '../../src/common/time.js';

/**
 * Enhances the server-rendered 贯口 trainer in views/pages/guankou.liquid: hides phrases by
 * stage, shows first-character hints, runs the speed timer and keeps progress in the
 * browser (outline §11). Without JavaScript the page still shows the full text.
 *
 * The island reads its messages and data back from the markup, so it holds no content and
 * no user-visible text.
 */

/** What is remembered of one practised piece. */
interface PieceProgress {
  stage: Stage;
  /** Best characters per minute so far. */
  best: number;
}
type Progress = Record<string, PieceProgress>;

const PROGRESS_KEY = 'xiangsheng.guankou.progress';
/** A run shorter than this is a mis-click, not a recitation. */
const MIN_RUN_SECONDS = 0.5;

export function mount(root: HTMLElement): void {
  const find = <T extends Element>(selector: string) =>
    root.querySelector<T>(selector);
  const status = find<HTMLElement>('[data-trainer-status]');
  const result = find<HTMLElement>('[data-result]');
  const messagesBlock = find<HTMLScriptElement>('[data-trainer-messages]');
  if (!status || !result || !messagesBlock?.textContent) return;
  const messages = JSON.parse(messagesBlock.textContent) as GuankouMessages;

  const phrases = [...root.querySelectorAll<HTMLElement>('[data-phrase]')];
  const hints = [...root.querySelectorAll<HTMLElement>('[data-hint]')];
  const stageButtons = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-stage]'),
  ];
  const revealButton = find<HTMLButtonElement>('[data-reveal]');
  const timerDisplay = find<HTMLElement>('[data-timer-display]');
  const startButton = find<HTMLButtonElement>('[data-timer="start"]');
  const stopButton = find<HTMLButtonElement>('[data-timer="stop"]');
  const resetButton = find<HTMLButtonElement>('[data-timer="reset"]');
  const bestLine = find<HTMLElement>('[data-best]');

  const slug = root.dataset.slug ?? '';
  const chars = Number(root.dataset.chars);
  const demoCpm = Number(root.dataset.demoCpm);
  // The punctuation stays visible with a hidden phrase? No: a hidden phrase hides its
  // punctuation too, so read the text from the phrase element as written.
  const texts = phrases.map((phrase) => (phrase.textContent ?? '').trim());

  let stage: Stage = 'read';
  let hidden = new Set<number>();
  let withHints = false;
  /** "显示全文" is on: the learner wants to check what is hidden. */
  let revealed = false;
  const saved = loadProgress()[slug];
  let best = saved?.best ?? 0;

  const save = () => {
    saveProgress(slug, { stage, best });
  };

  const showBest = () => {
    if (bestLine) {
      bestLine.textContent = best > 0 ? fill(messages.best, { cpm: best }) : '';
    }
  };

  /** Hides or shows every phrase for the current stage. */
  const apply = () => {
    for (const [index, phrase] of phrases.entries()) {
      const isHidden =
        !revealed && (hidden.has(index) || withHints || stage === 'recall');
      phrase.dataset.state = isHidden ? 'hidden' : 'shown';
      const hint = hints[index];
      if (hint) {
        hint.textContent = phrase.dataset.first ?? '';
        hint.hidden = !(withHints && isHidden);
      }
    }
    for (const button of stageButtons) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.stage === stage),
      );
    }
    revealButton?.setAttribute('aria-pressed', String(revealed));
  };

  const setStage = (next: Stage) => {
    stage = next;
    withHints = next === 'first-char';
    revealed = false;
    hidden = hiddenPhraseIndexes(texts, next);
    const note = {
      read: '',
      hide30: fill(messages.hidden, { count: hidden.size }),
      hide60: fill(messages.hidden, { count: hidden.size }),
      'first-char': messages.firstCharOn,
      recall: messages.recallOn,
      speed: messages.speedOn,
    } satisfies Record<Stage, string>;
    status.textContent = note[next];
    apply();
    save();
  };

  // The timer.
  let startedAt: number | null = null;
  let elapsed = 0;
  let ticker = 0;

  const draw = () => {
    if (timerDisplay) timerDisplay.textContent = formatTime(elapsed);
  };
  const setRunning = (running: boolean) => {
    if (startButton) startButton.disabled = running;
    if (stopButton) stopButton.disabled = !running;
  };
  const stop = () => {
    if (startedAt === null) return;
    elapsed = (performance.now() - startedAt) / 1000;
    startedAt = null;
    window.clearInterval(ticker);
    draw();
    setRunning(false);
    const cpm = Math.round(charsPerMinute(chars, elapsed));
    if (elapsed < MIN_RUN_SECONDS) {
      result.textContent = messages.tooShort;
      return;
    }
    result.textContent = `${fill(messages.timerStopped, {
      time: formatTime(elapsed),
      cpm,
    })} · ${fill(messages.versusDemo, { cpm: demoCpm })}`;
    if (cpm > best) {
      best = cpm;
      showBest();
      save();
    }
  };

  for (const button of stageButtons) {
    button.addEventListener('click', () =>
      setStage(button.dataset.stage as Stage),
    );
  }
  revealButton?.addEventListener('click', () => {
    revealed = !revealed;
    apply();
  });
  startButton?.addEventListener('click', () => {
    startedAt = performance.now();
    elapsed = 0;
    setRunning(true);
    result.textContent = messages.timerStarted;
    draw();
    ticker = window.setInterval(() => {
      if (startedAt !== null) {
        elapsed = (performance.now() - startedAt) / 1000;
        draw();
      }
    }, 200);
  });
  stopButton?.addEventListener('click', stop);
  resetButton?.addEventListener('click', () => {
    window.clearInterval(ticker);
    startedAt = null;
    elapsed = 0;
    setRunning(false);
    draw();
    result.textContent = messages.timerReset;
  });

  showBest();
  setStage(saved?.stage ?? 'read');
}

/** Progress lives in the browser only (there are no accounts in Phase 1). */
function loadProgress(): Progress {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}') as Progress;
  } catch {
    return {};
  }
}

function saveProgress(slug: string, piece: PieceProgress): void {
  if (!slug) return;
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ ...loadProgress(), [slug]: piece }),
    );
  } catch {
    // Private mode or a full quota: practising still works, it just isn't remembered.
  }
}
