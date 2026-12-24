// HIDDEN 隐藏款 — Starship catch, 10 BTC cold wallet, 24K golden poop,
// plus two upcoming-model app-icon easter eggs: Grok 4.8 and Neon 2.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import {
  MAT,
  TAU,
  basic,
  createSteam,
  cyl,
  emitLocal,
  glowSprite,
  halo,
  lathe,
  mk,
  noiseTex,
  phys,
  rbox,
  seeded,
  sph,
  std,
  sweep,
  tex,
  torus,
} from './materials.js';
import { t, sansFont } from '../i18n.js';

/* -------------------------------------------------- SpaceX 星舰飞船（Block 3 飞船本体，现成模型） */

const STARSHIP_HEIGHT_M = 53.1; // Block 3 飞船真实高度（米）
const STARSHIP_TARGET_H = 1.24; // 礼盒中的本地高度

export function buildStarship(assets) {
  const group = new THREE.Group();
  const ship = new THREE.Group();
  group.add(ship);

  const src = assets && assets.gifts && assets.gifts.starshipShip;
  if (src) {
    // 现成模型：Clarence365「SpaceX Starship Block 3」（CC BY 4.0，经 uchusen-rockets 精简并拆出飞船）
    const model = cloneSkinned(src);
    const tuned = new Set();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || tuned.has(m)) continue;
        tuned.add(m);
        if (/steel/i.test(m.name)) m.envMapIntensity = 1.5;
        else if (/engine-metal/i.test(m.name)) m.envMapIntensity = 1.2;
        else if (/tile/i.test(m.name)) m.envMapIntensity = 0.85;
      }
    });
    const S = STARSHIP_TARGET_H / STARSHIP_HEIGHT_M;
    model.scale.setScalar(S);
    model.position.set(0, -STARSHIP_TARGET_H / 2, 0);
    ship.add(model);
    // 黑瓦隔热面朝左前方，不锈钢一侧朝右前方（模型自身黑瓦中心在方位角 +35°）
    ship.rotation.y = -2.18;
  } else {
    // 应急占位：模型资源缺失时仍显示一枚不锈钢飞船
    const steel = std({ color: 0xdde3e8, metalness: 1, roughness: 0.16, envMapIntensity: 1.7 });
    const hull = mk(cyl(0.105, 0.105, 0.86, 28), steel, { y: -0.25 });
    const nose = mk(
      lathe(
        [
          [0.0001, 0.46],
          [0.05, 0.36],
          [0.085, 0.24],
          [0.1, 0.12],
          [0.105, 0.0],
        ],
        28,
      ),
      steel,
      { y: 0.18 },
    );
    ship.add(hull, nose);
  }

  // --- 6 台猛禽发动机的蓝色尾焰
  const baseY = -STARSHIP_TARGET_H / 2;
  const flameY = baseY + 0.008;
  const flamePts = [
    [0.001, -0.32],
    [0.018, -0.25],
    [0.044, -0.17],
    [0.074, -0.095],
    [0.094, -0.04],
    [0.102, 0.0],
  ];
  const flameMat = basic({ color: 0x3f9bff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const flame = mk(lathe(flamePts, 28), flameMat, { y: flameY });
  group.add(flame);
  const midPts = [
    [0.0008, -0.245],
    [0.016, -0.19],
    [0.038, -0.128],
    [0.064, -0.062],
    [0.078, -0.016],
    [0.083, 0.0],
  ];
  const midMat = basic({ color: 0x8fd0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const midFlame = mk(lathe(midPts, 24), midMat, { y: flameY });
  group.add(midFlame);
  const corePts = [
    [0.0008, -0.155],
    [0.013, -0.11],
    [0.03, -0.064],
    [0.05, -0.024],
    [0.06, 0.004],
  ];
  const coreMat = basic({ color: 0xeef7ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const core = mk(lathe(corePts, 20), coreMat, { y: flameY });
  group.add(core);
  const flameGlow = glowSprite('#4f9fff', 0.95, 0.55);
  flameGlow.position.set(0, flameY - 0.17, 0);
  group.add(flameGlow);
  const flameGlow2 = glowSprite('#a8d8ff', 0.56, 0.62);
  flameGlow2.position.set(0, flameY - 0.03, 0);
  group.add(flameGlow2);
  const flameGlow3 = glowSprite('#ffffff', 0.3, 0.55);
  flameGlow3.position.set(0, baseY, 0);
  group.add(flameGlow3);

  const blueHalo = halo('#5fa8ff', 1.5, 0.22);
  blueHalo.position.set(0, -0.04, -0.35);
  group.add(blueHalo);

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    const f = 1 + Math.sin(t * 43) * 0.08 + Math.sin(t * 27 + 1.3) * 0.05;
    flame.scale.set(1 + Math.sin(t * 31) * 0.05, f, 1 + Math.cos(t * 37) * 0.05);
    midFlame.scale.set(1 + Math.sin(t * 35 + 0.5) * 0.06, 1 + Math.sin(t * 47) * 0.07, 1 + Math.cos(t * 33 + 0.4) * 0.06);
    core.scale.set(1 + Math.sin(t * 39 + 0.7) * 0.08, 1 + Math.sin(t * 51) * 0.09, 1 + Math.cos(t * 33) * 0.08);
    flameMat.opacity = 0.44 + 0.12 * Math.sin(t * 47);
    midMat.opacity = 0.48 + 0.14 * Math.sin(t * 41 + 1.1);
    coreMat.opacity = 0.78 + 0.16 * Math.sin(t * 53 + 0.5);
    flameGlow.material.opacity = 0.42 + 0.16 * Math.sin(t * 41);
    flameGlow2.material.opacity = 0.5 + 0.2 * Math.sin(t * 49 + 0.8);
    flameGlow3.material.opacity = 0.45 + 0.18 * Math.sin(t * 57 + 0.3);
    blueHalo.material.opacity = 0.18 + 0.06 * Math.sin(t * 2.1);

    if (env && env.sparkles) {
      emitAcc += dt;
      const stepS = 0.05;
      while (emitAcc > stepS) {
        emitAcc -= stepS;
        const a = Math.random() * TAU;
        const rr = Math.random() * 0.09;
        emitLocal(env, group, Math.cos(a) * rr, baseY - 0.04 - Math.random() * 0.12, Math.sin(a) * rr, {
          count: 1,
          colors: ['#7fc4ff', '#bfe4ff', '#4f9dff', '#ffffff'],
          speed: 0.22,
          up: 0.1,
          spread: 0.14,
          life: 0.9,
          size: 0.12,
          gravity: 0.85,
          drag: 0.15,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- 10 BTC 硬件冷钱包 */

export function buildWallet() {
  const group = new THREE.Group();

  const bodyMat = std({
    color: 0x191a1e,
    metalness: 0.85,
    roughness: 0.4,
    roughnessMap: noiseTex(128, 0.55, 0.28, 31, { repeat: [2, 3] }),
    envMapIntensity: 0.95,
  });
  const edgeMat = std({ color: 0x34373e, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.15 });
  const keyMat = std({ color: 0x2b2e35, metalness: 0.88, roughness: 0.34, envMapIntensity: 1.1 });
  const screwMat = std({ color: 0x6a6f78, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 });

  // body
  group.add(mk(rbox(0.34, 0.62, 0.052, 0.05, 4), bodyMat, {}));
  // raised titanium bezel around the front face (frame)
  group.add(mk(rbox(0.31, 0.59, 0.014, 0.04, 3), edgeMat, { z: 0.022 }));
  group.add(mk(rbox(0.296, 0.576, 0.014, 0.036, 3), bodyMat, { z: 0.026 }));

  // glowing OLED screen
  const screenTex = tex(640, 340, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#03120c');
    bg.addColorStop(0.5, '#051a12');
    bg.addColorStop(1, '#020c08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // subtle scan grid
    ctx.strokeStyle = 'rgba(90,255,170,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // frame
    ctx.strokeStyle = 'rgba(110,255,180,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // header
    ctx.fillStyle = '#6dffb4';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('COLD VAULT', 34, 44);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#40c98a';
    ctx.fillText('OFFLINE ●', w - 34, 44);
    // divider
    ctx.strokeStyle = 'rgba(90,255,170,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 68);
    ctx.lineTo(w - 32, 68);
    ctx.stroke();
    // main balance
    ctx.textAlign = 'center';
    ctx.shadowColor = '#58ffb0';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#d6ffe9';
    ctx.font = '900 106px "Courier New", monospace';
    ctx.fillText('10.00', w / 2 - 46, 162);
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ffb13d';
    ctx.fillStyle = '#ffb13d';
    ctx.font = '900 58px Arial, sans-serif';
    ctx.fillText('BTC', w / 2 + 170, 172);
    ctx.shadowBlur = 0;
    // fiat
    ctx.fillStyle = '#8fe9c2';
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText('≈ $ 1,024,000.00', w / 2, 244);
    // footer bar
    ctx.fillStyle = 'rgba(110,255,180,0.14)';
    ctx.beginPath();
    ctx.roundRect(32, 276, w - 64, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#6dffb4';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('ADDRESS  bc1q…x7k2  ·  VERIFIED', w / 2, 295);
  });
  const screenMat = basic({ map: screenTex, toneMapped: false });
  group.add(mk(rbox(0.24, 0.132, 0.008, 0.02, 3), basic({ color: 0x010604 }), { y: 0.115, z: 0.03, cast: false }));
  group.add(mk(rbox(0.232, 0.124, 0.004, 0.018, 3), screenMat, { y: 0.115, z: 0.0345, cast: false }));
  const screenGlow = glowSprite('#58ffb0', 0.55, 0.22);
  screenGlow.position.set(0, 0.115, 0.1);
  group.add(screenGlow);

  // brand engraving above screen
  const brandTex = tex(512, 56, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(200,208,218,0.9)';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('T I T A N   V A U L T', w / 2, h / 2 + 2);
    ctx.fillStyle = 'rgba(255,178,64,0.95)';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('₿', 22, h / 2 + 2);
    ctx.textAlign = 'right';
    ctx.fillText('10', w - 22, h / 2 + 2);
  });
  group.add(mk(new THREE.PlaneGeometry(0.22, 0.024), basic({ map: brandTex, transparent: true, depthWrite: false }), { y: 0.208, z: 0.0342, cast: false }));

  // corner screws
  const screwSlot = rbox(0.014, 0.003, 0.002, 0.001, 1);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      group.add(mk(cyl(0.0105, 0.0105, 0.006, 12), screwMat, { x: sx * 0.134, y: sy * 0.262, z: 0.033, rx: Math.PI / 2, cast: false }));
      group.add(mk(screwSlot, basic({ color: 0x0b0c0e }), { x: sx * 0.134, y: sy * 0.262, z: 0.0365, rz: sx * sy * 0.7, cast: false }));
    }
  }

  // keypad 3 × 4
  const keyGeo = rbox(0.05, 0.038, 0.012, 0.009, 2);
  const keyCols = [-0.086, 0, 0.086];
  const keyRows = [0.012, -0.04, -0.092, -0.144];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      group.add(mk(keyGeo, keyMat, { x: keyCols[c], y: keyRows[r], z: 0.029 }));
    }
  }
  // status LEDs on confirm / cancel keys
  const ledOk = basic({ color: 0x6dffb4, toneMapped: false });
  const ledNo = basic({ color: 0xff5566, toneMapped: false });
  group.add(mk(cyl(0.0055, 0.0055, 0.004, 10), ledOk, { x: 0.086, y: keyRows[3], z: 0.036, rx: Math.PI / 2, cast: false }));
  group.add(mk(cyl(0.0055, 0.0055, 0.004, 10), ledNo, { x: -0.086, y: keyRows[3], z: 0.036, rx: Math.PI / 2, cast: false }));

  // orange bitcoin emblem at the bottom
  const btcTex = tex(160, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f7931a';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 66, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₿', w / 2, h / 2 + 4);
  });
  group.add(mk(new THREE.CircleGeometry(0.04, 28), basic({ map: btcTex, transparent: true, depthWrite: false }), { y: -0.222, z: 0.0338, cast: false }));

  // top USB-C port
  group.add(mk(rbox(0.06, 0.012, 0.012, 0.004, 1), basic({ color: 0x020203 }), { y: 0.31, z: 0, cast: false }));

  // aurora glows orbiting behind
  const auroraG = glowSprite('#4dff9e', 0.62, 0.36);
  const auroraP = glowSprite('#a86bff', 0.62, 0.36);
  group.add(auroraG, auroraP);
  const haloGlow = glowSprite('#4fe39a', 1.15, 0.2);
  haloGlow.position.set(0, 0, -0.35);
  group.add(haloGlow);

  group.rotation.y = -0.34;
  group.rotation.x = 0.02;
  group.position.y = 0.01;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    const k = 0.93 + 0.07 * Math.sin(t * 2.6 + 0.6);
    screenMat.color.setScalar(k);
    screenGlow.material.opacity = 0.16 + 0.08 * Math.sin(t * 2.6 + 0.6);

    // orbiting aurora ribbons
    const a = t * 1.25;
    auroraG.position.set(Math.cos(a) * 0.34, Math.sin(a * 1.6) * 0.2 + 0.04, -0.08 + Math.sin(a) * 0.1);
    auroraP.position.set(Math.cos(a + Math.PI) * 0.34, Math.sin(a * 1.6 + 2.1) * 0.2 - 0.04, -0.08 + Math.sin(a + Math.PI) * 0.1);
    auroraG.material.opacity = 0.28 + 0.12 * Math.sin(t * 3.1);
    auroraP.material.opacity = 0.26 + 0.12 * Math.sin(t * 3.1 + 1.8);
    const ledPulse = 0.55 + 0.45 * Math.sin(t * 4.4);
    ledOk.color.setRGB(0.43 * ledPulse, ledPulse, 0.7 * ledPulse);

    if (env && env.sparkles) {
      emitAcc += dt;
      const step = 0.03;
      while (emitAcc > step) {
        emitAcc -= step;
        const ang = a * 1.5 + Math.random() * 0.5;
        const rr = 0.3 + Math.random() * 0.1;
        const col = Math.random() < 0.5 ? ['#5dffb0', '#b8ffd9', '#2fe08a'] : ['#b07dff', '#d9b8ff', '#7a4dff', '#5dffb0'];
        emitLocal(env, group, Math.cos(ang) * rr, Math.sin(ang * 1.4) * 0.3 + (Math.random() - 0.5) * 0.14, Math.sin(ang) * rr * 0.55 - 0.02, {
          count: 1,
          colors: col,
          speed: 0.14,
          up: 0.42,
          spread: 0.05,
          life: 1.2,
          size: 0.13,
          gravity: -0.12,
          drag: 0.3,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- 24K 黄金热翔 */

export function buildGoldenPoop() {
  const group = new THREE.Group();
  const rising = new THREE.Group();
  group.add(rising);

  const mirrorGold = std({
    color: 0xffc53a,
    metalness: 1,
    roughness: 0.04,
    envMapIntensity: 2.1,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x2e1a00),
    emissiveIntensity: 0.9,
  });
  const crownGold = std({ color: 0xffd456, metalness: 1, roughness: 0.1, envMapIntensity: 1.8 });
  const crownGoldDS = std({ color: 0xffd456, metalness: 1, roughness: 0.1, envMapIntensity: 1.8, side: THREE.DoubleSide });

  // --- base blob (soft-serve foot)
  rising.add(mk(sph(0.2, 36, 20), mirrorGold, { y: -0.255, sx: 1.24, sy: 0.44, sz: 1.24 }));

  // --- spiral swirl (3 stacked coils + curled tip)
  const pts = [];
  const COILS = 2.6;
  const STEPS = 46;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const ang = -Math.PI / 2 + t * TAU * COILS;
    const R = 0.158 * Math.pow(1 - t, 0.85) + 0.022;
    const y = -0.225 + t * 0.455 + Math.pow(t, 3) * 0.03;
    pts.push(new THREE.Vector3(Math.cos(ang) * R, y, Math.sin(ang) * R));
  }
  // curled tip rising from the centre
  pts.push(new THREE.Vector3(0.012, 0.285, -0.012));
  pts.push(new THREE.Vector3(0.005, 0.312, -0.006));
  pts.push(new THREE.Vector3(0.0, 0.332, 0.0));
  const swirlGeo = sweep(pts, (t) => {
    if (t < 0.86) return 0.094 * Math.pow(1 - t * 0.72, 0.9) + 0.006;
    const u = (t - 0.86) / 0.14;
    return 0.094 * Math.pow(1 - 0.86 * 0.72, 0.9) * (1 - u) + 0.002;
  }, { tubular: 150, radial: 20, tension: 0.5 });
  rising.add(mk(swirlGeo, mirrorGold, {}));

  // --- mini crown perched on the peak
  const crown = new THREE.Group();
  crown.position.set(0, 0.352, 0);
  crown.rotation.set(0.1, 0, -0.18);
  rising.add(crown);
  crown.add(mk(cyl(0.062, 0.068, 0.034, 28, true), crownGoldDS, {}));
  crown.add(mk(torus(0.068, 0.009, 8, 28), crownGold, { y: -0.016 }));
  crown.add(mk(torus(0.062, 0.007, 8, 28), crownGold, { y: 0.016 }));
  const gemCols = ['#ff3b5c', '#3b8bff', '#3bff8f', '#ff3b5c', '#3b8bff'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 2;
    const px = Math.cos(a) * 0.06;
    const pz = Math.sin(a) * 0.06;
    crown.add(mk(cyl(0.002, 0.018, 0.058, 10), crownGoldDS, { x: px, y: 0.046, z: pz }));
    crown.add(mk(sph(0.0125, 12, 10), crownGold, { x: px, y: 0.08, z: pz }));
    // gem between this point and the next
    const am = a + TAU / 10;
    const gem = basic({ color: gemCols[i], toneMapped: false });
    crown.add(mk(sph(0.011, 12, 10), gem, { x: Math.cos(am) * 0.067, y: 0.0, z: Math.sin(am) * 0.067, cast: false }));
  }
  // center jewel
  crown.add(mk(sph(0.014, 12, 10), basic({ color: '#ff3b5c', toneMapped: false }), { x: 0, y: 0.002, z: 0.068, cast: false }));

  // --- steam wisps (袅袅热气)
  const steam = createSteam({
    count: 8,
    color: '#fff1d2',
    x: 0,
    y: 0.26,
    z: 0.02,
    spread: 0.24,
    rise: 0.52,
    size: 0.2,
    grow: 1.55,
    opacity: 0.26,
    duration: 2.7,
    sway: 0.065,
  });
  rising.add(steam.group);

  // --- two orbiting particle flies
  const flies = [];
  for (let i = 0; i < 2; i++) {
    const fly = new THREE.Group();
    const bodyMat = std({ color: 0x141518, metalness: 0.55, roughness: 0.35, envMapIntensity: 1.1, emissive: new THREE.Color(0x30240a), emissiveIntensity: 0.7 });
    fly.add(mk(sph(0.017, 12, 10), bodyMat, { sz: 1.25 }));
    fly.add(mk(sph(0.011, 10, 8), bodyMat, { z: 0.02, y: 0.002 }));
    const wingMat = basic({ color: 0xe6f3ff, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
    // wing extends along +x from the pivot; the left one is mirrored
    const wingGeo = new THREE.CircleGeometry(0.024, 10);
    wingGeo.scale(1, 0.44, 1);
    wingGeo.translate(0.018, 0, 0);
    const pivotR = new THREE.Group();
    pivotR.position.set(0.01, 0.008, 0.0);
    pivotR.add(mk(wingGeo, wingMat, { rx: -Math.PI / 2, cast: false }));
    const pivotL = new THREE.Group();
    pivotL.position.set(-0.01, 0.008, 0.0);
    pivotL.add(mk(wingGeo, wingMat, { rx: -Math.PI / 2, sx: -1, cast: false }));
    fly.add(pivotL, pivotR);
    rising.add(fly);
    flies.push({ fly, pivotL, pivotR, R: 0.27 + i * 0.055, phase: i * Math.PI + 0.4, dir: i === 0 ? 1 : -1, speed: 2.1 + i * 0.5, h: 0.17 + i * 0.07 });
  }

  // gold halo
  const haloGlow = glowSprite('#ffd24a', 1.45, 0.32);
  haloGlow.position.set(0, 0.0, -0.35);
  group.add(haloGlow);

  rising.visible = false;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    const DELAY = 0.62;
    const RISE = 0.55;
    if (t < DELAY) {
      rising.visible = false;
      return;
    }
    rising.visible = true;
    const u = Math.min(1, (t - DELAY) / RISE);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const e = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    rising.position.y = -0.62 * (1 - e);
    rising.scale.setScalar(0.55 + 0.45 * e);
    rising.rotation.y += dt * 0.55;
    haloGlow.material.opacity = (0.26 + 0.1 * Math.sin(t * 2.4)) * Math.min(1, u * 2);

    steam.update(dt, t - DELAY);
    for (const f of flies) {
      const a = f.phase + f.dir * (t - DELAY) * f.speed;
      f.fly.position.set(Math.cos(a) * f.R, f.h + Math.sin(a * 2.3 + f.phase) * 0.075, Math.sin(a) * f.R * 0.85);
      f.fly.rotation.y = f.dir > 0 ? -a : -a + Math.PI;
      f.fly.rotation.z = Math.sin(a * 2.3 + f.phase) * 0.25;
      const flap = 0.25 + Math.sin(t * 78 + f.phase) * 0.85;
      f.pivotR.rotation.z = -flap;
      f.pivotL.rotation.z = flap;
    }

    if (env && env.sparkles) {
      emitAcc += dt;
      const step = 0.055;
      while (emitAcc > step) {
        emitAcc -= step;
        const a = Math.random() * TAU;
        const rr = 0.12 + Math.random() * 0.26;
        emitLocal(env, rising, Math.cos(a) * rr, -0.1 + Math.random() * 0.45, Math.sin(a) * rr, {
          count: 1,
          colors: ['#ffe27a', '#fff6cf', '#ffc233', '#ffffff', '#ffd76a'],
          speed: 0.18,
          up: 0.62,
          spread: 0.07,
          life: 1.2,
          size: 0.13,
          gravity: -0.35,
          drag: 0.35,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- 图标彩蛋：共享的小工具 */

// App-icon tile: an extruded rounded square. The ExtrudeGeometry caps sit at
// z = ±(depth / 2 + bevel) and are the shape contour inflated by `bevel`, so the
// outer silhouette is ICON_W + 2 * ICON_B wide and the printed art plane lines up
// with the cap just above z = ICON_ART_Z.
const ICON_W = 0.532;
const ICON_D = 0.05;
const ICON_B = 0.014;
const ICON_R = 0.128;
const ICON_ART = ICON_W * 0.992;
const ICON_ART_Z = ICON_D / 2 + ICON_B + 0.0012;
const ICON_CLIP_R = 246; // canvas corner radius matching ICON_R on a 1024 texture

function roundedRectShape(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function extrudeShape(shape, depth, bevel, bevelSegments = 3, curveSegments = 16) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function clipIcon(ctx, w, h) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, ICON_CLIP_R);
  ctx.clip();
}

function iconRoundRect(ctx, x, y, w, h, r, fill, stroke, lw = 1) {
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
function spacedText(ctx, text, x, y, gap = 4, align = 'center') {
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

/** 4-point Gemini-style sparkle silhouette. */
function sparkShape(R, pinch = 0.16) {
  const c = R * pinch;
  const s = new THREE.Shape();
  s.moveTo(0, R);
  s.quadraticCurveTo(c, c, R, 0);
  s.quadraticCurveTo(c, -c, 0, -R);
  s.quadraticCurveTo(-c, -c, -R, 0);
  s.quadraticCurveTo(-c, c, 0, R);
  return s;
}

/** Extruded sparkle with a bottom→top neon gradient baked into vertex colours. */
function gradientStar(R, depth, bevel, cBot, cMid, cTop) {
  const geo = extrudeShape(sparkShape(R), depth, bevel, 3, 20);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const a = new THREE.Color(cBot);
  const b = new THREE.Color(cMid);
  const c = new THREE.Color(cTop);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, (pos.getY(i) + R) / (2 * R)));
    if (k < 0.5) tmp.copy(a).lerp(b, k * 2);
    else tmp.copy(b).lerp(c, (k - 0.5) * 2);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

/* -------------------------------------------------- Grok 4.8 预告图标 */

export function buildGrok48() {
  const group = new THREE.Group();
  const icon = new THREE.Group();
  group.add(icon);

  // --- tile body
  const bodyMat = phys({
    color: 0x12141b,
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.3,
  });
  icon.add(mk(extrudeShape(roundedRectShape(ICON_W, ICON_W, ICON_R), ICON_D, ICON_B, 4, 18), bodyMat, {}));

  // --- front face: starfield, xAI, GROK wordmark
  const frontTex = tex(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipIcon(ctx, w, h);
    const g = ctx.createRadialGradient(512, 444, 30, 512, 440, 820);
    g.addColorStop(0, '#1d2233');
    g.addColorStop(0.55, '#0b0c12');
    g.addColorStop(1, '#040406');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // starfield
    const rnd = seeded(19);
    for (let i = 0; i < 210; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 0.7 + rnd() * 2.4;
      ctx.fillStyle = rnd() > 0.72 ? `rgba(190,210,255,${0.25 + rnd() * 0.65})` : `rgba(255,255,255,${0.25 + rnd() * 0.7})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    // cool glow under the floating chrome emblem
    const rg = ctx.createRadialGradient(512, 444, 20, 512, 444, 310);
    rg.addColorStop(0, 'rgba(138,160,255,0.30)');
    rg.addColorStop(1, 'rgba(138,160,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    const lg = ctx.createLinearGradient(0, 600, 0, 700);
    lg.addColorStop(0, 'rgba(120,140,255,0)');
    lg.addColorStop(0.5, 'rgba(120,140,255,0.14)');
    lg.addColorStop(1, 'rgba(120,140,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 600, w, 100);
    // top-left lab mark
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#aab1bd';
    ctx.font = 'bold 46px Arial, sans-serif';
    spacedText(ctx, 'xAI', 86, 98, 10, 'left');
    // GROK wordmark
    ctx.textAlign = 'center';
    const wg = ctx.createLinearGradient(0, 700, 0, 850);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(1, '#aeb8cc');
    ctx.fillStyle = wg;
    ctx.shadowColor = 'rgba(160,185,255,0.55)';
    ctx.shadowBlur = 30;
    ctx.font = '900 168px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('GROK', 512, 772);
    ctx.shadowBlur = 0;
    // footer caption
    ctx.fillStyle = 'rgba(186,196,216,0.84)';
    ctx.font = `bold 38px ${sansFont}`;
    spacedText(ctx, t('1.7 万亿参数 · RL 中', '1.7T PARAMS · RL'), 512, 918, 6, 'center');
    ctx.restore();
  });
  const frontMat = phys({
    map: frontTex,
    roughness: 0.3,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.95,
    emissive: 0xffffff,
    emissiveMap: frontTex,
    emissiveIntensity: 0.48,
    transparent: true,
    alphaTest: 0.02,
  });
  icon.add(mk(new THREE.PlaneGeometry(ICON_ART, ICON_ART), frontMat, { z: ICON_ART_Z, cast: false }));

  // --- back face: engraved ring mark + serial line (seen while the 3D preview spins)
  const backTex = tex(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipIcon(ctx, w, h);
    const g = ctx.createRadialGradient(512, 440, 40, 512, 512, 780);
    g.addColorStop(0, '#1a1d28');
    g.addColorStop(1, '#07080b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // fine engraved horizontal lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 2;
    for (let y = 8; y < h; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Grok ring + slash mark
    ctx.strokeStyle = '#f4f5f8';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(512, 430, 146, 0, TAU);
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0a0b0f';
    ctx.lineWidth = 76;
    ctx.beginPath();
    ctx.moveTo(406, 536);
    ctx.lineTo(618, 324);
    ctx.stroke();
    ctx.strokeStyle = '#f4f5f8';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(406, 536);
    ctx.lineTo(618, 324);
    ctx.stroke();
    // lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8ecf5';
    ctx.font = 'bold 40px Arial, sans-serif';
    spacedText(ctx, 'GROK 4.8 · TEASER ICON', 512, 714, 6, 'center');
    ctx.fillStyle = 'rgba(170,178,189,0.75)';
    ctx.font = `bold 30px ${sansFont}`;
    ctx.fillText(t('No. 2026 / 057 · 圣诞拆礼夜', 'No. 2026 / 057 · Unwrap the Magic'), 512, 786);
    ctx.restore();
  });
  const backMat = std({ map: backTex, roughness: 0.4, metalness: 0.35, envMapIntensity: 0.9, transparent: true, alphaTest: 0.02 });
  icon.add(mk(new THREE.PlaneGeometry(ICON_ART, ICON_ART), backMat, { z: -ICON_ART_Z, ry: Math.PI, cast: false }));

  // --- floating chrome Grok mark (ring with slashed cut)
  const chrome = std({ color: 0xf2f4f8, metalness: 1, roughness: 0.11, envMapIntensity: 2.2, emissive: 0x7a8496, emissiveIntensity: 0.35 });
  const mark = new THREE.Group();
  mark.add(mk(torus(0.072, 0.0135, 14, 60), chrome, {}));
  mark.add(mk(rbox(0.192, 0.021, 0.022, 0.009, 2), chrome, { rz: 0.78, z: 0.007 }));
  mark.position.set(0, 0.035, 0.1);
  icon.add(mark);

  const markGlow = glowSprite('#8ea6ff', 0.64, 0.34);
  markGlow.position.set(0, 0.035, 0.054);
  icon.add(markGlow);

  // --- floating chrome "4.8" update badge over the top-right corner
  const badge = new THREE.Group();
  const BW = 0.226;
  const BH = 0.096;
  const BB = 0.007;
  const badgeMat = phys({ color: 0xf4f6fb, metalness: 0.88, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 });
  badge.add(mk(extrudeShape(roundedRectShape(BW, BH, 0.03), 0.016, BB, 3, 12), badgeMat, {}));
  const badgeTex = tex(512, 216, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 68);
    ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#e7ecf6');
    g.addColorStop(1, '#b8c3d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0b0d13';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 132px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('4.8', w / 2, h / 2 + 6);
    ctx.restore();
  });
  const badgeFaceMat = std({
    map: badgeTex,
    roughness: 0.25,
    metalness: 0.2,
    envMapIntensity: 1.0,
    emissive: 0xffffff,
    emissiveMap: badgeTex,
    emissiveIntensity: 0.3,
    transparent: true,
    alphaTest: 0.02,
  });
  badge.add(mk(new THREE.PlaneGeometry(BW * 0.992, BH * 0.992), badgeFaceMat, { z: 0.016 / 2 + BB + 0.0012, cast: false }));
  badge.position.set(0.165, 0.175, 0.09);
  badge.rotation.z = -0.07;
  icon.add(badge);

  // twinkling stars over the background
  const twinkles = [];
  for (const [x, y, size, col] of [[-0.2, 0.2, 0.07, '#dbe6ff'], [0.02, 0.235, 0.055, '#ffffff'], [-0.21, -0.02, 0.055, '#dbe6ff'], [0.18, -0.06, 0.045, '#ffffff']]) {
    const s = glowSprite(col, size, 0.7);
    s.position.set(x, y, 0.056);
    icon.add(s);
    twinkles.push({ s, size, ph: x * 13 + y * 7 });
  }

  group.add(halo('#e8ecf5', 1.45, 0.24));
  const coolHalo = glowSprite('#6f7dff', 1.0, 0.16);
  coolHalo.position.set(0, 0.04, -0.3);
  group.add(coolHalo);

  icon.rotation.set(-0.05, -0.14, -0.02);
  group.rotation.y = -0.12;

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    icon.position.y = Math.sin(t * 1.7) * 0.016;
    icon.rotation.y = -0.14 + Math.sin(t * 0.9) * 0.055;
    icon.rotation.x = -0.05 + Math.sin(t * 1.3) * 0.025;
    icon.rotation.z = -0.02 + Math.sin(t * 1.1) * 0.015;
    mark.rotation.y = Math.sin(t * 1.25) * 0.42;
    mark.rotation.z = Math.sin(t * 0.8 + 0.4) * 0.12;
    mark.position.y = 0.035 + Math.sin(t * 2.1 + 0.3) * 0.011;
    badge.position.y = 0.175 + Math.sin(t * 2.3 + 0.8) * 0.011;
    badge.rotation.y = Math.sin(t * 1.1 + 0.2) * 0.2;
    badge.rotation.z = -0.07 + Math.sin(t * 1.6) * 0.04;
    frontMat.emissiveIntensity = 0.48 + 0.08 * Math.sin(t * 2.4);
    badgeFaceMat.emissiveIntensity = 0.28 + 0.08 * Math.sin(t * 2.9 + 1.1);
    markGlow.material.opacity = 0.24 + 0.12 * Math.sin(t * 2.7);
    coolHalo.material.opacity = 0.13 + 0.05 * Math.sin(t * 1.9 + 1.0);
    for (const w of twinkles) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.8 + w.ph);
      w.s.material.opacity = 0.3 + 0.6 * k;
      w.s.scale.setScalar(w.size * (0.7 + 0.6 * k));
    }
    if (env && env.sparkles) {
      acc += dt;
      if (acc > 0.22) {
        acc = 0;
        emitLocal(env, group, (Math.random() - 0.5) * 0.56, -0.2 + Math.random() * 0.42, 0.1, {
          count: 1,
          colors: ['#ffffff', '#dbe6ff', '#aab1bd', '#8ea6ff'],
          speed: 0.1,
          up: 0.34,
          spread: 0.04,
          life: 1.05,
          size: 0.06,
          gravity: -0.07,
          drag: 0.6,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- Neon 2 泄露图标 */

function drawSpark4(ctx, cx, cy, R) {
  const c = R * 0.16;
  ctx.beginPath();
  ctx.moveTo(cx, cy - R);
  ctx.quadraticCurveTo(cx + c, cy - c, cx + R, cy);
  ctx.quadraticCurveTo(cx + c, cy + c, cx, cy + R);
  ctx.quadraticCurveTo(cx - c, cy + c, cx - R, cy);
  ctx.quadraticCurveTo(cx - c, cy - c, cx, cy - R);
  ctx.closePath();
}

export function buildNeon2() {
  const group = new THREE.Group();
  const icon = new THREE.Group();
  group.add(icon);

  // --- tile body: deep violet glass-metal
  const bodyMat = phys({
    color: 0x0e0822,
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
    emissive: 0x160a33,
    emissiveIntensity: 0.6,
  });
  icon.add(mk(extrudeShape(roundedRectShape(ICON_W, ICON_W, ICON_R), ICON_D, ICON_B, 4, 18), bodyMat, {}));

  // --- front face: nebula grid, GEMINI 4 / LEAKED, neon border + NEON 2 title
  const frontTex = tex(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipIcon(ctx, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0c0524');
    g.addColorStop(0.5, '#150a38');
    g.addColorStop(1, '#070313');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // cyan / magenta nebula corners
    let r = ctx.createRadialGradient(190, 140, 10, 190, 140, 560);
    r.addColorStop(0, 'rgba(80,236,255,0.26)');
    r.addColorStop(1, 'rgba(80,236,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    r = ctx.createRadialGradient(860, 880, 10, 860, 880, 620);
    r.addColorStop(0, 'rgba(255,84,228,0.24)');
    r.addColorStop(1, 'rgba(255,84,228,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    // faint holo grid
    ctx.strokeStyle = 'rgba(160,140,255,0.075)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // glow spot behind the floating 3D sparkle
    r = ctx.createRadialGradient(512, 376, 10, 512, 376, 300);
    r.addColorStop(0, 'rgba(170,140,255,0.34)');
    r.addColorStop(1, 'rgba(170,140,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    // top labels
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cfe9ff';
    ctx.font = 'bold 44px Arial, sans-serif';
    spacedText(ctx, 'GEMINI 4', 86, 98, 8, 'left');
    iconRoundRect(ctx, w - 80 - 250, 62, 250, 70, 35, 'rgba(20,10,50,0.62)', '#a48bff', 3.5);
    ctx.fillStyle = '#f3ecff';
    ctx.font = `bold 38px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.shadowColor = '#8f7bff';
    ctx.shadowBlur = 8;
    ctx.fillText(t('泄露版', 'LEAKED'), w - 80 - 125, 99);
    ctx.shadowBlur = 0;
    // NEON 2 title in neon gradient
    const tg = ctx.createLinearGradient(0, 700, 0, 860);
    tg.addColorStop(0, '#7df9ff');
    tg.addColorStop(0.5, '#b18cff');
    tg.addColorStop(1, '#ff6be6');
    ctx.fillStyle = tg;
    ctx.font = '900 172px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = 'rgba(255,92,225,0.85)';
    ctx.shadowBlur = 44;
    ctx.fillText('NEON 2', 512, 786);
    ctx.shadowColor = 'rgba(110,246,255,0.8)';
    ctx.shadowBlur = 18;
    ctx.fillText('NEON 2', 512, 786);
    ctx.shadowBlur = 0;
    // leaked model id footer
    ctx.fillStyle = 'rgba(196,214,255,0.8)';
    ctx.font = 'bold 36px "Courier New", Menlo, Consolas, monospace';
    spacedText(ctx, 'gemini-4-neon-2-qcd', 512, 914, 2, 'center');
    ctx.restore();
    // neon rounded border with an outer bloom pass
    ctx.save();
    const bg = ctx.createLinearGradient(36, 36, w - 36, h - 36);
    bg.addColorStop(0, '#5df6ff');
    bg.addColorStop(0.5, '#9b7bff');
    bg.addColorStop(1, '#ff5ce1');
    ctx.strokeStyle = bg;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(36, 36, w - 72, h - 72, 222);
    ctx.shadowColor = 'rgba(155,123,255,0.9)';
    ctx.shadowBlur = 46;
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.shadowBlur = 22;
    ctx.globalAlpha = 1;
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.restore();
  });
  const frontMat = phys({
    map: frontTex,
    roughness: 0.3,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.95,
    emissive: 0xffffff,
    emissiveMap: frontTex,
    emissiveIntensity: 0.56,
    transparent: true,
    alphaTest: 0.02,
  });
  icon.add(mk(new THREE.PlaneGeometry(ICON_ART, ICON_ART), frontMat, { z: ICON_ART_Z, cast: false }));

  // --- back face: glowing sparkle glyph + serial line
  const backTex = tex(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    clipIcon(ctx, w, h);
    const g = ctx.createRadialGradient(512, 440, 40, 512, 512, 780);
    g.addColorStop(0, '#1a0d44');
    g.addColorStop(1, '#070313');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(160,140,255,0.07)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // big neon sparkle
    const sg = ctx.createLinearGradient(0, 292, 0, 588);
    sg.addColorStop(0, '#6ef6ff');
    sg.addColorStop(0.5, '#a98bff');
    sg.addColorStop(1, '#ff6be6');
    drawSpark4(ctx, 512, 440, 150);
    ctx.fillStyle = sg;
    ctx.shadowColor = 'rgba(170,120,255,0.9)';
    ctx.shadowBlur = 52;
    ctx.fill();
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    // lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eadfff';
    ctx.font = 'bold 40px Arial, sans-serif';
    spacedText(ctx, 'NEON 2 · LEAK ICON', 512, 714, 6, 'center');
    ctx.fillStyle = 'rgba(190,200,240,0.75)';
    ctx.font = `bold 30px ${sansFont}`;
    ctx.fillText(t('No. 2026 / 058 · 圣诞拆礼夜', 'No. 2026 / 058 · Unwrap the Magic'), 512, 786);
    ctx.restore();
  });
  const backMat = std({ map: backTex, roughness: 0.4, metalness: 0.35, envMapIntensity: 0.9, transparent: true, alphaTest: 0.02 });
  icon.add(mk(new THREE.PlaneGeometry(ICON_ART, ICON_ART), backMat, { z: -ICON_ART_Z, ry: Math.PI, cast: false }));

  // --- floating neon sparkle (big + mini) with gradient vertex colours
  const starMat = phys({
    vertexColors: true,
    metalness: 0.3,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
    emissive: 0x8a5bff,
    emissiveIntensity: 0.45,
  });
  const starGlowMat = basic({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  const starA = new THREE.Group();
  const geoA = gradientStar(0.14, 0.03, 0.011, '#ff62e0', '#a17dff', '#6ef6ff');
  starA.add(mk(geoA, starMat, {}));
  const glowA = mk(geoA, starGlowMat, { cast: false });
  glowA.scale.setScalar(1.22);
  glowA.position.z = -0.002;
  starA.add(glowA);
  starA.position.set(0, 0.07, 0.1);
  icon.add(starA);

  const starB = new THREE.Group();
  const geoB = gradientStar(0.055, 0.02, 0.006, '#ff62e0', '#ff8ae8', '#b18cff');
  starB.add(mk(geoB, starMat, {}));
  const glowB = mk(geoB, starGlowMat, { cast: false });
  glowB.scale.setScalar(1.3);
  starB.add(glowB);
  starB.position.set(0.175, 0.105, 0.094);
  icon.add(starB);

  // orbiting neon halo ring (passes behind and in front of the tile)
  const ringGroup = new THREE.Group();
  const ringMat = basic({ color: 0xff6be6, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ringGeo = torus(0.365, 0.0045, 8, 96);
  ringGeo.rotateX(1.12);
  ringGeo.rotateZ(0.18);
  ringGeo.computeBoundingBox();
  const ringMesh = mk(ringGeo, ringMat, { cast: false });
  // Decorative halo: keep it out of the collection preview's framing box so the icon fills the
  // frame at the same scale as the other gifts (the ring still fits inside the framed sphere).
  ringMesh.userData.previewIgnore = true;
  ringGroup.add(ringMesh);
  ringGroup.position.set(0, 0.02, 0);
  icon.add(ringGroup);

  // glows
  const starGlow = glowSprite('#9b7bff', 0.72, 0.38);
  starGlow.position.set(0, 0.07, 0.062);
  icon.add(starGlow);
  const cyanGlow = glowSprite('#5df6ff', 0.4, 0.24);
  cyanGlow.position.set(-0.2, 0.1, 0.06);
  icon.add(cyanGlow);
  const pinkGlow = glowSprite('#ff5ce1', 0.4, 0.24);
  pinkGlow.position.set(0.2, -0.15, 0.06);
  icon.add(pinkGlow);

  // twinkling stars
  const twinkles = [];
  for (const [x, y, size, col] of [[-0.19, -0.03, 0.065, '#bff8ff'], [0.19, -0.05, 0.05, '#ffd6fb'], [0.0, 0.245, 0.05, '#ffffff']]) {
    const s = glowSprite(col, size, 0.7);
    s.position.set(x, y, 0.056);
    icon.add(s);
    twinkles.push({ s, size, ph: x * 13 + y * 7 });
  }

  group.add(halo('#8f7bff', 1.5, 0.26));
  const cyanHalo = glowSprite('#4fd8ff', 1.0, 0.15);
  cyanHalo.position.set(-0.12, 0.08, -0.3);
  group.add(cyanHalo);
  const pinkHalo = glowSprite('#ff5ce1', 1.0, 0.15);
  pinkHalo.position.set(0.14, -0.08, -0.3);
  group.add(pinkHalo);

  icon.rotation.set(-0.055, -0.16, -0.02);
  group.rotation.y = -0.14;

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    icon.position.y = Math.sin(t * 1.6 + 0.4) * 0.016;
    icon.rotation.y = -0.16 + Math.sin(t * 0.9 + 0.5) * 0.055;
    icon.rotation.x = -0.055 + Math.sin(t * 1.3 + 0.6) * 0.025;
    icon.rotation.z = -0.02 + Math.sin(t * 1.1 + 0.2) * 0.015;
    starA.scale.setScalar(1 + 0.05 * Math.sin(t * 2.6));
    starA.rotation.z = Math.sin(t * 0.9) * 0.16;
    starA.rotation.y = Math.sin(t * 1.25 + 0.3) * 0.34;
    starB.scale.setScalar(0.94 + 0.1 * Math.sin(t * 2.2 + 1.4));
    starB.rotation.z = -t * 0.55;
    starB.rotation.y = Math.sin(t * 1.1 + 1.0) * 0.3;
    ringGroup.rotation.y = t * 0.72;
    ringMat.opacity = 0.34 + 0.1 * Math.sin(t * 2.1);
    frontMat.emissiveIntensity = 0.56 + 0.1 * Math.sin(t * 2.2);
    starGlow.material.opacity = 0.3 + 0.12 * Math.sin(t * 2.6);
    starGlow.scale.setScalar(0.72 * (0.94 + 0.08 * Math.sin(t * 2.6)));
    cyanGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 1.9);
    pinkGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 1.9 + 1.6);
    cyanHalo.material.opacity = 0.12 + 0.05 * Math.sin(t * 1.7 + 0.5);
    pinkHalo.material.opacity = 0.12 + 0.05 * Math.sin(t * 1.7 + 2.1);
    for (const w of twinkles) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.8 + w.ph);
      w.s.material.opacity = 0.3 + 0.6 * k;
      w.s.scale.setScalar(w.size * (0.7 + 0.6 * k));
    }
    if (env && env.sparkles) {
      acc += dt;
      if (acc > 0.17) {
        acc = 0;
        emitLocal(env, group, (Math.random() - 0.5) * 0.58, -0.2 + Math.random() * 0.44, 0.11, {
          count: 1,
          colors: ['#5df6ff', '#b18cff', '#ff6be6', '#ffffff'],
          speed: 0.11,
          up: 0.36,
          spread: 0.045,
          life: 1.05,
          size: 0.065,
          gravity: -0.07,
          drag: 0.6,
        });
      }
    }
  };
  return group;
}
