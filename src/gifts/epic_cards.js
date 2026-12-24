// SR 史诗（扩充）— six "unlimited pass" cards: Codex, Claude, Gemini, Grok, Steam, Black Card.
// Shared card skeleton (0.82 x 0.52 x 0.032) with a printed 1024x650 art face,
// gold EMV chip, metallic body, and per-theme floating 3D emblem + particle tick.
import * as THREE from 'three';
import {
  TAU,
  basic,
  cyl,
  emitLocal,
  glowSprite,
  halo,
  mk,
  phys,
  rbox,
  seeded,
  sph,
  std,
  tex,
  torus,
} from './materials.js';
import { t, fitFont, sansFont } from '../i18n.js';

const W = 0.82;
const H = 0.52;
const D = 0.032;
const ART_W = W * 0.972;
const ART_H = H * 0.972;
const artX = (px) => (px / 1024 - 0.5) * ART_W;
const artY = (py) => (0.5 - py / 650) * ART_H;

/* -------------------------------------------------- canvas helpers */

function clipArt(ctx, w, h, r = 22) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.clip();
}

function roundRect(ctx, x, y, w, h, r, fill, stroke, lw = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

/** Letter-spaced text (ctx.textAlign should be 'left', baseline 'middle'). */
function spaced(ctx, text, x, y, gap = 4, align = 'left') {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prev = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + gap;
  }
  ctx.textAlign = prev;
}

function spark4(ctx, cx, cy, R, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -R);
  ctx.quadraticCurveTo(R * 0.16, -R * 0.16, R, 0);
  ctx.quadraticCurveTo(R * 0.16, R * 0.16, 0, R);
  ctx.quadraticCurveTo(-R * 0.16, R * 0.16, -R, 0);
  ctx.quadraticCurveTo(-R * 0.16, -R * 0.16, 0, -R);
  ctx.fill();
  ctx.restore();
}

/** Claude-style 12-ray starburst polygon. */
function starPath(ctx, cx, cy, R, rays = 12, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < rays; i++) {
    const a = rot + (i / rays) * TAU;
    const tip = R * (0.82 + 0.18 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    const aL = a - (Math.PI / rays) * 0.68;
    const aR = a + (Math.PI / rays) * 0.68;
    const aN = a + Math.PI / rays;
    const pIn = R * 0.32;
    const pGap = R * 0.24;
    ctx.lineTo(cx + Math.cos(aL) * pIn, cy + Math.sin(aL) * pIn);
    ctx.lineTo(cx + Math.cos(a) * tip, cy + Math.sin(a) * tip);
    ctx.lineTo(cx + Math.cos(aR) * pIn, cy + Math.sin(aR) * pIn);
    ctx.lineTo(cx + Math.cos(aN) * pGap, cy + Math.sin(aN) * pGap);
  }
  ctx.closePath();
}

/* -------------------------------------------------- 3D shape helpers */

function star4Shape(R) {
  const s = new THREE.Shape();
  const c = R * 0.16;
  s.moveTo(0, R);
  s.quadraticCurveTo(c, c, R, 0);
  s.quadraticCurveTo(c, -c, 0, -R);
  s.quadraticCurveTo(-c, -c, -R, 0);
  s.quadraticCurveTo(-c, c, 0, R);
  return s;
}

function starburstShape(R, rays = 12) {
  const pts = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU;
    const tip = R * (0.82 + 0.18 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    const aL = a - (Math.PI / rays) * 0.62;
    const aR = a + (Math.PI / rays) * 0.62;
    const aN = a + Math.PI / rays;
    pts.push(new THREE.Vector2(Math.cos(aL) * R * 0.34, Math.sin(aL) * R * 0.34));
    pts.push(new THREE.Vector2(Math.cos(a) * tip, Math.sin(a) * tip));
    pts.push(new THREE.Vector2(Math.cos(aR) * R * 0.34, Math.sin(aR) * R * 0.34));
    pts.push(new THREE.Vector2(Math.cos(aN) * R * 0.24, Math.sin(aN) * R * 0.24));
  }
  return new THREE.Shape(pts);
}

function star5Shape(R, r = R * 0.42) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    pts.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad));
  }
  return new THREE.Shape(pts);
}

function heartShape(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -s * 0.95);
  sh.bezierCurveTo(-s * 1.35, -s * 0.28, -s * 1.12, s * 0.78, -s * 0.46, s * 0.74);
  sh.bezierCurveTo(-s * 0.16, s * 0.72, 0, s * 0.46, 0, s * 0.3);
  sh.bezierCurveTo(0, s * 0.46, s * 0.16, s * 0.72, s * 0.46, s * 0.74);
  sh.bezierCurveTo(s * 1.12, s * 0.78, s * 1.35, -s * 0.28, 0, -s * 0.95);
  return sh;
}

function extrudeCentered(shape, depth, bevel = 0.004) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/* -------------------------------------------------- shared card skeleton */

