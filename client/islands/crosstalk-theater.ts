export function mount(root: HTMLElement): void {
  const programs = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-program]'),
  ];
  const player = root.querySelector<HTMLIFrameElement>('[data-theater-player]');
  const title = root.querySelector<HTMLElement>('[data-now-title]');
  const note = root.querySelector<HTMLElement>('[data-now-note]');
  const source = root.querySelector<HTMLAnchorElement>('[data-now-source]');
  const favorite = root.querySelector<HTMLButtonElement>('[data-favorite]');
  const search = root.querySelector<HTMLInputElement>('[data-program-search]');
  const onlySaved = root.querySelector<HTMLInputElement>(
    '[data-favorites-only]',
  );
  const status = root.querySelector<HTMLElement>('[data-theater-status]');
  if (
    !programs.length ||
    !player ||
    !title ||
    !source ||
    !favorite ||
    !search ||
    !onlySaved
  )
    return;
  const key = 'xiangsheng:favorite-programs:v1';
  let saved: string[] = [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(value))
      saved = value.filter((item): item is string => typeof item === 'string');
  } catch {
    /* Playback remains available when browser storage is blocked. */
  }
  let current = 0;
  const render = () => {
    let count = 0;
    for (const [index, program] of programs.entries()) {
      const isSaved = saved.includes(program.dataset.url ?? '');
      program.setAttribute('aria-pressed', String(index === current));
      const badge = program.querySelector<HTMLElement>('[data-saved]');
      if (badge) badge.hidden = !isSaved;
      const item = program.closest<HTMLElement>('[data-program-item]');
      const matches =
        (program.querySelector('[data-program-title]')?.textContent ?? '')
          .toLowerCase()
          .includes(search.value.trim().toLowerCase()) &&
        (!onlySaved.checked || isSaved);
      if (item) item.hidden = !matches;
      if (matches) count++;
    }
    const isSaved = saved.includes(programs[current].dataset.url ?? '');
    favorite.setAttribute('aria-pressed', String(isSaved));
    favorite.textContent =
      (isSaved ? root.dataset.savedLabel : root.dataset.saveLabel) ?? '';
    const counter = root.querySelector<HTMLElement>('[data-program-count]');
    if (counter)
      counter.textContent = (root.dataset.countTemplate ?? '').replace(
        '{n}',
        String(count),
      );
    const empty = root.querySelector<HTMLElement>('[data-program-empty]');
    if (empty) empty.hidden = count > 0;
  };
  const select = (index: number) => {
    if (index === current) return;
    current = (index + programs.length) % programs.length;
    const program = programs[current];
    title.textContent =
      program.querySelector('[data-program-title]')?.textContent ?? '';
    player.src = program.dataset.src ?? '';
    player.title = title.textContent;
    source.href = program.dataset.url ?? '';
    if (note) note.textContent = program.dataset.note ?? '';
    if (status)
      status.textContent = (root.dataset.selectedTemplate ?? '').replace(
        '{title}',
        title.textContent,
      );
    render();
  };
  programs.forEach((program, index) =>
    program.addEventListener('click', () => select(index)),
  );
  root
    .querySelector('[data-previous]')
    ?.addEventListener('click', () => select(current - 1));
  root
    .querySelector('[data-next]')
    ?.addEventListener('click', () => select(current + 1));
  search.addEventListener('input', render);
  onlySaved.addEventListener('change', render);
  favorite.addEventListener('click', () => {
    const url = programs[current].dataset.url ?? '';
    const next = saved.includes(url)
      ? saved.filter((item) => item !== url)
      : [...saved, url];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      saved = next;
      render();
    } catch {
      if (status) status.textContent = root.dataset.storageError ?? '';
    }
  });
  for (const button of root.querySelectorAll<HTMLButtonElement>(
    '[data-mode]',
  )) {
    button.addEventListener('click', () => {
      const listen = button.dataset.mode === 'listen';
      root.toggleAttribute('data-listening', listen);
      for (const mode of root.querySelectorAll('[data-mode]'))
        mode.setAttribute('aria-pressed', String(mode === button));
      if (note) note.hidden = listen;
      const list = root.querySelector<HTMLElement>('[data-program-list]');
      if (list) list.hidden = listen;
      const hint = root.querySelector<HTMLElement>('[data-listen-note]');
      if (hint) hint.hidden = !listen;
    });
  }
  const controls = root.querySelector<HTMLElement>('[data-enhanced-controls]');
  if (controls) controls.hidden = false;
  render();
}
