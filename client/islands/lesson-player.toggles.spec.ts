// @vitest-environment jsdom
import { mountScriptToggles } from './lesson-player.js';

/**
 * The toggles over the script: each turns one `data-show-*` attribute on the list and
 * remembers its state on the device. The storage is mocked, so no test leaves a choice
 * behind in this browser's localStorage.
 */
const stored: Record<string, string> = {};

beforeEach(() => {
  for (const key of Object.keys(stored)) delete stored[key];
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored[key] ?? null,
    setItem: (key: string, value: string) => {
      stored[key] = value;
    },
    removeItem: (key: string) => {
      delete stored[key];
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function page() {
  document.body.innerHTML = `
    <div data-script-toggles hidden>
      <button type="button" data-script-toggle="pinyin" aria-pressed="false">拼音</button>
      <button type="button" data-script-toggle="notes" aria-pressed="false">注释</button>
    </div>
    <ol data-script><li>…</li></ol>
  `;
  return {
    toggles: document.querySelector<HTMLElement>('[data-script-toggles]')!,
    list: document.querySelector<HTMLElement>('[data-script]')!,
    pinyin: document.querySelector<HTMLButtonElement>('[data-script-toggle="pinyin"]')!,
    notes: document.querySelector<HTMLButtonElement>('[data-script-toggle="notes"]')!,
  };
}

describe('mountScriptToggles', () => {
  it('reveals the toggles and leaves both attributes off at first', () => {
    const { toggles, pinyin, notes } = page();
    mountScriptToggles(toggles, document.querySelector('[data-script]'));
    expect(toggles.hidden).toBe(false);
    expect(pinyin.getAttribute('aria-pressed')).toBe('false');
    expect(notes.getAttribute('aria-pressed')).toBe('false');
  });

  it('turns the attribute on and off with the button', () => {
    const { toggles, list, pinyin } = page();
    mountScriptToggles(toggles, list);
    pinyin.click();
    expect(list.hasAttribute('data-show-pinyin')).toBe(true);
    expect(pinyin.getAttribute('aria-pressed')).toBe('true');
    pinyin.click();
    expect(list.hasAttribute('data-show-pinyin')).toBe(false);
    expect(pinyin.getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps the toggles independent', () => {
    const { toggles, list, pinyin, notes } = page();
    mountScriptToggles(toggles, list);
    notes.click();
    expect(list.hasAttribute('data-show-pinyin')).toBe(false);
    expect(list.hasAttribute('data-show-notes')).toBe(true);
    pinyin.click();
    expect(list.hasAttribute('data-show-pinyin')).toBe(true);
    expect(list.hasAttribute('data-show-notes')).toBe(true);
  });

  it('restores the remembered choices on the next mount', () => {
    const first = page();
    mountScriptToggles(first.toggles, first.list);
    first.notes.click();

    const second = page();
    mountScriptToggles(second.toggles, second.list);
    expect(second.list.hasAttribute('data-show-notes')).toBe(true);
    expect(second.notes.getAttribute('aria-pressed')).toBe('true');
    expect(second.list.hasAttribute('data-show-pinyin')).toBe(false);
  });

  it('does nothing without a list, and breaks nothing without storage', () => {
    const { toggles } = page();
    expect(() => mountScriptToggles(toggles, null)).not.toThrow();

    const again = page();
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() =>
      mountScriptToggles(again.toggles, document.querySelector('[data-script]')),
    ).not.toThrow();
    again.pinyin.click();
    expect(again.list.hasAttribute('data-show-pinyin')).toBe(true);
  });
});
