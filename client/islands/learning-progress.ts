const KEY = 'xiangsheng:completed-lessons:v1';

export function mount(root: HTMLElement): void {
  let completed: string[] = [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(value))
      completed = value.filter(
        (item): item is string => typeof item === 'string',
      );
  } catch {
    /* A damaged or unavailable local store must not block the lesson. */
  }
  const button = root.querySelector<HTMLButtonElement>('[data-complete]');
  const status = root.querySelector<HTMLElement>('[data-progress-status]');
  const key = root.dataset.lessonKey ?? '';
  const render = () => {
    const done = completed.includes(key);
    if (button) {
      button.hidden = false;
      button.setAttribute('aria-pressed', String(done));
      button.textContent =
        (done ? root.dataset.undoLabel : root.dataset.completeLabel) ?? '';
    }
    if (status)
      status.textContent =
        (done ? root.dataset.doneMessage : root.dataset.pendingMessage) ?? '';
    for (const item of root.querySelectorAll<HTMLElement>(
      '[data-progress-key]',
    )) {
      item.hidden = !completed.includes(item.dataset.progressKey ?? '');
    }
  };
  button?.addEventListener('click', () => {
    const next = completed.includes(key)
      ? completed.filter((item) => item !== key)
      : [...completed, key];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      completed = next;
      render();
    } catch {
      if (status) status.textContent = root.dataset.storageError ?? '';
    }
  });
  render();
}
