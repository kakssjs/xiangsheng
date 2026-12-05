/**
 * JSON for a `<script type="application/json">` block that holds data for a browser island,
 * printed with `| raw`. `<` becomes \u003c so that a string containing "</script>" can't end
 * the element early and inject markup; JSON parsers read it as the same character.
 */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}
