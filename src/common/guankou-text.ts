/**
 * Status messages the 贯口 trainer shows while it is used. The page embeds them as JSON and
 * the island reads them back, so the island holds no user-visible text (WORKFLOW.md §5).
 * zh-CN only until the English UI (Phase 2). `{name}` placeholders are filled by `fill`.
 */
export interface GuankouMessages {
  hidden: string; // {count}: phrases hidden
  firstCharOn: string;
  recallOn: string;
  speedOn: string;
  timerStarted: string;
  timerStopped: string; // {time}, {cpm}: formatted time and characters per minute
  versusDemo: string; // {cpm}: the demo's characters per minute
  tooShort: string;
  timerReset: string;
  best: string; // {cpm}: best characters per minute so far
}

export const GUANKOU_MESSAGES: GuankouMessages = {
  hidden: '已遮住 {count} 个短语，试着把缺的说出来',
  firstCharOn: '只显示每个短语的第一个字',
  recallOn: '全部遮住，自己背一遍；背完点“显示全文”核对',
  speedOn: '限时速度：点“开始计时”，背完点“停下”',
  timerStarted: '计时中，背完点“停下”',
  timerStopped: '用时 {time}，每分钟 {cpm} 字',
  versusDemo: '示范是每分钟 {cpm} 字',
  tooShort: '这次太短了，不算成绩',
  timerReset: '计时已归零',
  best: '最好成绩：每分钟 {cpm} 字',
};