function backTex({ bg1, bg2, accent }) {
  return tex(512, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h, 11);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // magnetic stripe
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 34, w, 56);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 40, w, 3);
    // signature strip + hologram dot
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.fillRect(40, 148, w - 80, 42);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w - 72, 169, 22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(w - 78, 163, 8, 0, TAU);
    ctx.fill();
    // lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
    ctx.fillText('UNWRAP THE MAGIC', w / 2, 224);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = 'bold 18px Arial, sans-serif';
    spaced(ctx, 'UNLIMITED PASS', w / 2, 254, 5, 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(t('No. 2026 / 055 · 圣诞拆礼夜', 'No. 2026 / 055 · Unwrap the Magic'), w / 2, 288);
    ctx.restore();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, 10);
    ctx.stroke();
  });
}

function cardSkeleton({ body, haloColor, frontTex, back, glow = 0.38 }) {
  const group = new THREE.Group();
  const card = new THREE.Group();
  group.add(card);

  const bodyMat = phys({
    color: body.color,
    metalness: body.metalness ?? 0.6,
    roughness: body.roughness ?? 0.34,
    clearcoat: body.clearcoat ?? 0.65,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.1,
  });
  card.add(mk(rbox(W, H, D, 0.03, 4), bodyMat, {}));

  const frontMat = phys({
    map: frontTex,
    roughness: 0.34,
    metalness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.95,
    emissive: 0xffffff,
    emissiveMap: frontTex,
    emissiveIntensity: glow,
    transparent: true,
  });
  card.add(mk(new THREE.PlaneGeometry(ART_W, ART_H), frontMat, { z: D / 2 + 0.0018, cast: false }));

  const backTexture = backTex(back);
  const backMat = std({ map: backTexture, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.9, transparent: true });
  card.add(mk(new THREE.PlaneGeometry(ART_W, ART_H), backMat, { z: -D / 2 - 0.0018, ry: Math.PI, cast: false }));

  // gold EMV chip + contact pad
  const goldMat = std({ color: 0xf2c765, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, emissive: 0x3a2600, emissiveIntensity: 0.25 });
  const padMat = std({ color: 0xd9a84a, metalness: 1, roughness: 0.3, envMapIntensity: 1.3, emissive: 0x30200a, emissiveIntensity: 0.2 });
  card.add(mk(rbox(0.088, 0.068, 0.01, 0.009, 2), goldMat, { x: -0.272, y: -0.118, z: D / 2 + 0.006 }));
  card.add(mk(rbox(0.026, 0.05, 0.011, 0.004, 1), padMat, { x: -0.272, y: -0.118, z: D / 2 + 0.008 }));
  card.add(mk(rbox(0.05, 0.012, 0.011, 0.003, 1), padMat, { x: -0.272, y: -0.096, z: D / 2 + 0.008 }));
  card.add(mk(rbox(0.05, 0.012, 0.011, 0.003, 1), padMat, { x: -0.272, y: -0.14, z: D / 2 + 0.008 }));

  return { group, card, frontMat, goldMat, haloColor };
}

/** Contactless arcs in the top-right corner. */
function addContactless(card, goldMat) {
  for (let i = 0; i < 3; i++) {
    const r = 0.012 + i * 0.016;
    card.add(mk(torus(r, 0.0032, 6, 14, 0.9), goldMat, { x: 0.338, y: 0.172, z: D / 2 + 0.004, rz: -0.45, cast: false }));
  }
}

function finishCard(group, card, haloColor, tick, opts = {}) {
  const rx = opts.rx ?? -0.08;
  const ry = opts.ry ?? -0.12;
  const rz = opts.rz ?? -0.025;
  const baseY = opts.y ?? 0.0;
  const phase = opts.phase ?? 0;
  card.rotation.set(rx, ry, rz);
  card.position.y = baseY;
  group.rotation.y = opts.groupRy ?? -0.16;
  group.add(halo(haloColor, 1.45, opts.haloOpacity ?? 0.24));
  group.userData.tick = (dt, t, env) => {
    card.position.y = baseY + Math.sin(t * 1.7 + phase) * 0.016;
    card.rotation.y = ry + Math.sin(t * 0.9 + phase) * 0.055;
    card.rotation.x = rx + Math.sin(t * 1.3 + phase) * 0.025;
    card.rotation.z = rz + Math.sin(t * 1.1 + phase * 1.7) * 0.015;
    if (tick) tick(dt, t, env);
  };
}

/* -------------------------------------------------- Codex 无限使用卡 */

