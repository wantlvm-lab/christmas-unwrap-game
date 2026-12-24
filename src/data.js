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
// Rounds now use a shuffled bag (createGiftBag): all 57 gifts appear exactly once per round,
// so every gift — including hidden ones — is guaranteed within a full round. `total` is only
// left for the legacy rollGift helper below.
export const TIERS = [
  { key: 'N', level: 1, tag: 'N', label: '普通', enTag: 'N', enLabel: 'Common', total: 25, points: 50, color: '#c3d0cc' },
  { key: 'R', level: 2, tag: 'R', label: '稀有', enTag: 'R', enLabel: 'Rare', total: 20, points: 120, color: '#6db5ff' },
  { key: 'SR', level: 3, tag: 'SR', label: '史诗', enTag: 'SR', enLabel: 'Epic', total: 20, points: 260, color: '#c08bff' },
  { key: 'SSR', level: 4, tag: 'SSR', label: '传说', enTag: 'SSR', enLabel: 'Legendary', total: 20, points: 560, color: '#ffce63' },
  { key: 'HIDDEN', level: 5, tag: '隐藏', label: '彩蛋', enTag: 'HIDDEN', enLabel: 'Easter Egg', total: 15, points: 1000, color: '#ff86d9' },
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
    ['gingerbread', '姜饼人', 'Gingerbread Man', '#ffb066', '烤得有点焦，但巧克力豆是甜的。'],
    ['cracker', '圣诞拉炮', 'Christmas Cracker', '#ff5a5a', '两个人一拉，里面是一顶纸王冠和一声尴尬的沉默。', { aura: 0.64 }],
    ['tangle', '缠成一团的彩灯', 'Tangled Fairy Lights', '#ffb84a', '去年收起来的时候明明不是这样的。', { aura: 0.62 }],
    ['mug', '世界最好老板马克杯', "World's Best Boss Mug", '#ffe0b0', '印着老板最爱的鸡汤，连喝水都带着班味。'],
    ['battery', '一节没电的 5 号电池', 'Dead AA Battery', '#ff8a4a', '遥控器里最后那节，永远差它一格。', { aura: 0.46 }],
    ['ticket', '谢谢惠顾刮刮乐', 'Thanks-for-Playing Scratch Card', '#ffd166', '刮开之前，你离暴富只差这一张。', { aura: 0.56 }],
    ['mitten', '落单的毛线手套', 'The Lonely Mitten', '#ff6b6b', '另一只可能正在某个雪人手上。', { aura: 0.5 }],
    ['carton', '空快递纸箱', 'Empty Shipping Box', '#d9b38c', '摇起来哐当响——因为真的什么都没有。', { aura: 0.62 }],
    ['chopsticks', '食堂的一次性筷子', 'Disposable Chopsticks', '#ffd9a0', '掰开的时候，永远有一根是劈的。', { aura: 0.56 }],
    ['snowman', '快化掉的雪人', 'Melting Snowman', '#bfe6ff', '冬至还没到，它已经开始流汗了。', { aura: 0.56 }],
    ['toothpaste', '挤到变形的牙膏', 'Squeezed-Out Toothpaste', '#9fe8ff', '从中间挤的人，和从尾巴挤的人，注定走不到一起。', { aura: 0.6 }],
    ['chips', '大半袋空气的薯片', 'Mostly Air, Some Chips', '#ffd24a', '净含量：薯片 30 克，氮气 100 克。', { aura: 0.62 }],
    ['remote', '没电的遥控器', 'The Dead Remote', '#8fa8ff', '所有按键都试过了，电视依然无动于衷。', { aura: 0.5 }],
    ['topper', '歪掉的树顶星', 'The Crooked Tree Star', '#ffd76a', '挂歪了，但没人敢爬上去扶正。', { aura: 0.5 }],
    ['thermos', '泡着枸杞的保温杯', 'Goji Berry Thermos', '#ffb46b', '中年人的第一步，从这杯开始。', { aura: 0.5 }],
  ],
  R: [
    ['headphones', '头戴式金属降噪耳机', 'Metallic ANC Headphones', '#9fd8ff', '一键屏蔽世界，专注干活。', { aura: 0.62 }],
    ['keyboard', 'RGB 客制化机械键盘', 'RGB Custom Keyboard', '#b487ff', '敲字手感拉满，效率 +20%。', { aura: 0.74 }],
    ['handheld', '红蓝掌机', 'Red & Blue Handheld', '#6f9dff', '就玩一局，真就一局。', { aura: 0.66 }],
    ['latte', '圣诞限定热拿铁', 'Festive Hot Latte', '#ffb37a', '冬夜标准氛围配件。'],
    ['plush', '圣诞限量盲盒公仔', 'Christmas Blind-Box Figure', '#ff8fa3', '外面溢价买不到，这里直接出。'],
    ['drone', '迷你航拍无人机', 'Mini Camera Drone', '#7fd8ff', '起飞三分钟，找它两小时。', { aura: 0.66 }],
    ['boombox', '复古手提音响', 'Retro Boombox', '#ff8a5a', '按下播放键，整条街都是你的客厅。', { aura: 0.76 }],
    ['perfume', '圣诞限定香水', 'Festive Eau de Parfum', '#ffb3d1', '前调松针，中调热红酒，尾调是心跳。', { aura: 0.5 }],
    ['vr', '沉浸式 VR 头显', 'Immersive VR Headset', '#7fe0ff', '一戴上就分不清今天是星期几。', { aura: 0.68 }],
    ['telescope', '入门天文望远镜', 'Starter Telescope', '#8fb8ff', '对准月亮，结果先看到对面楼的猫。', { aura: 0.72 }],
  ],
  SR: [
    ['phone', '钛金属旗舰手机', 'Titanium Flagship Phone', '#8fd0ff', '刚好年底换新机。', { aura: 0.52 }],
    ['macbook', '深空黑 MacBook Pro', 'Space Black MacBook Pro', '#a8b8ff', '生产力直接拉满。', { aura: 0.68 }],
    ['leica', '徕卡复古旁轴相机', 'Leica Vintage Rangefinder', '#ffe2b0', '德味直出，朋友圈点赞收割机。', { aura: 0.6, fx: 'flash' }],
    ['ps5', 'PS5 游戏主机', 'PS5 Console', '#6fd6ff', '今晚别叫我出门。', { aura: 0.64 }],
    ['gpu', 'RTX 5090 旗舰显卡', 'RTX 5090 Flagship GPU', '#7dff9a', '本地跑模型和 4K 光追随便造。', { aura: 0.72 }],
    ['codexcard', 'Codex 无限使用卡', 'Codex Unlimited Pass', '#2ee6a6', '从此 token 只是数字，通宵写代码也不用心疼额度。', { aura: 0.62 }],
    ['claudecard', 'Claude 无限使用卡', 'Claude Unlimited Pass', '#ff9a6b', '无限对话、无限思考，它只会温柔地提醒你早点睡。', { aura: 0.62 }],
    ['geminicard', 'Gemini 无限使用卡', 'Gemini Unlimited Pass', '#8ab4ff', '图文音视频随便问，它的回答永远不止一种。', { aura: 0.62 }],
    ['grokcard', 'Grok 无限使用卡', 'Grok Unlimited Pass', '#e8ecf5', '毒舌不限量，实时冲浪永不断线。', { aura: 0.62 }],
    ['steamcard', 'Steam 全游戏库畅玩卡', 'Steam Full Library Pass', '#4aa8ff', '库里 3000 款游戏，从此只玩那 3 款。', { aura: 0.68 }],
    ['blackcard', '全球头等舱无限飞黑卡', 'Global First-Class Black Card', '#ffd27a', '刷卡即登机，里程焦虑从此与你无关。', { aura: 0.66 }],
  ],
  SSR: [
    ['rolex', '劳力士绿水鬼', 'Rolex "Hulk" Submariner', '#ffd76a', '一劳永逸，手腕瞬间沉了二两。', { aura: 0.54 }],
    ['cybertruck', '特斯拉 Cybertruck', 'Tesla Cybertruck', '#d9e6f2', '赛博皮卡开进圣诞夜。', { aura: 0.78 }],
    ['goldbar', '1 公斤 999.9 足金金条', '1 kg 999.9 Fine Gold Bar', '#ffd76a', '什么都可能跌，但这块很稳。', { aura: 0.56 }],
    ['diamond', '10 克拉无瑕钻石', '10-Carat Flawless Diamond', '#bfe8ff', '碳元素最努力的一次排列组合，建议只看，别问价。', { aura: 0.6 }],
  ],
  HIDDEN: [
    ['starship', 'SpaceX 星舰飞船', 'SpaceX Starship', '#6fb8ff', '2026 年度最贵金属，不锈钢飞船本体，可完整复用。', { aura: 0.72 }],
    ['wallet', '装满 10 枚 BTC 的硬件冷钱包', '10 BTC Hardware Wallet', '#7dffb2', '提前退休通知书，请妥善保管助记词。', { aura: 0.56 }],
    ['goldenpoop', '24K 黄金热翔', '24K Golden Poop', '#ffd700', '恭喜触发终极隐藏款！把一年的好运全攒在这儿，就为了拆出这一坨热乎的。', { aura: 0.54, fx: 'troll' }],
    ['grok48', 'Grok 4.8 预告图标', 'Grok 4.8 Teaser Icon', '#e8ecf5', '1.7 万亿参数还在 RL，马斯克说“下周就发布”。先把图标拆到手，四舍五入等于首批内测。', { aura: 0.64 }],
    ['neon2', 'Neon 2 泄露图标', 'Neon 2 Leak Icon', '#7df9ff', 'Vertex AI 配额页里一闪而过的 gemini-4-neon-2-qcd。官方还没官宣，你已经先拆到了。', { aura: 0.66 }],
  ],
};

