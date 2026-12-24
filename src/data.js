// Game data: wrapping paper designs, rarity tiers, gift catalog, tuning constants.

export const GAME_CONFIG = {
  ROUND_SECONDS: 60,
  SPEED_WINDOW: 18, // seconds within which speed bonus decays to 0
  SPEED_RATE: 8, // points per second saved
  BURST_THRESHOLD: 0.3, // fraction of paper area torn before the paper sheds
  BRUSH_RADIUS: 0.26, // tear radius in world units
  BEST_SCORE_KEY: 'unwrap-the-magic.best',
  COLLECTION_KEY: 'unwrap-the-magic.collection',
};

// Wrapping paper designs (Solflare seamless tiles, 1400x2000)
export const WRAP_DESIGNS = [
  {
    id: 'evergreen',
    name: '常青挂饰',
    file: 'assets/wrap/evergreen.jpg',
    ribbon: 'red',
    edge: '#f1e8d4',
    tileAspect: 1400 / 2000,
  },
  {
    id: 'midnight',
    name: '午夜蓝调',
    file: 'assets/wrap/midnight.jpg',
    ribbon: 'gold',
    edge: '#fff3da',
    tileAspect: 1400 / 2000,
  },
  {
    id: 'snowday',
    name: '雪日彩球',
    file: 'assets/wrap/snowday.jpg',
    ribbon: 'red',
    edge: '#ffffff',
    tileAspect: 1400 / 2000,
  },
  {
    id: 'fairylights',
    name: '星光灯串',
    file: 'assets/wrap/fairylights.jpg',
    ribbon: 'gold',
    edge: '#fff1d6',
    tileAspect: 1400 / 2000,
  },
];

export const RIBBON_STYLES = {
  red: {
    color: '#b4122c',
    sheenColor: '#ff8a8a',
    roughness: 0.44,
    metalness: 0.06,
  },
  gold: {
    color: '#d9a54c',
    sheenColor: '#fff0c4',
    roughness: 0.36,
    metalness: 0.34,
  },
};

// Rarity tiers. `total` was the tier's original share of the weighted draw (%) — sums to 100.
// Rounds now use a shuffled bag (createGiftBag): all 28 gifts appear exactly once per round,
// so every gift — including hidden ones — is guaranteed within a full round. `total` is only
// left for the legacy rollGift helper below.
export const TIERS = [
  { key: 'N', level: 1, tag: 'N', label: '普通', total: 25, points: 50, color: '#c3d0cc' },
  { key: 'R', level: 2, tag: 'R', label: '稀有', total: 20, points: 120, color: '#6db5ff' },
  { key: 'SR', level: 3, tag: 'SR', label: '史诗', total: 20, points: 260, color: '#c08bff' },
  { key: 'SSR', level: 4, tag: 'SSR', label: '传说', total: 20, points: 560, color: '#ffce63' },
  { key: 'HIDDEN', level: 5, tag: '隐藏', label: '彩蛋', total: 15, points: 1000, color: '#ff86d9' },
];

export const TIER_BY_KEY = Object.fromEntries(TIERS.map((t) => [t.key, t]));
export const RARITY_LABELS = Object.fromEntries(TIERS.map((t) => [t.level, t.label]));