export function buildCodexCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#04140f');
    g.addColorStop(0.55, '#07231a');
    g.addColorStop(1, '#030d0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(780, 150, 10, 780, 150, 620);
    rg.addColorStop(0, 'rgba(46,230,166,0.30)');
    rg.addColorStop(1, 'rgba(46,230,166,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // faint terminal grid
    ctx.strokeStyle = 'rgba(46,230,166,0.075)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // giant watermark
    ctx.fillStyle = 'rgba(46,230,166,0.07)';
    ctx.font = '900 280px "SF Mono", Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('>_', w - 44, h - 26);
    // header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eafff5';
    ctx.font = '900 62px "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText('Codex', 62, 66);
    roundRect(ctx, 660, 40, 272, 52, 26, '#2ee6a6');
    ctx.fillStyle = '#03150f';
    const cxPill = t('无限使用卡', 'UNLIMITED PASS');
    fitFont(ctx, cxPill, 27, 'bold', sansFont, 236);
    ctx.textAlign = 'center';
    ctx.fillText(cxPill, 796, 67);
    // terminal window
    roundRect(ctx, 92, 118, 840, 398, 22, 'rgba(3,16,12,0.92)', 'rgba(46,230,166,0.55)', 3);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(92, 118, 840, 398, 22);
    ctx.clip();
    ctx.fillStyle = 'rgba(46,230,166,0.12)';
    ctx.fillRect(92, 118, 840, 50);
    ctx.restore();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(128 + i * 30, 143, 9, 0, TAU);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(214,255,233,0.75)';
    ctx.font = 'bold 26px "SF Mono", Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('codex — zsh — 80×24', 512, 144);
    // terminal lines
    ctx.textAlign = 'left';
    ctx.font = 'bold 46px "SF Mono", Menlo, Consolas, monospace';
    ctx.fillStyle = '#eafff5';
    ctx.fillText('$ codex --unlimited', 140, 232);
    ctx.fillStyle = '#2ee6a6';
    ctx.fillText('> unlimited tokens: ON', 140, 306);
    ctx.fillStyle = 'rgba(214,255,233,0.85)';
    ctx.fillText('> thinking', 140, 380);
    // output meter
    ctx.fillStyle = 'rgba(46,230,166,0.85)';
    for (let i = 0; i < 12; i++) {
      const bh = 8 + ((i * 29) % 30);
      ctx.fillRect(430 + i * 34, 470 - bh, 22, bh);
    }
    // footer
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(214,255,233,0.55)';
    ctx.font = 'bold 26px "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText('UNLIMITED PASS · 2026', 62, 566);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2ee6a6';
    ctx.fillText('OPENAI', w - 62, 566);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0x0a2019, metalness: 0.7, roughness: 0.34, clearcoat: 0.6 },
    haloColor: '#2ee6a6',
    frontTex,
    back: { bg1: '#06231a', bg2: '#03100c', accent: '#2ee6a6' },
  });
  const { group, card, goldMat } = sk;
  addContactless(card, goldMat);

  // blinking terminal cursor in front of "> thinking"
  const cursorMat = basic({ color: 0x7dffd0, transparent: true, toneMapped: false });
  const cursor = mk(rbox(0.012, 0.03, 0.006, 0.003, 1), cursorMat, { x: artX(432), y: artY(380), z: D / 2 + 0.008, cast: false });
  card.add(cursor);

  const sprites = [];
  for (const [x, y, size, col] of [[0.31, 0.16, 0.3, '#2ee6a6'], [-0.33, -0.17, 0.24, '#7dffd0']]) {
    const s = glowSprite(col, size, 0.3);
    s.position.set(x, y, 0.045);
    card.add(s);
    sprites.push(s);
  }

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    cursorMat.opacity = Math.sin(t * 5.4) > -0.1 ? 1 : 0.12;
    for (const s of sprites) s.material.opacity = 0.2 + 0.14 * Math.sin(t * 2.6 + s.position.x * 9);
    acc += dt;
    if (acc > 0.16) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.6, -0.2 + Math.random() * 0.44, 0.1, {
        count: 1, colors: ['#2ee6a6', '#7dffd0', '#eafff5'], speed: 0.12, up: 0.4, spread: 0.05, life: 0.95, size: 0.06, gravity: -0.08, drag: 0.6,
      });
    }
  }, { phase: 0.2 });
  return group;
}

/* -------------------------------------------------- Claude 无限使用卡 */

