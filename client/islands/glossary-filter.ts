import { matchesGlossaryFilter } from '../../src/common/glossary.js';

/**
 * Enhances views/pages/glossary.liquid with instant search and initial-letter filtering.
 * Without JavaScript all terms remain server-rendered and readable; the island holds no
 * user-visible text and reads its count template from the markup.
 */
export function mount(root: HTMLElement): void {
  const searchInput = root.querySelector<HTMLInputElement>(
    '[data-glossary-search]',
  );
  const letterButtons = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-glossary-letter]'),
  ];
  const items = [...root.querySelectorAll<HTMLElement>('[data-glossary-item]')];
  const countEl = root.querySelector<HTMLElement>('[data-glossary-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-glossary-empty]');
  if (!searchInput || items.length === 0) return;

  const countTemplate = countEl?.dataset.countTemplate ?? '{n}';
  let activeLetter = '';

  const applyFilter = () => {
    const query = searchInput.value;
    let visible = 0;

    for (const item of items) {
      const matched = matchesGlossaryFilter(
        {
          initial: item.dataset.initial ?? '',
          searchText: item.dataset.search ?? '',
        },
        query,
        activeLetter,
      );
      item.hidden = !matched;
      if (matched) visible++;
    }

    if (emptyEl) emptyEl.hidden = visible > 0;
    if (countEl) {
      countEl.textContent = countTemplate.replace('{n}', String(visible));
    }
  };

  searchInput.addEventListener('input', applyFilter);

  for (const button of letterButtons) {
    button.addEventListener('click', () => {
      activeLetter = button.dataset.glossaryLetter ?? '';
      for (const candidate of letterButtons) {
        candidate.setAttribute(
          'aria-pressed',
          candidate === button ? 'true' : 'false',
        );
      }
      applyFilter();
    });
  }
}