// [id, 中文名, English name, accent glow, 描述, extra]
const GIFT_ROWS = {
  N: [
    ['cola', '冰镇无糖可乐', 'Ice-Cold Zero Cola', '#ff5a4a', '快乐水到位，保底不亏。'],
    ['sweetpotato', '街头热烤红薯', 'Street-Roasted Sweet Potato', '#ffb347', '冬天 10 块钱能买到的最高幸福感。'],
    ['stocking', '落单的圣诞袜', 'The Lonely Stocking', '#ff6b6b', '另一只大概率还在洗衣机里。'],
    ['coal', '圣诞老人的差评煤块', "Santa's Disappointed Coal", '#ff5a2a', '今年摸鱼记录已同步，先发块煤暖暖手。'],
    ['tape', '半卷透明胶带', 'Half Roll of Clear Tape', '#cfe8ff', '包完别人礼物剩下的，顺手送你。'],
    ['air', '2026 年度纯净空气', '2026 Vintage Pure Air', '#cfe6ff', '最轻、最环保的圣诞礼物。', { aura: 0.44 }],
    ['noodles', '深夜桶装泡面', 'Midnight Bucket Noodles', '#ff8a4a', '凌晨两点最忠诚的战友。'],
    ['cable', '打死结的数据线', 'Knotted Charging Cable', '#dfe9f5', '解开它之前，手机电量只剩 3%。'],
    ['apple', '套网套的平安果', 'Peace Apple in Foam Net', '#ff5a5a', '今晚最稳妥的传统项目。'],
    ['clog', '单只荧光绿洞洞鞋', 'Single Neon Clog', '#7dff3a', '丑是丑了点，但确实舒服。', { aura: 0.58 }],
    ['tissue', '快见底的抽纸盒', 'Almost-Empty Tissue Box', '#cfe0ff', '感冒和破防的时候都用得上。', { aura: 0.62 }],
    ['pencil', '只剩 2 厘米的铅笔', 'The Last 2 cm Pencil', '#ffd24a', '还能再写两行，别浪费。', { aura: 0.48 }],
  ],
  R: [
    ['headphones', '头戴式金属降噪耳机', 'Metallic ANC Headphones', '#9fd8ff', '一键屏蔽世界，专注干活。', { aura: 0.62 }],
    ['keyboard', 'RGB 客制化机械键盘', 'RGB Custom Keyboard', '#b487ff', '敲字手感拉满，效率 +20%。', { aura: 0.74 }],
    ['handheld', '红蓝掌机', 'Red & Blue Handheld', '#6f9dff', '就玩一局，真就一局。', { aura: 0.66 }],
    ['latte', '圣诞限定热拿铁', 'Festive Hot Latte', '#ffb37a', '冬夜标准氛围配件。'],
    ['plush', '圣诞限量盲盒公仔', 'Christmas Blind-Box Figure', '#ff8fa3', '外面溢价买不到，这里直接出。'],
  ],
  SR: [
    ['phone', '钛金属旗舰手机', 'Titanium Flagship Phone', '#8fd0ff', '刚好年底换新机。', { aura: 0.52 }],
    ['macbook', '深空黑 MacBook Pro', 'Space Black MacBook Pro', '#a8b8ff', '生产力直接拉满。', { aura: 0.68 }],
    ['leica', '徕卡复古旁轴相机', 'Leica Vintage Rangefinder', '#ffe2b0', '德味直出，朋友圈点赞收割机。', { aura: 0.6, fx: 'flash' }],
    ['ps5', 'PS5 游戏主机', 'PS5 Console', '#6fd6ff', '今晚别叫我出门。', { aura: 0.64 }],
    ['gpu', 'RTX 5090 旗舰显卡', 'RTX 5090 Flagship GPU', '#7dff9a', '本地跑模型和 4K 光追随便造。', { aura: 0.72 }],
  ],
  SSR: [
    ['rolex', '劳力士绿水鬼', 'Rolex "Hulk" Submariner', '#ffd76a', '一劳永逸，手腕瞬间沉了二两。', { aura: 0.54 }],
    ['cybertruck', '特斯拉 Cybertruck', 'Tesla Cybertruck', '#d9e6f2', '赛博皮卡开进圣诞夜。', { aura: 0.78 }],
    ['goldbar', '1 公斤 999.9 足金金条', '1 kg 999.9 Fine Gold Bar', '#ffd76a', '什么都可能跌，但这块很稳。', { aura: 0.56 }],
  ],
  HIDDEN: [
    ['starship', 'SpaceX 星舰飞船', 'SpaceX Starship', '#6fb8ff', '2026 年度最贵金属，不锈钢飞船本体，可完整复用。', { aura: 0.72 }],
    ['wallet', '装满 10 枚 BTC 的硬件冷钱包', '10 BTC Hardware Wallet', '#7dffb2', '提前退休通知书，请妥善保管助记词。', { aura: 0.56 }],
    ['goldenpoop', '24K 黄金热翔', '24K Golden Poop', '#ffd700', '恭喜触发终极隐藏款！把一年的好运全攒在这儿，就为了拆出这一坨热乎的。', { aura: 0.54, fx: 'troll' }],
  ],
};

export const GIFTS = Object.entries(GIFT_ROWS).flatMap(([tierKey, rows]) => {
  const tier = TIER_BY_KEY[tierKey];
  return rows.map(([id, name, en, glow, desc, extra = {}]) => ({
    id,
    name,
    en,
    glow,
    desc,
    tier: tierKey,
    rarity: tier.level,
    points: tier.points,
    ...extra,
  }));
});

export const GIFT_BY_ID = Object.fromEntries(GIFTS.map((g) => [g.id, g]));

/**
 * Roll a gift: first pick the rarity tier by its total share, then a uniform gift inside it.
 * Avoids an immediate repeat of the same gift when its tier has alternatives.
 */
export function rollGift(rng = Math.random, lastId = null) {
  const r = rng() * 100;
  let acc = 0;
  let tier = TIERS[TIERS.length - 1];
  for (const t of TIERS) {
    acc += t.total;
    if (r < acc) {
      tier = t;
      break;
    }
  }
  const pool = GIFTS.filter((g) => g.tier === tier.key);
  let idx = Math.floor(rng() * pool.length);
  if (pool.length > 1 && pool[idx].id === lastId) idx = (idx + 1) % pool.length;
  return pool[idx];
}

/**
 * A fresh "gift bag" containing every gift exactly once (shuffled).
 * Drawing from the bag without replacement guarantees a round never repeats a gift
 * until all 28 have been opened. The first draw of a new round avoids repeating the
 * very last gift of the previous round.
 */
export function createGiftBag(rng = Math.random, avoidFirstId = null) {
  const bag = shuffle(GIFTS, rng);
  if (bag.length > 1 && bag[0].id === avoidFirstId) {
    const j = 1 + Math.floor(rng() * (bag.length - 1));
    [bag[0], bag[j]] = [bag[j], bag[0]];
  }
  return bag;
}

// Static table decorations use a few of the original ornament materials.
export const DECOR_ORNAMENT_TEX = ['o001', 'o013', 'o002'];

export function shuffle(items, rng = Math.random) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