export function buildClaudeCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f9efe0');
    g.addColorStop(0.55, '#f3e2cb');
    g.addColorStop(1, '#ead2b4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // paper grain
    const rnd = seeded(42);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rnd() > 0.5 ? `rgba(120,80,50,${0.02 + rnd() * 0.03})` : `rgba(255,255,255,${0.03 + rnd() * 0.04})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
    }
    const rg = ctx.createRadialGradient(190, 235, 10, 190, 235, 320);
    rg.addColorStop(0, 'rgba(217,119,87,0.24)');
    rg.addColorStop(1, 'rgba(217,119,87,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // starburst emblem
    ctx.fillStyle = '#d97757';
    starPath(ctx, 188, 232, 126, 12, -0.18);
    ctx.fill();
    ctx.fillStyle = '#f7e9d6';
    ctx.beginPath();
    ctx.arc(188, 232, 15, 0, TAU);
    ctx.fill();
    // typography
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8a5a44';
    ctx.font = 'bold 28px Arial, sans-serif';
    spaced(ctx, 'ANTHROPIC', 300, 112, 9);
    ctx.fillStyle = '#2b1c14';
    ctx.font = 'bold 176px Georgia, "Times New Roman", serif';
    ctx.fillText('Claude', 290, 236);
    ctx.fillStyle = '#b0573a';
    ctx.font = 'bold 30px Arial, sans-serif';
    spaced(ctx, 'THINK DEEPLY · REST EARLY', 300, 354, 4);
    ctx.fillStyle = '#2b1c14';
    const clTitle = t('Claude 无限使用卡', 'Claude Unlimited Pass');
    fitFont(ctx, clTitle, 48, 'bold', sansFont, 640);
    ctx.fillText(clTitle, 298, 424);
    roundRect(ctx, 300, 482, 468, 68, 34, '#d97757');
    ctx.fillStyle = '#fdf3e3';
    const clPill = t('无限对话 · 无限思考', 'Unlimited chats · Endless thinking');
    fitFont(ctx, clPill, 34, 'bold', sansFont, 420);
    ctx.textAlign = 'center';
    ctx.fillText(clPill, 534, 518);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0xc4694c, metalness: 0.4, roughness: 0.38, clearcoat: 0.5 },
    haloColor: '#ff9a6b',
    frontTex,
    glow: 0.16, // cream art is already bright; keep it from blowing out
    back: { bg1: '#c9644a', bg2: '#8a3f2c', accent: '#fdf3e3' },
  });
  const { group, card, goldMat } = sk;
  addContactless(card, goldMat);

  // floating terracotta starburst seal
  const sealMat = std({ color: 0xd97757, roughness: 0.32, metalness: 0.35, envMapIntensity: 1.0, emissive: 0x6a2a14, emissiveIntensity: 0.35 });
  const seal = mk(extrudeCentered(starburstShape(0.062), 0.014, 0.005), sealMat, { x: 0.315, y: -0.155, z: 0.07 });
  card.add(seal);
  const sealHub = mk(sph(0.02, 16, 10), std({ color: 0xfdf3e3, roughness: 0.4, metalness: 0.1 }), { z: 0.012 });
  seal.add(sealHub);

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    seal.position.y = -0.155 + Math.sin(t * 2.0 + 0.4) * 0.014;
    seal.rotation.z = t * 0.6;
    seal.rotation.x = Math.sin(t * 0.8) * 0.35;
    acc += dt;
    if (acc > 0.3) {
      acc = 0;
      emitLocal(env, group, 0.28 + (Math.random() - 0.5) * 0.16, -0.14 + (Math.random() - 0.5) * 0.16, 0.1, {
        count: 1, colors: ['#ffd9a0', '#d97757', '#fff2dc'], speed: 0.1, up: 0.35, spread: 0.04, life: 1.0, size: 0.055, gravity: -0.08, drag: 0.6,
      });
    }
  }, { phase: 1.1 });
  return group;
}

/* -------------------------------------------------- Gemini 无限使用卡 */

export function buildGeminiCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#1a2f9e');
    g.addColorStop(0.4, '#4a3fd6');
    g.addColorStop(0.72, '#b44bc0');
    g.addColorStop(1, '#ff8a7a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    let rg = ctx.createRadialGradient(780, 110, 10, 780, 110, 540);
    rg.addColorStop(0, 'rgba(120,190,255,0.55)');
    rg.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    rg = ctx.createRadialGradient(170, 540, 10, 170, 540, 500);
    rg.addColorStop(0, 'rgba(255,150,180,0.45)');
    rg.addColorStop(1, 'rgba(255,150,180,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // aurora ribbons
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#b9e0ff';
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(-40, 120);
    ctx.bezierCurveTo(240, 40, 420, 240, 700, 120);
    ctx.stroke();
    ctx.strokeStyle = '#ffc3d6';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(140, 640);
    ctx.bezierCurveTo(420, 520, 640, 620, 1070, 380);
    ctx.stroke();
    ctx.restore();
    // sparkles
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    spark4(ctx, 198, 232, 168);
    ctx.fillStyle = '#ffffff';
    spark4(ctx, 198, 232, 128);
    spark4(ctx, 298, 140, 34, 0.2);
    spark4(ctx, 98, 332, 26, -0.15);
    spark4(ctx, 830, 396, 22, 0.3);
    // typography
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = 'bold 28px Arial, sans-serif';
    spaced(ctx, 'GOOGLE', 364, 112, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 166px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('Gemini', 356, 236);
    const gmTitle = t('多模态 · 无限使用卡', 'Multimodal Unlimited Pass');
    fitFont(ctx, gmTitle, 46, 'bold', sansFont, 600);
    ctx.fillText(gmTitle, 360, 356);
    roundRect(ctx, 360, 414, 472, 64, 32, 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0.65)', 2.5);
    ctx.fillStyle = '#ffffff';
    const gmPill = t('图像 · 视频 · 音频 · 文字', 'Image · Video · Audio · Text');
    fitFont(ctx, gmPill, 29, 'bold', sansFont, 420);
    ctx.textAlign = 'center';
    ctx.fillText(gmPill, 596, 447);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0x3c33b8, metalness: 0.62, roughness: 0.3, clearcoat: 0.75 },
    haloColor: '#8ab4ff',
    frontTex,
    back: { bg1: '#3b35b4', bg2: '#a04ab4', accent: '#ffffff' },
  });
  const { group, card, goldMat } = sk;
  addContactless(card, goldMat);

  const iriMat = phys({
    color: 0xffffff,
    metalness: 0.55,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.3,
    iridescence: 1,
    iridescenceIOR: 1.7,
    iridescenceThicknessRange: [120, 480],
    emissive: 0x6a7cff,
    emissiveIntensity: 0.55,
  });
  const sparkA = mk(extrudeCentered(star4Shape(0.055), 0.012, 0.004), iriMat, { x: 0.325, y: -0.175, z: 0.08 });
  const sparkB = mk(extrudeCentered(star4Shape(0.034), 0.008, 0.003), iriMat, { x: -0.36, y: 0.195, z: 0.065 });
  card.add(sparkA);
  card.add(sparkB);

  const glows = [];
  for (const [x, y, size, col] of [[0.2, 0.16, 0.44, '#8ab4ff'], [0.3, -0.12, 0.4, '#ff9ac8'], [-0.3, -0.1, 0.34, '#8ab4ff']]) {
    const s = glowSprite(col, size, 0.26);
    s.position.set(x, y, 0.05);
    card.add(s);
    glows.push(s);
  }

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    sparkA.rotation.z = t * 0.9;
    sparkA.position.y = -0.175 + Math.sin(t * 1.9 + 0.5) * 0.016;
    sparkB.rotation.z = -t * 1.2;
    sparkB.position.y = 0.195 + Math.sin(t * 2.2 + 1.4) * 0.012;
    glows.forEach((s, i) => {
      s.material.opacity = 0.18 + 0.14 * Math.sin(t * 1.8 + i * 2.1);
    });
    acc += dt;
    if (acc > 0.16) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.62, -0.22 + Math.random() * 0.46, 0.1, {
        count: 1, colors: ['#b9e0ff', '#ffffff', '#ffc3d6', '#cdb4ff'], speed: 0.12, up: 0.4, spread: 0.05, life: 1.0, size: 0.065, gravity: -0.08, drag: 0.6,
      });
    }
  }, { phase: 2.3 });
  return group;
}

/* -------------------------------------------------- Grok 无限使用卡 */

export function buildGrokCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    const g = ctx.createRadialGradient(430, 300, 60, 430, 300, 780);
    g.addColorStop(0, '#171a22');
    g.addColorStop(0.6, '#0b0c10');
    g.addColorStop(1, '#040406');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // starfield
    const rnd = seeded(7);
    for (let i = 0; i < 150; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 0.6 + rnd() * 2.2;
      ctx.fillStyle = rnd() > 0.72 ? `rgba(190,210,255,${0.25 + rnd() * 0.65})` : `rgba(255,255,255,${0.25 + rnd() * 0.7})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    // horizon glow
    const lg = ctx.createLinearGradient(0, 360, 0, 470);
    lg.addColorStop(0, 'rgba(120,140,255,0)');
    lg.addColorStop(0.5, 'rgba(120,140,255,0.12)');
    lg.addColorStop(1, 'rgba(120,140,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 360, w, 110);
    // Grok mark: ring with slashed cut
    ctx.strokeStyle = '#f4f5f8';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(204, 244, 86, 0, TAU);
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#090a0d';
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(140, 314);
    ctx.lineTo(270, 174);
    ctx.stroke();
    ctx.strokeStyle = '#f4f5f8';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(140, 314);
    ctx.lineTo(270, 174);
    ctx.stroke();
    // typography
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#aab1bd';
    ctx.font = 'bold 28px Arial, sans-serif';
    spaced(ctx, 'xAI', 366, 112, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 196px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('GROK', 360, 238);
    ctx.fillStyle = '#f2f4f8';
    const gkTitle = t('毒舌不限量 · 无限使用卡', 'Unlimited Snark · Unlimited Pass');
    fitFont(ctx, gkTitle, 46, 'bold', sansFont, 600);
    ctx.fillText(gkTitle, 364, 358);
    roundRect(ctx, 364, 414, 440, 64, 32, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.45)', 2.5);
    ctx.fillStyle = '#e8ecf5';
    const gkPill = t('实时冲浪 · 永不掉线', 'Real-time surfing · Never offline');
    fitFont(ctx, gkPill, 32, 'bold', sansFont, 388);
    ctx.textAlign = 'center';
    ctx.fillText(gkPill, 584, 447);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0x1c1e24, metalness: 0.78, roughness: 0.28, clearcoat: 0.6 },
    haloColor: '#e8ecf5',
    frontTex,
    back: { bg1: '#1b1d24', bg2: '#08090c', accent: '#f4f5f8' },
  });
  const { group, card, goldMat } = sk;
  addContactless(card, goldMat);

  // floating chrome Grok mark
  const chrome = std({ color: 0xf2f4f8, metalness: 1, roughness: 0.1, envMapIntensity: 2.2, emissive: 0x7a8496, emissiveIntensity: 0.35 });
  const mark = new THREE.Group();
  mark.add(mk(torus(0.05, 0.009, 10, 40), chrome, {}));
  mark.add(mk(rbox(0.126, 0.016, 0.016, 0.007, 2), chrome, { rz: -0.78 }));
  mark.position.set(0.32, -0.165, 0.075);
  card.add(mark);

  // twinkling stars
  const twinkles = [];
  for (const [x, y, size, col] of [[-0.34, 0.2, 0.07, '#dbe6ff'], [0.2, 0.215, 0.055, '#ffffff'], [-0.36, -0.19, 0.055, '#dbe6ff'], [0.1, -0.225, 0.045, '#ffffff']]) {
    const s = glowSprite(col, size, 0.7);
    s.position.set(x, y, 0.05);
    card.add(s);
    twinkles.push({ s, size, ph: x * 13 + y * 7 });
  }

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    mark.rotation.z = t * 0.8;
    mark.rotation.x = Math.sin(t * 0.9) * 0.3;
    mark.position.y = -0.165 + Math.sin(t * 2.1 + 0.3) * 0.013;
    for (const w of twinkles) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.8 + w.ph);
      w.s.material.opacity = 0.3 + 0.6 * k;
      w.s.scale.setScalar(w.size * (0.7 + 0.6 * k));
    }
    acc += dt;
    if (acc > 0.26) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.66, -0.22 + Math.random() * 0.46, 0.1, {
        count: 1, colors: ['#ffffff', '#dbe6ff', '#aab1bd'], speed: 0.1, up: 0.32, spread: 0.04, life: 1.05, size: 0.055, gravity: -0.06, drag: 0.6,
      });
    }
  }, { phase: 3.4 });
  return group;
}

