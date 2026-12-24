// Game data: wrapping paper designs, ornament catalog, tuning constants.

export const GAME_CONFIG = {
  GIFTS_PER_ROUND: 3,
  ROUND_SECONDS: 60,
  SPEED_WINDOW: 18, // seconds within which speed bonus decays to 0
  SPEED_RATE: 8, // points per second saved
  TIME_BONUS_RATE: 2, // points per remaining second
  BURST_THRESHOLD: 0.3, // fraction of paper area torn before the paper sheds
  BRUSH_RADIUS: 0.26, // tear radius in world units
  BEST_SCORE_KEY: 'unwrap-the-magic.best',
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

export const RARITY_LABELS = {
  1: '经典',
  2: '珍藏',
  3: '传世',
};

// Collectible Christmas ornaments (ambientCG ChristmasTreeOrnament* PBR sets)
export const ORNAMENTS = [
  {
    id: 'crimson-star',
    tex: 'o001',
    name: '星愿红球',
    en: 'Star of Wishes',
    rarity: 1,
    points: 100,
    weight: 19,
    rotY: 0.9,
    glow: '#ffb46b',
    desc: '红釉上描着一圈点点星屑，像把平安夜的愿望都收了进去。',
  },
  {
    id: 'emerald-star',
    tex: 'o002',
    name: '翡翠星语',
    en: 'Emerald Wish',
    rarity: 1,
    points: 100,
    weight: 19,
    rotY: 0.45,
    glow: '#9fe3a8',
    desc: '松石绿釉面缀满金色小星，转动时像极光落在松枝上。',
  },
  {
    id: 'snowflake',
    tex: 'o006',
    name: '雪绒花球',
    en: 'Snowflake Ball',
    rarity: 2,
    points: 200,
    weight: 18,
    rotY: 1.2,
    glow: '#ff9a8a',
    desc: '深红釉面上盛开着白色雪花，像冬夜里落在窗棂上的一朵冰花。',
  },
  {
    id: 'sunburst',
    tex: 'o007',
    name: '金色星芒',
    en: 'Golden Sunburst',
    rarity: 2,
    points: 200,
    weight: 18,
    rotY: 0.8,
    glow: '#ffd37a',
    desc: '橘红星芒簇拥着一点蓝，像把圣诞树顶的光收进了球里。',
  },
  {
    id: 'ivory-gold',
    tex: 'o013',
    name: '白夜金辉',
    en: 'Ivory Gold',
    rarity: 3,
    points: 350,
    weight: 13,
    rotY: 0.5,
    glow: '#ffe9b8',
    desc: '象牙白釉上流动着金线卷纹，稀有得像一场恰好的初雪。',
  },
  {
    id: 'royal-swirl',
    tex: 'o014',
    name: '鎏金旋纹',
    en: 'Royal Swirl',
    rarity: 3,
    points: 350,
    weight: 13,
    rotY: 0.7,
    glow: '#ffc06e',
    desc: '暖橘釉底上盘绕着鎏金旋纹，是收藏家们最想遇见的那一只。',
  },
];

// Static table decorations use a few of the same ornament materials.
export const DECOR_ORNAMENT_TEX = ['o001', 'o013', 'o002'];

export function pickWeightedUnique(items, count, rng = Math.random) {
  const pool = items.slice();
  const out = [];
  while (out.length < count && pool.length) {
    const total = pool.reduce((s, it) => s + it.weight, 0);
    let r = rng() * total;
    let idx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].weight;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function shuffle(items, rng = Math.random) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