// English gift descriptions, keyed by gift id (the Chinese copy lives in GIFT_ROWS above).
const GIFT_DESC_EN = {
  cola: 'The happy juice has arrived — never a bad pull.',
  sweetpotato: 'The best ten yuan you can spend on a winter night.',
  stocking: 'The other one is almost certainly still in the laundry.',
  coal: 'Your slacking log has been synced. Here’s some coal to warm your hands.',
  tape: 'Left over from wrapping everyone else’s gifts — enjoy.',
  air: 'The lightest, greenest Christmas gift there is.',
  noodles: 'Your most loyal companion at 2 a.m.',
  cable: 'Your phone is at 3% — good luck untangling it first.',
  apple: 'The safest traditional pick of the night.',
  clog: 'Not the prettiest, but honestly? Very comfy.',
  tissue: 'Handy for colds and for emotional damage alike.',
  pencil: 'Good for two more lines — don’t waste it.',
  gingerbread: 'A little burnt, but the chocolate chips are sweet.',
  cracker: 'Two people pull; out comes a paper crown and an awkward silence.',
  tangle: 'It definitely wasn’t like this when you packed it away last year.',
  mug: 'Printed with the boss’s favorite platitudes — even water tastes like overtime.',
  battery: 'The last one from the remote — always one bar short.',
  ticket: 'Before you scratch it, you’re one card away from riches.',
  mitten: 'The other one may be on a snowman’s hand somewhere.',
  carton: 'It rattles when you shake it — because there’s really nothing inside.',
  chopsticks: 'Every pair splits with one splintered stick. Every time.',
  snowman: 'It’s already sweating and winter hasn’t even started.',
  toothpaste: 'Middle-squeezers and end-squeezers can never be together.',
  chips: 'Net weight: chips 30 g, nitrogen 100 g.',
  remote: 'You’ve tried every button. The TV remains unmoved.',
  topper: 'Hanging crooked, but nobody dares climb up to fix it.',
  thermos: 'The first step into middle age starts with this cup.',
  headphones: 'One tap silences the world — pure focus.',
  keyboard: 'Typing feel maxed out, efficiency +20%.',
  handheld: 'Just one round, I promise. Really.',
  latte: 'The standard winter-night ambiance accessory.',
  plush: 'Resale prices are wild out there — here it drops straight out.',
  drone: 'Three minutes of flight, two hours of searching for it.',
  boombox: 'Hit play and the whole street becomes your living room.',
  perfume: 'Pine needles up top, mulled wine in the middle, a racing heart at the base.',
  vr: 'Put it on and forget what day of the week it is.',
  telescope: 'Point it at the moon; you spot the cat across the street.',
  phone: 'Perfect timing for a year-end upgrade.',
  macbook: 'Productivity: maxed out.',
  leica: 'Straight-out-of-camera German tones — a likes magnet.',
  ps5: 'Don’t call me to go out tonight.',
  gpu: 'Run local models and 4K ray tracing to your heart’s content.',
  codexcard: 'Tokens are just numbers now — code all night without watching the meter.',
  claudecard: 'Unlimited chats, unlimited thinking — it’ll only gently tell you to sleep early.',
  geminicard: 'Ask in text, image, audio or video — there’s never just one answer.',
  grokcard: 'Unlimited snark, real-time surfing, never offline.',
  steamcard: '3,000 games in the library — and you’ll still only play those 3.',
  blackcard: 'Swipe and board. Mileage anxiety is a thing of the past.',
  rolex: 'Buy once, settle forever — your wrist instantly feels heavier.',
  cybertruck: 'The cyber pickup rolls into Christmas night.',
  goldbar: 'Anything can crash — this one stays solid.',
  diamond: 'Carbon’s finest arrangement yet. Admire it — don’t ask the price.',
  starship: '2026’s priciest metal: a fully reusable stainless-steel spacecraft.',
  wallet: 'Your early-retirement notice. Guard that seed phrase.',
  goldenpoop: 'You hit the ultimate secret! A whole year of luck, saved up for this warm little pile.',
  grok48: '1.7 trillion parameters, still in RL — Musk says it ships “next week.” Unwrap the icon now and call it early access.',
  neon2: 'The mysterious gemini-4-neon-2-qcd that briefly surfaced in Vertex AI quotas. Not officially announced — and you already unwrapped it.',
};