/* -------------------------------------------------- Steam 全游戏库畅玩卡 */

export function buildSteamCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#08192e');
    g.addColorStop(0.5, '#123a63');
    g.addColorStop(1, '#1a5a92');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(230, 250, 20, 230, 250, 500);
    rg.addColorStop(0, 'rgba(74,168,255,0.5)');
    rg.addColorStop(1, 'rgba(74,168,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // diagonal speed lines
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      ctx.save();
      ctx.translate(120 + i * 110, 0);
      ctx.rotate(-0.5);
      ctx.fillRect(0, -200, 26, 1300);
      ctx.restore();
    }
    ctx.restore();
    // emblem: piston link
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(204, 244, 112, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(178, 286);
    ctx.lineTo(274, 178);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(178, 286, 30, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#123a63';
    ctx.beginPath();
    ctx.arc(178, 286, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(274, 178, 40, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#123a63';
    ctx.beginPath();
    ctx.arc(274, 178, 17, 0, TAU);
    ctx.fill();
    // typography
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(190,225,255,0.9)';
    ctx.font = 'bold 28px Arial, sans-serif';
    spaced(ctx, 'VALVE · PC', 356, 112, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 160px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('STEAM', 350, 236);
    const stTitle = t('全游戏库畅玩卡', 'Full Library Pass');
    fitFont(ctx, stTitle, 48, 'bold', sansFont, 600);
    ctx.fillText(stTitle, 356, 350);
    ctx.fillStyle = 'rgba(178,218,250,0.92)';
    ctx.font = 'bold 26px Arial, sans-serif';
    spaced(ctx, '3000+ GAMES · FULL LIBRARY', 358, 398, 4);
    const pg = ctx.createLinearGradient(356, 0, 826, 0);
    pg.addColorStop(0, '#2f8fe6');
    pg.addColorStop(1, '#4ab6ff');
    roundRect(ctx, 356, 440, 462, 64, 32, pg);
    ctx.fillStyle = '#ffffff';
    const stPill = t('一个账号 · 整个游戏库', 'One account · Every game');
    fitFont(ctx, stPill, 32, 'bold', sansFont, 420);
    ctx.textAlign = 'center';
    ctx.fillText(stPill, 587, 473);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0x12365c, metalness: 0.66, roughness: 0.32, clearcoat: 0.65 },
    haloColor: '#4aa8ff',
    frontTex,
    back: { bg1: '#13406c', bg2: '#071a30', accent: '#7cc4ff' },
  });
  const { group, card, goldMat } = sk;
  addContactless(card, goldMat);

  // orbiting game tokens around the card edges
  const orb = new THREE.Group();
  orb.position.set(0, 0, 0.075);
  card.add(orb);
  const tokens = [];
  const addToken = (obj, a0) => {
    const h = new THREE.Group();
    h.add(obj);
    orb.add(h);
    tokens.push({ h, a0 });
  };

  // die
  const dieMat = std({ color: 0xf6f7f9, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.9, emissive: 0x333640, emissiveIntensity: 0.2 });
  const pipMat = std({ color: 0x1a1c22, roughness: 0.4, metalness: 0.1 });
  const die = new THREE.Group();
  die.add(mk(rbox(0.062, 0.062, 0.062, 0.012, 3), dieMat, {}));
  for (const [px, py, pz] of [[-0.015, 0.015, 0.031], [0, 0, 0.031], [0.015, -0.015, 0.031], [-0.015, 0.015, -0.031], [0.015, -0.015, -0.031], [0.031, 0.015, 0], [0.031, -0.015, 0], [0, 0.031, 0.015], [0, -0.031, -0.015]]) {
    die.add(mk(sph(0.0065, 8, 6), pipMat, { x: px, y: py, z: pz, cast: false }));
  }
  addToken(die, 0);

  // gold trophy
  const trophyGold = std({ color: 0xffcf5a, metalness: 1, roughness: 0.2, envMapIntensity: 1.8, emissive: 0x4a2c00, emissiveIntensity: 0.35 });
  const trophy = new THREE.Group();
  trophy.add(mk(cyl(0.03, 0.032, 0.01, 16), trophyGold, { y: -0.045 }));
  trophy.add(mk(cyl(0.007, 0.01, 0.025, 12), trophyGold, { y: -0.028 }));
  const bowlPts = [[0.0, 0.0], [0.016, 0.003], [0.032, 0.018], [0.04, 0.05], [0.036, 0.05], [0.03, 0.022], [0.014, 0.009], [0.0, 0.007]];
  const bowlGeo = new THREE.BufferGeometry();
  {
    const seg = 20;
    const pos = [];
    const idx = [];
    for (let i = 0; i < bowlPts.length; i++) {
      const [r, y] = bowlPts[i];
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TAU;
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      }
    }
    const row = seg + 1;
    for (let i = 0; i < bowlPts.length - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = i * row + j;
        const b = a + row;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    bowlGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bowlGeo.setIndex(idx);
    bowlGeo.computeVertexNormals();
  }
  trophy.add(mk(bowlGeo, trophyGold, { y: -0.012 }));
  for (const sx of [-1, 1]) trophy.add(mk(torus(0.016, 0.0045, 6, 16), trophyGold, { x: sx * 0.048, y: 0.016 }));
  addToken(trophy, Math.PI * 0.5);

  // pixel heart
  const heartMat = phys({ color: 0xff4a6a, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.0, emissive: 0x7a1028, emissiveIntensity: 0.45 });
  const heart = mk(extrudeCentered(heartShape(0.036), 0.018, 0.005), heartMat, {});
  addToken(heart, Math.PI);

  // star coin
  const coinGold = std({ color: 0xf6c24e, metalness: 1, roughness: 0.24, envMapIntensity: 1.7, emissive: 0x4a2c00, emissiveIntensity: 0.3 });
  const coin = new THREE.Group();
  coin.add(mk(cyl(0.04, 0.04, 0.014, 24), coinGold, { rx: Math.PI / 2 }));
  coin.add(mk(extrudeCentered(star5Shape(0.024), 0.005, 0.002), std({ color: 0xffe08a, metalness: 1, roughness: 0.18, envMapIntensity: 1.9, emissive: 0x6a4200, emissiveIntensity: 0.45 }), { z: 0.011 }));
  addToken(coin, Math.PI * 1.5);

  const glow = glowSprite('#4ab6ff', 0.5, 0.2);
  glow.position.set(0, 0, 0.06);
  card.add(glow);

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    for (const tk of tokens) {
      const a = t * 0.5 + tk.a0;
      tk.h.position.set(Math.cos(a) * 0.365, Math.sin(a) * 0.295, Math.sin(a * 2 + tk.a0) * 0.02);
      tk.h.rotation.y = t * 1.3;
      tk.h.rotation.x = t * 0.6;
    }
    glow.material.opacity = 0.14 + 0.1 * Math.sin(t * 2.2);
    acc += dt;
    if (acc > 0.2) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.64, -0.22 + Math.random() * 0.46, 0.1, {
        count: 1, colors: ['#4ab6ff', '#bfe4ff', '#ffffff'], speed: 0.12, up: 0.4, spread: 0.05, life: 0.95, size: 0.06, gravity: -0.08, drag: 0.6,
      });
    }
  }, { phase: 4.5 });
  return group;
}

