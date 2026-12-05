import type {
  BeatKind,
  RightsScript,
  RightsVideo,
  Skill,
} from '../content/content.schemas.js';

/**
 * Display labels for content values. zh-CN only for now; they move into locale files
 * with the English UI (Phase 2).
 */
const LABELS = {
  skill: {
    shuo: '说',
    xue: '学',
    dou: '逗',
    chang: '唱',
    pengdou: '捧逗',
    repertoire: '段子',
    stage: '舞台',
  } satisfies Record<Skill, string>,
  script: {
    traditional: '传统段子',
    original: '原创',
    licensed: '已授权',
  } satisfies Record<RightsScript, string>,
  video: {
    original: '自制示范',
    licensed: '已授权',
    placeholder: '占位视频',
    linked: '原站观摩（不转载）',
  } satisfies Record<RightsVideo, string>,
  beat: {
    breath: '气口',
    baofu: '包袱',
    rhythm: '尺寸',
    gesture: '身段',
    dialect: '方言',
    note: '备注',
  } satisfies Record<BeatKind, string>,
};

export type LabelGroup = keyof typeof LABELS;

export function label(group: LabelGroup, value: string): string {
  const labels: Record<string, string> = LABELS[group];
  return labels[value] ?? value;
}
