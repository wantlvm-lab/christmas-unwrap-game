// Gift registry — maps every data.js gift id to its 3D builder.
import {
  buildAir,
  buildCable,
  buildClog,
  buildCola,
  buildNoodles,
  buildPencil,
  buildStocking,
  buildTape,
  buildTissue,
} from './common.js';
import { buildApple, buildCoal, buildLeica, buildSweetPotato } from './hd.js';
import { buildHandheld, buildHeadphones, buildKeyboard, buildLatte, buildPlush } from './rare.js';
import { buildGPU, buildMacBook, buildPhone, buildPS5 } from './epic.js';
import { buildCybertruck, buildGoldBar, buildRolex } from './legendary.js';
import { buildDiamond } from './diamond.js';
import {
  buildBattery,
  buildCarton,
  buildChips,
  buildChopsticks,
  buildCracker,
  buildGingerbread,
  buildMitten,
  buildMug,
  buildRemote,
  buildSnowman,
  buildTangle,
  buildThermos,
  buildTicket,
  buildTopper,
  buildToothpaste,
} from './common_more.js';
import { buildBoombox, buildDrone, buildPerfume, buildTelescope, buildVR } from './rare_more.js';
import {
  buildBlackCard,
  buildClaudeCard,
  buildCodexCard,
  buildGeminiCard,
  buildGrokCard,
  buildSteamCard,
} from './epic_cards.js';
import { buildGoldenPoop, buildGrok48, buildNeon2, buildStarship, buildWallet } from './hidden.js';

export const BUILDERS = {
  // N · 普通
  cola: buildCola,
  sweetpotato: buildSweetPotato,
  stocking: buildStocking,
  coal: buildCoal,
  tape: buildTape,
  air: buildAir,
  noodles: buildNoodles,
  cable: buildCable,
  apple: buildApple,
  clog: buildClog,
  tissue: buildTissue,
  pencil: buildPencil,
  gingerbread: buildGingerbread,
  cracker: buildCracker,
  tangle: buildTangle,
  mug: buildMug,
  battery: buildBattery,
  ticket: buildTicket,
  mitten: buildMitten,
  carton: buildCarton,
  chopsticks: buildChopsticks,
  snowman: buildSnowman,
  toothpaste: buildToothpaste,
  chips: buildChips,
  remote: buildRemote,
  topper: buildTopper,
  thermos: buildThermos,
  // R · 稀有
  headphones: buildHeadphones,
  keyboard: buildKeyboard,
  handheld: buildHandheld,
  latte: buildLatte,
  plush: buildPlush,
  drone: buildDrone,
  boombox: buildBoombox,
  perfume: buildPerfume,
  vr: buildVR,
  telescope: buildTelescope,
  // SR · 史诗
  phone: buildPhone,
  macbook: buildMacBook,
  leica: buildLeica,
  ps5: buildPS5,
  gpu: buildGPU,
  codexcard: buildCodexCard,
  claudecard: buildClaudeCard,
  geminicard: buildGeminiCard,
  grokcard: buildGrokCard,
  steamcard: buildSteamCard,
  blackcard: buildBlackCard,
  // SSR · 传说
  rolex: buildRolex,
  cybertruck: buildCybertruck,
  goldbar: buildGoldBar,
  diamond: buildDiamond,
  // HIDDEN · 隐藏款
  starship: buildStarship,
  wallet: buildWallet,
  goldenpoop: buildGoldenPoop,
  grok48: buildGrok48,
  neon2: buildNeon2,
};

/**
 * Build a gift model for the reveal.
 * Attaches userData.auraR (sparkle ring radius) and a unified userData.tick(dt, t, env).
 */
export function buildGift(gift, assets = {}) {
  const fn = BUILDERS[gift.id];
  if (!fn) throw new Error(`No builder for gift "${gift.id}"`);
  const group = fn(assets);
  const baseTick = group.userData.tick;
  const flashSprite = gift.fx === 'flash' ? group.userData.flashSprite : null;
  group.userData.auraR = gift.aura || 0.56;
  group.userData.tick = (dt, t, env) => {
    if (baseTick) baseTick(dt, t, env);
    if (flashSprite) {
      // camera flash pops just after the reveal starts
      const x = (t - 0.12) / 0.06;
      const e = Math.exp(-x * x);
      flashSprite.material.opacity = Math.min(1, e * 1.1);
      flashSprite.scale.setScalar(0.55 + e * 1.25);
    }
  };
  return group;
}