/* -------------------------------------------------- 全球头等舱无限飞黑卡 */

export function buildBlackCard() {
  const frontTex = tex(1024, 650, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipArt(ctx, w, h);
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(0, 0, w, h);
    // carbon weave
    for (let yi = 0; yi < 48; yi++) {
      for (let xi = 0; xi < 74; xi++) {
        const on = (xi + yi) % 2 === 0;
        ctx.fillStyle = on ? 'rgba(255,255,255,0.038)' : 'rgba(255,255,255,0.012)';
        ctx.fillRect(xi * 14, yi * 14, 14, 14);
      }
    }
    const rg = ctx.createRadialGradient(170, 140, 10, 170, 140, 540);
    rg.addColorStop(0, 'rgba(255,215,130,0.17)');
    rg.addColorStop(1, 'rgba(255,215,130,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // gold gradient palette
    const gg = ctx.createLinearGradient(60, 60, 900, 600);
    gg.addColorStop(0, '#f9e7ad');
    gg.addColorStop(0.45, '#d9a94e');
    gg.addColorStop(1, '#a8782a');
    // double border
    ctx.strokeStyle = gg;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(26, 26, w - 52, h - 52, 22);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,169,78,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 40, w - 80, h - 80, 16);
    ctx.stroke();
    // globe emblem
    const gx = 200;
    const gy = 240;
    const gr = 88;
    ctx.strokeStyle = gg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr, gr * 0.36, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr * 0.36, gr, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr * 0.74, gr, 0, 0, TAU);
    ctx.stroke();
    // dotted flight path
    ctx.save();
    ctx.setLineDash([6, 9]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(249,231,173,0.85)';
    ctx.beginPath();
    ctx.moveTo(gx - 62, gy + 64);
    ctx.quadraticCurveTo(gx + 52, gy + 46, gx + 92, gy - 68);
    ctx.stroke();
    ctx.restore();
    // jet silhouette at the end of the path
    ctx.save();
    ctx.translate(gx + 104, gy - 88);
    ctx.rotate(-0.66);
    ctx.fillStyle = '#f9e7ad';
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(6, -7);
    ctx.lineTo(-10, -26);
    ctx.lineTo(-18, -26);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-26, -6);
    ctx.lineTo(-36, -16);
    ctx.lineTo(-42, -16);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-42, 16);
    ctx.lineTo(-36, 16);
    ctx.lineTo(-26, 6);
    ctx.lineTo(-10, 7);
    ctx.lineTo(-18, 26);
    ctx.lineTo(-10, 26);
    ctx.lineTo(6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // typography
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9a94e';
    ctx.font = 'bold 26px Arial, sans-serif';
    spaced(ctx, 'UNWRAP · BLACK', 352, 96, 8);
    ctx.fillStyle = gg;
    ctx.font = '900 84px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('FIRST CLASS', 346, 186);
    ctx.font = '900 110px Georgia, "Times New Roman", serif';
    ctx.fillText('∞', 348, 284);
    ctx.fillStyle = '#f3e6c4';
    const bcTitle = t('全球头等舱 · 无限飞', 'Unlimited First Class');
    fitFont(ctx, bcTitle, 50, 'bold', sansFont, 520);
    ctx.fillText(bcTitle, 452, 284);
    ctx.fillStyle = '#b99a5a';
    ctx.font = 'bold 26px Arial, sans-serif';
    spaced(ctx, 'GLOBAL FIRST-CLASS · UNLIMITED', 356, 352, 4);
    roundRect(ctx, 356, 428, 470, 66, 33, 'rgba(217,169,78,0.08)', gg, 3);
    ctx.fillStyle = '#f3e6c4';
    const bcPill = t('刷卡即登机 · 里程焦虑清零', 'Swipe to board · Zero mileage anxiety');
    fitFont(ctx, bcPill, 32, 'bold', sansFont, 430);
    ctx.textAlign = 'center';
    ctx.fillText(bcPill, 591, 462);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(217,169,78,0.75)';
    ctx.font = 'bold 22px "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText('No. 001 / 055', w - 64, h - 66);
    ctx.restore();
  });

  const sk = cardSkeleton({
    body: { color: 0x101013, metalness: 0.55, roughness: 0.36, clearcoat: 0.7 },
    haloColor: '#ffd27a',
    frontTex,
    back: { bg1: '#1c1a16', bg2: '#070707', accent: '#f3cd7a' },
  });
  const { group, card } = sk;

  // gold jet circling the card perimeter
  const jetGold = std({ color: 0xf7d98a, metalness: 1, roughness: 0.18, envMapIntensity: 2.0, emissive: 0x4a2c00, emissiveIntensity: 0.4 });
  const cap = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 4, seg);
  const jet = new THREE.Group();
  jet.add(mk(cap(0.011, 0.062, 10), jetGold, { rz: Math.PI / 2 }));
  jet.add(mk(rbox(0.028, 0.004, 0.115, 0.004, 2), jetGold, { x: -0.004 }));
  jet.add(mk(rbox(0.014, 0.004, 0.05, 0.003, 1), jetGold, { x: -0.045 }));
  jet.add(mk(rbox(0.018, 0.028, 0.004, 0.003, 1), jetGold, { x: -0.048, y: 0.013 }));
  jet.scale.setScalar(1.05);
  const jetPivot = new THREE.Group();
  jetPivot.add(jet);
  card.add(jetPivot);

  // warm gold glows + sparkles
  const glows = [];
  for (const [x, y, size] of [[-0.3, 0.18, 0.36], [0.3, -0.17, 0.32]]) {
    const s = glowSprite('#ffd27a', size, 0.24);
    s.position.set(x, y, 0.05);
    card.add(s);
    glows.push(s);
  }
  const twinkles = [];
  for (const [x, y, size] of [[0.34, 0.2, 0.06], [-0.36, -0.12, 0.05], [0.12, 0.225, 0.045]]) {
    const s = glowSprite('#fff0c4', size, 0.7);
    s.position.set(x, y, 0.055);
    card.add(s);
    twinkles.push({ s, size, ph: x * 11 + y * 9 });
  }

  let acc = 0;
  finishCard(group, card, sk.haloColor, (dt, t, env) => {
    const a = t * 0.55 + 0.7;
    jetPivot.position.set(Math.cos(a) * 0.405, Math.sin(a) * 0.272, 0.075 + Math.sin(a * 2) * 0.012);
    jetPivot.rotation.z = Math.atan2(0.272 * Math.cos(a), -0.405 * Math.sin(a));
    jetPivot.rotation.x = 0.25;
    glows.forEach((s, i) => {
      s.material.opacity = 0.16 + 0.12 * Math.sin(t * 2.0 + i * 2.4);
    });
    for (const w of twinkles) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.7 + w.ph);
      w.s.material.opacity = 0.3 + 0.6 * k;
      w.s.scale.setScalar(w.size * (0.7 + 0.6 * k));
    }
    acc += dt;
    if (acc > 0.24) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.66, -0.22 + Math.random() * 0.46, 0.1, {
        count: 1, colors: ['#ffd27a', '#fff0c4', '#d9a94e'], speed: 0.1, up: 0.34, spread: 0.04, life: 1.1, size: 0.06, gravity: -0.08, drag: 0.6,
      });
    }
  }, { phase: 5.2 });
  return group;
}
