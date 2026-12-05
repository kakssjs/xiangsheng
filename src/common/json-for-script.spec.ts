import { jsonForScript } from './json-for-script.js';

describe('jsonForScript', () => {
  it('round-trips through JSON.parse', () => {
    const value = { loop: '循环 {a}–{b}', nested: [1, 'x "y"', '<tag>'] };
    expect(JSON.parse(jsonForScript(value))).toEqual(value);
  });

  it("can't end a script element early", () => {
    const json = jsonForScript({
      text: '</script><img src=x onerror=alert(1)>',
    });
    expect(json).not.toContain('</script');
    expect(JSON.parse(json).text).toBe('</script><img src=x onerror=alert(1)>');
  });
});
