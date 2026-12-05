export interface RaokoulingDrill {
  slug: string;
  title: string;
  level: number;
  text: string;
  focus: string;
  /** Maximum seconds for a clear recitation at each stage. */
  targets: { slow: number; natural: number; fast: number };
}

/** Traditional tongue twisters. Targets are starting guides, not a speech assessment. */
export const RAOKOULING_DRILLS: readonly RaokoulingDrill[] = [
  {
    slug: 'si-shi',
    title: '四是四，十是十',
    level: 1,
    text: '四是四，十是十，十四是十四，四十是四十。谁能说准四十、十四、四十四，谁来试一试。',
    focus: '分清平舌音 s 与翘舌音 sh；先把每个字说清楚。',
    targets: { slow: 28, natural: 20, fast: 14 },
  },
  {
    slug: 'putao',
    title: '吃葡萄',
    level: 2,
    text: '吃葡萄不吐葡萄皮儿，不吃葡萄倒吐葡萄皮儿。',
    focus: '留意“吃”和“不吃”的转折，别抢字。',
    targets: { slow: 17, natural: 12, fast: 8 },
  },
  {
    slug: 'he-heshang',
    title: '和尚与河',
    level: 3,
    text: '河上有个和尚，和尚过河看荷花。河里的荷花好，和尚看了笑哈哈。',
    focus: '分清 hé、hè、huā，换气时保持节奏。',
    targets: { slow: 27, natural: 19, fast: 13 },
  },
];
