// HIDDEN 隐藏款 — Starship catch, 10 BTC cold wallet, 24K golden poop.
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
  sph,
  std,
  sweep,
  tex,
  torus,
} from './materials.js';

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
