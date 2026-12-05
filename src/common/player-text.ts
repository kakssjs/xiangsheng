/**
 * Status messages the demo player shows while it is used. The lesson page embeds them as
 * JSON next to the player and the island reads them back, so the island holds no
 * user-visible text (WORKFLOW.md §5). zh-CN only until the English UI (Phase 2).
 *
 * `{name}` placeholders are filled by `fill`.
 */
export interface PlayerMessages {
  loop: string; // {a}, {b}: formatted times
  pointA: string; // {a}: formatted time
  needPointA: string;
  pointsTooClose: string;
  noLine: string;
  speed: string; // {rate}: playback rate
  shadowOn: string;
  shadowOff: string;
}

export const PLAYER_MESSAGES: PlayerMessages = {
  loop: '循环 {a}–{b}',
  pointA: 'A 点 {a}：播放到要停的地方，再设 B 点',
  needPointA: '请先设 A 点',
  pointsTooClose: 'A、B 两点离得太近了',
  noLine: '先播放到一句台词，或在台本里点一句',
  speed: '速度 {rate}×',
  shadowOn: '跟读：每句后暂停，跟着说一遍',
  shadowOff: '跟读已关闭',
};

/** Fills `{name}` placeholders; a name that isn't in `values` is left as it is. */
export function fill(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replaceAll(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
