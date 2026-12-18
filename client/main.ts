import './styles/app.css';

interface Island {
  mount(root: HTMLElement): void;
}

/** Islands by name. Each one loads only on pages that contain `<div data-island="name">`. */
const islands: Record<string, () => Promise<Island>> = {
  'site-search': () => import('./islands/site-search.js'),
  'crosstalk-theater': () => import('./islands/crosstalk-theater.js'),
  'learning-progress': () => import('./islands/learning-progress.js'),
  'glossary-filter': () => import('./islands/glossary-filter.js'),
  'guankou-trainer': () => import('./islands/guankou-trainer.js'),
  'practice-quiz': () => import('./islands/practice-quiz.js'),
  'raokouling-trainer': () => import('./islands/raokouling-trainer.js'),
  'lesson-player': () => import('./islands/lesson-player.js'),
};

for (const root of document.querySelectorAll<HTMLElement>('[data-island]')) {
  const name = root.dataset.island ?? '';
  const load = islands[name];
  if (!load) {
    console.error(`Unknown island "${name}"`);
    continue;
  }
  load()
    .then((island) => island.mount(root))
    .catch((error: unknown) => {
      console.error(`Island "${name}" failed to start`, error);
    });
}
