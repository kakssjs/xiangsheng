import { runSearch, type SearchDocument } from '../../src/common/search.js';

export function mount(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('form');
  const input = root.querySelector<HTMLInputElement>('[name="q"]');
  const data = root.querySelector('[data-search-index]');
  const output = root.querySelector<HTMLElement>('[data-search-output]');
  const template = root.querySelector<HTMLTemplateElement>('template');
  const status = root.querySelector<HTMLElement>('[data-search-status]');
  if (!form || !input || !data || !output || !template || !status) return;
  const documents = JSON.parse(data.textContent ?? '[]') as SearchDocument[];
  const base = new URL(form.action).pathname.replace(/search\/?$/, '');
  const render = () => {
    output.replaceChildren();
    const results = runSearch(documents, input.value.trim().slice(0, 200));
    status.textContent = input.value.trim()
      ? (root.dataset.countTemplate ?? '').replace(
          '{n}',
          String(results.length),
        )
      : (root.dataset.emptyMessage ?? '');
    for (const result of results) {
      const fragment = template.content.cloneNode(true) as DocumentFragment;
      const link = fragment.querySelector('a')!;
      link.href = base + result.href.replace(/^\//, '');
      link.textContent = result.title;
      fragment.querySelector('p')!.textContent = result.description;
      output.append(fragment);
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set('q', input.value.trim().slice(0, 200));
    history.replaceState(null, '', url);
    render();
  });
  input.value =
    new URL(location.href).searchParams.get('q')?.slice(0, 200) ?? input.value;
  render();
}
