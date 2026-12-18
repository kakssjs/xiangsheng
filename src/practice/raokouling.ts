export interface RaokoulingDrill {
  slug: string;
  title: string;
  level: number;
  text: string;
  focus: string;
  /** Maximum seconds for a clear recitation at each stage. */
  targets: { slow: number; natural: number; fast: number };
}

/** Levels 1–3 are traditional, 4–6 are original. Targets are practice guides. */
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
    focus:
      '“河、荷、和”在这段里都读 hé。连读“荷花好”（hé huā hǎo）时，别吞掉中间的“花”。',
    targets: { slow: 27, natural: 19, fast: 13 },
  },
  {
    slug: 'haihe-huanfan',
    title: '海河换帆',
    level: 4,
    text: '快看海河两条船，花船挂白帆，帆船挂花帆。花船帆船换换帆，花帆上花船，白帆上帆船。',
    focus:
      '先慢读“花帆、换帆”。发“帆”的 f 时上齿轻触下唇，换到“花、换”的 h 时松开。',
    targets: { slow: 30, natural: 21, fast: 14 },
  },
  {
    slug: 'gulou-nieniu',
    title: '鼓楼捏泥牛',
    level: 5,
    text: '鼓楼底下刘妞妞，拿了六两泥，捏了六头牛。妞妞扭头瞅泥牛，泥牛扭头瞅妞妞。妞妞咧嘴乐，六头泥牛也咧嘴乐。',
    focus:
      '交替读“刘”（liú）和“牛”（niú），分清 l 和 n。再连读“妞妞扭头”，留意“妞”（niū）和“扭”（niǔ）的声调。',
    targets: { slow: 38, natural: 26, fast: 18 },
  },
  {
    slug: 'jianbing-tan',
    title: '谁接错了煎饼',
    level: 6,
    text: '天津卫，煎饼摊。小齐加蛋不加酱，小姜加酱不加蛋。小齐接了小姜加酱的煎饼，小姜接了小齐加蛋的煎饼。谁接错了？嘿，俩人都接错了！',
    focus:
      '“齐”的 q 送气，“姜”的 j 不送气。先练“姜加酱”（jiāng jiā jiàng），再读整段，问完停一拍再答。',
    targets: { slow: 43, natural: 30, fast: 20 },
  },
];
