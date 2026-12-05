import { formatTime } from '../../src/common/time.js';

type Target = 'slow' | 'natural' | 'fast';
type RecordTimes = Partial<Record<Target, number>>;
type Progress = Record<string, RecordTimes>;
const KEY = 'xiangsheng.raokouling.progress.v1';
const labels: Record<Target, string> = {
  slow: '慢而清楚',
  natural: '自然',
  fast: '快速',
};

function load(): Progress {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Progress)
      : {};
  } catch {
    return {};
  }
}

function save(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* Storage may be unavailable; the timer still works. */
  }
}

export function mount(root: HTMLElement): void {
  for (const drill of root.querySelectorAll<HTMLElement>('[data-raokouling]')) {
    const slug = drill.dataset.slug;
    const select = drill.querySelector<HTMLSelectElement>('[data-target]');
    const display = drill.querySelector<HTMLElement>('[data-time]');
    const result = drill.querySelector<HTMLElement>('[data-result]');
    const progressLine = drill.querySelector<HTMLElement>('[data-progress]');
    const start = drill.querySelector<HTMLButtonElement>('[data-start]');
    const stop = drill.querySelector<HTMLButtonElement>('[data-stop]');
    const confirm = drill.querySelector<HTMLButtonElement>('[data-confirm]');
    const reset = drill.querySelector<HTMLButtonElement>('[data-reset]');
    if (
      !slug ||
      !select ||
      !display ||
      !result ||
      !progressLine ||
      !start ||
      !stop ||
      !confirm ||
      !reset
    )
      continue;

    let startedAt: number | null = null;
    let ticker = 0;
    let elapsed: number | null = null;
    let finishedTarget: Target | null = null;
    const currentTarget = (): Target => select.value as Target;
    const limit = (): number =>
      Number(select.selectedOptions[0]?.dataset.seconds);
    const drawProgress = () => {
      const times = load()[slug];
      const completed = (['slow', 'natural', 'fast'] as const)
        .filter(
          (target) =>
            Number.isFinite(times?.[target]) && (times?.[target] ?? 0) > 0,
        )
        .map((target) => `${labels[target]} ${times?.[target]?.toFixed(1)} 秒`);
      progressLine.textContent = completed.length
        ? `本机最佳：${completed.join(' · ')}`
        : '本机尚无完成记录';
    };
    const clearRun = () => {
      window.clearInterval(ticker);
      startedAt = null;
      elapsed = null;
      finishedTarget = null;
      start.disabled = false;
      stop.disabled = true;
      confirm.disabled = true;
      display.textContent = '0:00';
    };

    start.addEventListener('click', () => {
      clearRun();
      startedAt = performance.now();
      start.disabled = true;
      stop.disabled = false;
      result.textContent = `正在练习${labels[currentTarget()]}，读完后停表。`;
      ticker = window.setInterval(() => {
        if (startedAt !== null)
          display.textContent = formatTime(
            (performance.now() - startedAt) / 1000,
          );
      }, 200);
    });
    stop.addEventListener('click', () => {
      if (startedAt === null) return;
      const seconds = (performance.now() - startedAt) / 1000;
      window.clearInterval(ticker);
      startedAt = null;
      start.disabled = false;
      stop.disabled = true;
      display.textContent = formatTime(seconds);
      if (seconds < 0.5) {
        result.textContent = '时间太短，请重新开始。';
        return;
      }
      elapsed = seconds;
      finishedTarget = currentTarget();
      confirm.disabled = false;
      result.textContent = `用时 ${seconds.toFixed(1)} 秒；目标 ${limit()} 秒内。吐字清楚后再记录。`;
    });
    confirm.addEventListener('click', () => {
      if (elapsed === null || finishedTarget === null) return;
      const target = finishedTarget;
      const targetSeconds = Number(
        [...select.options].find((option) => option.value === target)?.dataset
          .seconds,
      );
      if (elapsed > targetSeconds) {
        result.textContent = `用时 ${elapsed.toFixed(1)} 秒，尚未达到${labels[target]}的 ${targetSeconds} 秒目标。再练一次吧。`;
      } else {
        const progress = load();
        const times = progress[slug] ?? {};
        times[target] = Math.min(times[target] ?? Infinity, elapsed);
        progress[slug] = times;
        save(progress);
        drawProgress();
        result.textContent = `已完成${labels[target]}目标，用时 ${elapsed.toFixed(1)} 秒。`;
      }
      confirm.disabled = true;
      elapsed = null;
      finishedTarget = null;
    });
    reset.addEventListener('click', () => {
      clearRun();
      result.textContent = '计时已归零。';
    });
    select.addEventListener('change', () => {
      clearRun();
      result.textContent = `当前目标：${labels[currentTarget()]}，${limit()} 秒内。`;
    });
    drawProgress();
  }
}