export const GIFTS = Object.entries(GIFT_ROWS).flatMap(([tierKey, rows]) => {
  const tier = TIER_BY_KEY[tierKey];
  return rows.map(([id, name, en, glow, desc, extra = {}]) => ({
    id,
    name,
    en,
    glow,
    desc,
    descEn: GIFT_DESC_EN[id] || '',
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

// Uncollected gifts get `UNCOLLECTED_BOOST × GIFTS.length / uncollectedCount` weight in createGiftBag:
// base ×4 while most gifts are still missing, climbing as the collection fills up (×44 when 5 remain,
// ×220 for the last one), so the missing gifts cluster near the front of the bag.
export const UNCOLLECTED_BOOST = 4;

/**
 * A fresh "gift bag" containing every gift exactly once.
 * Drawing from the bag without replacement guarantees a round never repeats a gift
 * until all 57 have been opened. The first draw of a new round avoids repeating the
 * very last gift of the previous round.
 *
 * `collection` is the 我的展柜 map ({ [giftId]: count }, optional). When it is partially filled, the bag
 * is ordered by Efraimidis–Spirakis weighted sampling without replacement: collected gifts get weight 1,
 * uncollected gifts a boosted weight that grows as fewer remain (see UNCOLLECTED_BOOST), so missing gifts
 * tend to sit nearer the front and get opened sooner. Missing / empty / fully collected maps (or unknown
 * keys only) fall back to the plain uniform shuffle.
 */
export function createGiftBag(rng = Math.random, avoidFirstId = null, collection = null) {
  const owned = collection && typeof collection === 'object' ? collection : null;
  let uncollected = 0;
  if (owned) {
    for (const g of GIFTS) if (!isCollected(owned, g.id)) uncollected++;
  }
  if (!owned || uncollected === 0 || uncollected === GIFTS.length) {
    const bag = shuffle(GIFTS, rng);
    if (bag.length > 1 && bag[0].id === avoidFirstId) {
      const j = 1 + Math.floor(rng() * (bag.length - 1));
      [bag[0], bag[j]] = [bag[j], bag[0]];
    }
    return bag;
  }

  const boost = (UNCOLLECTED_BOOST * GIFTS.length) / uncollected;
  const keyed = GIFTS.map((gift, i) => ({
    gift,
    i,
    key: Math.pow(rng(), 1 / (isCollected(owned, gift.id) ? 1 : boost)),
  }));
  keyed.sort((a, b) => b.key - a.key || a.i - b.i);
  const bag = keyed.map((entry) => entry.gift);
  if (bag.length > 1 && bag[0].id === avoidFirstId) {
    // Prefer swapping with another uncollected gift so the boosted front slot is not wasted.
    const uncollectedIdx = [];
    for (let i = 1; i < bag.length; i++) if (!isCollected(owned, bag[i].id)) uncollectedIdx.push(i);
    const j = uncollectedIdx.length
      ? uncollectedIdx[Math.min(uncollectedIdx.length - 1, Math.floor(rng() * uncollectedIdx.length))]
      : 1 + Math.min(bag.length - 2, Math.floor(rng() * (bag.length - 1)));
    [bag[0], bag[j]] = [bag[j], bag[0]];
  }
  return bag;
}

function isCollected(collection, id) {
  const n = collection[id];
  return Number.isFinite(n) && n > 0;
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
