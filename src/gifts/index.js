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
import { buildGoldenPoop, buildStarship, buildWallet } from './hidden.js';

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
  // R · 稀有
  headphones: buildHeadphones,
  keyboard: buildKeyboard,
  handheld: buildHandheld,
  latte: buildLatte,
  plush: buildPlush,
  // SR · 史诗
  phone: buildPhone,
  macbook: buildMacBook,
  leica: buildLeica,
  ps5: buildPS5,
  gpu: buildGPU,
  // SSR · 传说
  rolex: buildRolex,
  cybertruck: buildCybertruck,
  goldbar: buildGoldBar,
  // HIDDEN · 隐藏款
  starship: buildStarship,
  wallet: buildWallet,
  goldenpoop: buildGoldenPoop,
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
