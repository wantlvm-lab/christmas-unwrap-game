// R 稀有 — five "okay, this is actually nice" gifts.
import * as THREE from 'three';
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
  tex,
  torus,
  tube,
} from './materials.js';
import { t, fitFont, sansFont } from '../i18n.js';

/* -------------------------------------------------- 头戴式金属降噪耳机 */

export function buildHeadphones() {
  const group = new THREE.Group();
  const hp = new THREE.Group();
  group.add(hp);

  // fabric knit for the headband
  const knitTex = tex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#5e646d';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = `rgba(255,255,255,${x % 12 === 0 ? 0.08 : 0.03})`;
      ctx.fillRect(x, 0, 3, h);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 3, 0, 2, h);
    }
    for (let y = 8; y < h; y += 14) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, w, 3);
    }
  });
  knitTex.wrapS = THREE.RepeatWrapping;
  knitTex.repeat.set(6, 1);
  const bandMat = std({ map: knitTex, roughness: 0.94, metalness: 0, envMapIntensity: 0.3 });
  const band = mk(torus(0.255, 0.04, 14, 56, Math.PI), bandMat, { y: 0.04 });
  hp.add(band);
  // stitched inner pad
  const padMat = std({ color: 0x2a2c31, roughness: 0.86, metalness: 0, envMapIntensity: 0.3 });
  hp.add(mk(torus(0.238, 0.026, 10, 40, Math.PI * 0.62), padMat, { y: 0.04, rz: Math.PI * 0.19 }));

  const alu = std({
    color: 0xd7dbe0,
    metalness: 1,
    roughness: 0.38,
    roughnessMap: noiseTex(128, 0.72, 0.34, 14, { repeat: [2, 2] }),
    envMapIntensity: 1.25,
  });
  const aluDark = std({ color: 0x9aa1a9, metalness: 1, roughness: 0.3, envMapIntensity: 1.15 });
  const leatherMat = std({ color: 0x191a1d, roughness: 0.58, metalness: 0.02, envMapIntensity: 0.55 });

  for (const side of [-1, 1]) {
    // yoke: metal slider from headband down to the cup
    hp.add(mk(rbox(0.026, 0.17, 0.05, 0.012, 2), alu, { x: side * 0.255, y: -0.04, z: 0 }));
    hp.add(mk(torus(0.04, 0.012, 8, 20, Math.PI), aluDark, { x: side * 0.255, y: 0.06, rz: side > 0 ? Math.PI : 0, rx: 0 }));
    hp.add(mk(cyl(0.02, 0.02, 0.075, 14), aluDark, { x: side * 0.255, y: 0.045, rx: Math.PI / 2 }));

    // ear cup
    const cup = new THREE.Group();
    cup.position.set(side * 0.265, -0.125, 0);
    hp.add(cup);

    // outer shell: lathe dome pointing outward
    const shell = mk(
      lathe(
        [
          [0, 0.075],
          [0.07, 0.072],
          [0.125, 0.058],
          [0.16, 0.03],
          [0.168, 0.0],
          [0.168, -0.03],
        ],
        48,
      ),
      alu,
      { rz: -side * (Math.PI / 2), x: side * 0.048 },
    );
    cup.add(shell);
    // brushed accent ring + inner hub disc
    cup.add(mk(torus(0.105, 0.005, 6, 48), aluDark, { x: side * 0.122, ry: Math.PI / 2, cast: false }));
    cup.add(mk(cyl(0.07, 0.07, 0.006, 36), aluDark, { x: side * 0.121, rz: Math.PI / 2, cast: false }));
    // ANC status LED
    const led = mk(sph(0.011, 10, 8), basic({ color: 0x8fffc0, toneMapped: false }), { x: side * 0.124, y: 0.085, cast: false });
    cup.add(led);
    const ledGlow = glowSprite('#7dffb0', 0.13, 0.55);
    ledGlow.position.set(side * 0.13, 0.085, 0);
    cup.add(ledGlow);
    // cushion ring facing the head + driver mesh
    cup.add(mk(torus(0.122, 0.052, 16, 44), leatherMat, { x: -side * 0.03, ry: Math.PI / 2 }));
    cup.add(mk(new THREE.CircleGeometry(0.092, 32), std({ color: 0x101114, roughness: 0.9 }), { x: -side * 0.032, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, cast: false }));
    // hinge pin
    cup.add(mk(cyl(0.018, 0.018, 0.055, 14), aluDark, { x: side * 0.01, y: 0.125, rx: Math.PI / 2 }));
    // brand text tick
    cup.add(mk(rbox(0.004, 0.02, 0.09, 0.002, 1), aluDark, { x: side * 0.123, y: -0.04, cast: false }));
  }

  hp.position.y = 0.02;
  group.rotation.x = 0.04;

  group.userData.tick = (dt, t) => {
    hp.position.y = 0.02 + Math.sin(t * 1.8) * 0.03;
    hp.rotation.z = Math.sin(t * 1.25) * 0.055;
    hp.rotation.x = 0.04 + Math.sin(t * 1.45 + 0.6) * 0.045;
  };
  return group;
}

/* -------------------------------------------------- RGB 客制化机械键盘 */

export function buildKeyboard() {
  const group = new THREE.Group();
  const kb = new THREE.Group();
  group.add(kb);

  const W = 0.88;
  const D = 0.35;

  // case
  const caseMat = std({ color: 0x23262d, metalness: 0.72, roughness: 0.36, envMapIntensity: 1.05 });
  const caseMat2 = std({ color: 0x17191d, metalness: 0.6, roughness: 0.5, envMapIntensity: 0.8 });
  kb.add(mk(rbox(W, 0.062, D, 0.03, 3), caseMat, { y: 0.0 }));
  kb.add(mk(rbox(W - 0.03, 0.036, D - 0.03, 0.022, 2), caseMat2, { y: -0.048 }));
  kb.add(mk(rbox(W - 0.035, 0.01, D - 0.035, 0.014, 2), std({ color: 0x0c0d10, metalness: 0.5, roughness: 0.5 }), { y: 0.033 }));

  // flowing rainbow backlight under the keys
  const rainbowTex = tex(512, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 12; i++) {
      g.addColorStop(i / 12, `hsl(${(i * 60) % 360}, 100%, 58%)`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // hot glowing core row
    const g2 = ctx.createLinearGradient(0, 0, 0, h);
    g2.addColorStop(0, 'rgba(255,255,255,0.0)');
    g2.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    g2.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  });
  rainbowTex.wrapS = THREE.RepeatWrapping;
  rainbowTex.repeat.set(1.6, 1);
  const glowMat = basic({ map: rainbowTex, toneMapped: false });
  const glowPlane = mk(new THREE.PlaneGeometry(W - 0.075, D - 0.075), glowMat, { y: 0.0395, rx: -Math.PI / 2, cast: false });
  kb.add(glowPlane);

  // keys
  const palette = {
    cream: std({ color: 0xefe8da, roughness: 0.52, metalness: 0.02, envMapIntensity: 0.55 }),
    navy: std({ color: 0x2a3042, roughness: 0.5, metalness: 0.04, envMapIntensity: 0.6 }),
    orange: std({ color: 0xff7a3a, roughness: 0.46, metalness: 0.03, emissive: new THREE.Color(0x5a1e00), emissiveIntensity: 0.25, envMapIntensity: 0.6 }),
    teal: std({ color: 0x2cc7c0, roughness: 0.46, metalness: 0.03, emissive: new THREE.Color(0x07403c), emissiveIntensity: 0.3, envMapIntensity: 0.6 }),
    pink: std({ color: 0xff5fa2, roughness: 0.46, metalness: 0.03, emissive: new THREE.Color(0x4a0827), emissiveIntensity: 0.3, envMapIntensity: 0.6 }),
  };
  const capCache = new Map();
  const capGeo = (w) => {
    const key = w.toFixed(2);
    if (!capCache.has(key)) capCache.set(key, rbox(0.049 * w - 0.011, 0.03, 0.045, 0.009, 2));
    return capCache.get(key);
  };
  const topCache = new Map();
  const topGeo = (w) => {
    const key = w.toFixed(2);
    if (!topCache.has(key)) topCache.set(key, rbox(0.049 * w - 0.019, 0.008, 0.035, 0.004, 1));
    return topCache.get(key);
  };
  const rows = [
    // [widths], 从靠近屏幕的一排到最前排
    { widths: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], mods: [0, 13], accent: 0 },
    { widths: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], mods: [0, 13] },
    { widths: [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], mods: [0, 12], accent: 12, accentMat: 'orange' },
    { widths: [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75], mods: [0, 11] },
    { widths: [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1], colors: ['navy', 'navy', 'navy', 'teal', 'navy', 'navy', 'pink', 'navy'] },
  ];
  const pitchX = 0.049;
  const pitchZ = 0.0605;
  const rowX0 = -W / 2 + 0.036;
  const rowZ0 = -D / 2 + 0.052;
  const topMats = {
    cream: std({ color: 0xfffbf2, roughness: 0.55, metalness: 0.02 }),
    navy: std({ color: 0x3a4258, roughness: 0.55, metalness: 0.02 }),
    orange: std({ color: 0xffa06a, roughness: 0.5, metalness: 0.02 }),
    teal: std({ color: 0x6fe3dc, roughness: 0.5, metalness: 0.02 }),
    pink: std({ color: 0xff8fc0, roughness: 0.5, metalness: 0.02 }),
  };
  rows.forEach((row, r) => {
    let x = rowX0;
    row.widths.forEach((w, i) => {
      let col = 'cream';
      if (row.colors) col = row.colors[i];
      else if (row.mods && row.mods.includes(i)) col = 'navy';
      if (row.accent === i) col = row.accentMat || 'orange';
      if (r === 0 && i === 13) col = 'pink';
      const cx = x + (w * pitchX) / 2;
      const cz = rowZ0 + r * pitchZ;
      kb.add(mk(capGeo(w), palette[col], { x: cx, y: 0.058, z: cz }));
      kb.add(mk(topGeo(w), topMats[col], { x: cx, y: 0.0735, z: cz, cast: false }));
      x += w * pitchX;
    });
  });

  // side underglow strip
  const sideMat = basic({ color: 0xff3fa4, toneMapped: false });
  kb.add(mk(rbox(W + 0.006, 0.01, D + 0.006, 0.005, 1), sideMat, { y: -0.03, cast: false }));
  // knobs & badge on the front right
  kb.add(mk(cyl(0.024, 0.026, 0.03, 20), palette.orange, { x: W / 2 - 0.075, y: 0.062, z: D / 2 - 0.075 }));
  kb.add(mk(cyl(0.012, 0.012, 0.036, 14), std({ color: 0xd9dde2, metalness: 1, roughness: 0.2 }), { x: W / 2 - 0.075, y: 0.068, z: D / 2 - 0.075 }));

  // colorful halo behind the board
  const back = glowSprite('#b06bff', 1.15, 0.2);
  back.position.set(0, 0.05, -0.3);
  group.add(back);

  // tilt towards the viewer: keys (+Y) lean back and face the camera
  kb.rotation.x = 0.92;
  kb.position.set(0, 0.0, 0.0);
  group.rotation.y = -0.1;

  group.userData.tick = (dt, t) => {
    rainbowTex.offset.x -= dt * 0.32;
    sideMat.color.setHSL((t * 0.16) % 1, 0.95, 0.56);
    back.material.color.setHSL((t * 0.16 + 0.45) % 1, 0.85, 0.6);
    back.material.opacity = 0.17 + 0.05 * Math.sin(t * 2.6);
  };
  return group;
}

/* -------------------------------------------------- 红蓝掌机 */

export function buildHandheld() {
  const group = new THREE.Group();

  const screenTex = tex(512, 288, (ctx, w, h) => {
    // vivid little game scene
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#2a1b7a');
    sky.addColorStop(0.45, '#e0458a');
    sky.addColorStop(0.75, '#ff9a4a');
    sky.addColorStop(1, '#ffd36a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // sun
    ctx.fillStyle = '#fff2a8';
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.55, 64, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,140,90,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(w * 0.68 - 70, h * 0.55 + 6 + i * 14, 140, 6 - i * 0.6);
    // mountains
    ctx.fillStyle = '#2b1148';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.lineTo(w * 0.18, h * 0.5);
    ctx.lineTo(w * 0.34, h * 0.68);
    ctx.lineTo(w * 0.5, h * 0.56);
    ctx.lineTo(w * 0.66, h * 0.74);
    ctx.lineTo(w * 0.84, h * 0.52);
    ctx.lineTo(w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    // ground
    ctx.fillStyle = '#160a2e';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
    // pixel hero
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(w * 0.22, h * 0.62, 26, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w * 0.22 + 6, h * 0.62 + 8, 5, 5);
    ctx.fillRect(w * 0.22 + 15, h * 0.62 + 8, 5, 5);
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const rnd = seeded(3);
    for (let i = 0; i < 26; i++) ctx.fillRect(rnd() * w, rnd() * h * 0.4, 3 + rnd() * 3, 3 + rnd() * 3);
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(14, 14, 150, 40);
    ctx.fillStyle = '#ffe24a';
    ctx.font = 'bold 26px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('STAGE 1-1', 24, 35);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(w - 110, 14, 96, 40);
    ctx.fillStyle = '#ff6a8a';
    ctx.fillText('♥♥♥', w - 102, 35);
    // press start
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(w / 2 - 130, h - 54, 260, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS START', w / 2, h - 34);
  });
  const screenMat = basic({ map: screenTex, toneMapped: false });
  const screenGlow = glowSprite('#7fc4ff', 0.86, 0.22);
  screenGlow.position.set(0, 0, -0.12);
  group.add(screenGlow);

  // black tablet body
  group.add(mk(rbox(0.44, 0.28, 0.036, 0.016, 3), MAT.blackGloss(), { z: 0 }));
  // screen
  group.add(mk(new THREE.PlaneGeometry(0.36, 0.203), screenMat, { z: 0.0192, cast: false }));
  // glass reflection strip
  const sheen = basic({ color: 0xffffff, transparent: true, opacity: 0.09, depthWrite: false });
  const sheenMesh = mk(new THREE.PlaneGeometry(0.36, 0.06), sheen, { z: 0.0196, y: 0.06, rz: -0.35, cast: false });
  sheenMesh.scale.x = 0.8;
  group.add(sheenMesh);

  const redMat = phys({ color: 0xf5342c, roughness: 0.34, metalness: 0.04, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.8 });
  const blueMat = phys({ color: 0x2a72f5, roughness: 0.34, metalness: 0.04, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.8 });
  const darkMat = std({ color: 0x1d2026, roughness: 0.42, metalness: 0.15, envMapIntensity: 0.7 });
  const stickMat = std({ color: 0x282b31, roughness: 0.55, metalness: 0.1 });
  const topMat = std({ color: 0x33373f, roughness: 0.45, metalness: 0.1 });

  // left red joy-con / right blue joy-con
  group.add(mk(rbox(0.128, 0.28, 0.044, 0.058, 4), redMat, { x: -0.282, z: 0 }));
  group.add(mk(rbox(0.128, 0.28, 0.044, 0.058, 4), blueMat, { x: 0.282, z: 0 }));
  // rail seams
  group.add(mk(rbox(0.008, 0.262, 0.046, 0.004, 1), std({ color: 0x121317, roughness: 0.5 }), { x: -0.218, z: 0, cast: false }));
  group.add(mk(rbox(0.008, 0.262, 0.046, 0.004, 1), std({ color: 0x121317, roughness: 0.5 }), { x: 0.218, z: 0, cast: false }));

  const stick = (x, y) => {
    const s = new THREE.Group();
    s.position.set(x, y, 0.022);
    s.add(mk(cyl(0.034, 0.036, 0.012, 24), darkMat, { rx: Math.PI / 2 }));
    s.add(mk(cyl(0.02, 0.016, 0.026, 20), stickMat, { z: 0.018 }));
    s.add(mk(cyl(0.03, 0.03, 0.012, 24), topMat, { z: 0.034 }));
    s.add(mk(torus(0.022, 0.005, 6, 20), darkMat, { z: 0.041, cast: false }));
    return s;
  };
  group.add(stick(-0.283, 0.062));
  group.add(stick(0.283, -0.058));

  // d-pad (left, lower)
  const dpad = new THREE.Group();
  dpad.position.set(-0.283, -0.062, 0.023);
  dpad.add(mk(rbox(0.022, 0.068, 0.014, 0.006, 2), darkMat));
  dpad.add(mk(rbox(0.068, 0.022, 0.014, 0.006, 2), darkMat));
  dpad.add(mk(sph(0.007, 8, 6), topMat, { y: 0.007, z: 0.007, cast: false }));
  group.add(dpad);

  // face buttons (right, upper)
  const btnCols = [0xffd23a, 0xff5a5a, 0x4ad2ff, 0x7dff8a];
  const facePos = [
    [0, 0.03],
    [0.03, 0],
    [0, -0.03],
    [-0.03, 0],
  ];
  facePos.forEach(([dx, dy], i) => {
    group.add(mk(cyl(0.0115, 0.0125, 0.01, 16), darkMat, { x: 0.283 + dx, y: 0.062 + dy, z: 0.027, rx: Math.PI / 2 }));
    group.add(mk(cyl(0.0055, 0.0055, 0.004, 12), basic({ color: btnCols[i], toneMapped: false }), { x: 0.283 + dx, y: 0.062 + dy, z: 0.033, rx: Math.PI / 2, cast: false }));
  });
  // minus / plus / capture / home
  group.add(mk(rbox(0.016, 0.006, 0.008, 0.002, 1), darkMat, { x: -0.226, y: 0.092, z: 0.024, cast: false }));
  group.add(mk(rbox(0.016, 0.006, 0.008, 0.002, 1), darkMat, { x: 0.226, y: 0.092, z: 0.024, cast: false }));
  group.add(mk(rbox(0.006, 0.016, 0.008, 0.002, 1), darkMat, { x: 0.226, y: 0.092, z: 0.024, cast: false }));
  group.add(mk(new THREE.CircleGeometry(0.012, 16), std({ color: 0x22252b, roughness: 0.4 }), { x: -0.226, y: -0.092, z: 0.023, cast: false }));
  group.add(mk(new THREE.CircleGeometry(0.013, 16), redMat, { x: 0.226, y: -0.092, z: 0.023, cast: false }));

  // shoulder buttons
  for (const side of [-1, 1]) {
    group.add(mk(rbox(0.1, 0.022, 0.03, 0.009, 2), side < 0 ? redMat : blueMat, { x: side * 0.283, y: 0.142, z: -0.004, rx: -0.25 }));
  }
  // dark trim top/bottom
  group.add(mk(rbox(0.4, 0.008, 0.038, 0.004, 1), topMat, { y: 0.141, z: -0.002, cast: false }));
  group.add(mk(rbox(0.4, 0.008, 0.038, 0.004, 1), topMat, { y: -0.141, z: -0.002, cast: false }));

  group.rotation.x = -0.1;
  group.rotation.z = 0.025;
  group.position.y = 0.02;

  group.userData.tick = (dt, t) => {
    const k = 0.93 + 0.07 * Math.sin(t * 3.2);
    screenMat.color.setScalar(k);
    screenGlow.material.opacity = 0.2 + 0.07 * Math.sin(t * 3.2);
  };
  return group;
}

/* -------------------------------------------------- 圣诞限定热拿铁 */

export function buildLatte() {
  const group = new THREE.Group();

  const cupTex = tex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8202e';
    ctx.fillRect(0, 0, w, h);
    // subtle vertical shading
    const design = (cx) => {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.fillStyle = '#f8f0dc';
      ctx.fillRect(-w * 0.25, 0, w * 0.5, h * 0.11);
      ctx.fillStyle = '#144d33';
      ctx.fillRect(-w * 0.25, h * 0.11, w * 0.5, h * 0.035);
      // snowflakes
      const flake = (fx, fy, r, col) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -r);
          ctx.moveTo(0, -r * 0.55);
          ctx.lineTo(r * 0.3, -r * 0.8);
          ctx.moveTo(0, -r * 0.55);
          ctx.lineTo(-r * 0.3, -r * 0.8);
          ctx.stroke();
        }
        ctx.restore();
      };
      flake(-w * 0.17, h * 0.3, 34, '#ffffff');
      flake(w * 0.17, h * 0.32, 26, '#ffe3c2');
      flake(-w * 0.16, h * 0.72, 24, '#ffe3c2');
      flake(w * 0.165, h * 0.74, 32, '#ffffff');
      // text
      ctx.fillStyle = '#fff3da';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 76px Georgia, "Times New Roman", serif';
      ctx.fillText('Merry', 0, h * 0.36);
      ctx.font = '900 82px "Arial Black", Arial, sans-serif';
      ctx.fillText('LATTE', 0, h * 0.5);
      ctx.fillStyle = '#ffe0a8';
      const latteSub = t('圣诞限定 · 热拿铁', 'Holiday Edition · Hot Latte');
      fitFont(ctx, latteSub, 36, 'bold', sansFont, 420);
      ctx.fillText(latteSub, 0, h * 0.63);
      // little xmas tree
      const tree = (tx, ty, s) => {
        ctx.fillStyle = '#1c6b45';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 34 * s);
        ctx.lineTo(tx + 26 * s, ty);
        ctx.lineTo(tx - 26 * s, ty);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx, ty - 22 * s);
        ctx.lineTo(tx + 32 * s, ty + 12 * s);
        ctx.lineTo(tx - 32 * s, ty + 12 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(tx - 4 * s, ty + 12 * s, 8 * s, 9 * s);
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.arc(tx, ty - 34 * s, 4 * s, 0, TAU);
        ctx.fill();
      };
      tree(0, h * 0.8, 0.8);
      ctx.restore();
    };
    design(w * 0.25);
    design(w * 0.75);
  });
  const cupMat = std({ map: cupTex, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 });
  const cupGeo = lathe(
    [
      [0.0, -0.27],
      [0.13, -0.27],
      [0.138, -0.25],
      [0.182, 0.075],
      [0.198, 0.115],
      [0.204, 0.135],
      [0.196, 0.14],
    ],
    56,
  );
  group.add(mk(cupGeo, cupMat, {}));
  // inner wall + coffee surface
  group.add(mk(cyl(0.192, 0.18, 0.22, 40, true), std({ color: 0xb42632, roughness: 0.7, side: THREE.BackSide }), { y: 0.03, cast: false }));
  group.add(mk(new THREE.CircleGeometry(0.184, 40), std({ color: 0x7a4a26, roughness: 0.35, metalness: 0.05 }), { y: 0.128, rx: -Math.PI / 2, cast: false }));

  // striped kraft sleeve
  const sleeveTex = tex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b8874f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8202e';
    for (let i = -2; i < 12; i++) {
      ctx.save();
      ctx.translate(i * 56, 0);
      ctx.transform(1, 0, -0.55, 1, 0, 0);
      ctx.fillRect(0, 0, 24, h);
      ctx.restore();
    }
    ctx.fillStyle = '#f8f0dc';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const r0 = ctx.getImageData(0, 0, w, h);
    void r0;
  });
  const sleeve = mk(cyl(0.204, 0.197, 0.15, 48, true), std({ map: sleeveTex, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 }), { y: -0.035 });
  group.add(sleeve);
  // sleeve red band
  group.add(mk(cyl(0.2065, 0.2005, 0.03, 48, true), std({ color: 0xa61c26, roughness: 0.8, side: THREE.DoubleSide }), { y: -0.035, cast: false }));

  // whipped cream swirl
  const creamMat = std({ color: 0xfffaf0, roughness: 0.52, metalness: 0, envMapIntensity: 0.55 });
  group.add(mk(torus(0.152, 0.05, 16, 40, 5.3), creamMat, { y: 0.15, rx: Math.PI / 2, rz: 0.4 }));
  group.add(mk(torus(0.108, 0.04, 14, 36, 5.4), creamMat, { y: 0.205, rx: Math.PI / 2, rz: 1.7 }));
  group.add(mk(torus(0.068, 0.032, 12, 30, 5.2), creamMat, { y: 0.255, rx: Math.PI / 2, rz: 0.9 }));
  group.add(mk(sph(0.075, 20, 14), creamMat, { y: 0.155, sy: 0.55 }));
  group.add(mk(sph(0.05, 18, 12), creamMat, { y: 0.295, x: 0.008, z: 0.004, sy: 1.15 }));
  // curled tip
  group.add(mk(tube([[0.012, 0.3, 0.0], [0.03, 0.335, 0.006], [0.058, 0.352, 0.004], [0.078, 0.342, 0.0]], 0.016, { tubular: 14, radial: 8 }), creamMat));

  // toppings: sprinkles + holly
  const sprCols = [0xffd24a, 0xff5a5a, 0x4ad28a, 0xff9a3c];
  const rnd = seeded(17);
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU;
    const r = 0.045 + rnd() * 0.1;
    const y = 0.2 + rnd() * 0.09 - r * 0.25;
    group.add(mk(sph(0.008, 8, 6), std({ color: sprCols[i % 4], roughness: 0.4, metalness: 0.1 }), { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sy: 0.55, ry: rnd() * 3, cast: false }));
  }
  // holly sprig
  const hollyMat = std({ color: 0x1f7a45, roughness: 0.5, side: THREE.DoubleSide });
  const holly = [];
  for (const s of [-1, 1]) {
    const l = mk(sph(0.045, 12, 8), hollyMat, {});
    l.scale.set(1.25, 0.16, 0.55);
    l.position.set(s * 0.05, 0.3, 0.11);
    l.rotation.set(0.3, 0, s * 0.55);
    holly.push(l);
    group.add(l);
  }
  for (const [dx, dy] of [[-0.012, 0], [0.014, 0.004], [0.0, -0.014]]) {
    group.add(mk(sph(0.017, 12, 10), std({ color: 0xd4202c, roughness: 0.25, metalness: 0.05, envMapIntensity: 0.9 }), { x: dx, y: 0.305 + dy, z: 0.145, cast: false }));
  }

  // fine steam
  const steamA = createSteam({
    count: 9,
    color: '#fff8ee',
    x: 0,
    y: 0.34,
    z: 0,
    spread: 0.13,
    rise: 0.56,
    size: 0.15,
    grow: 1.5,
    opacity: 0.42,
    duration: 2.1,
    sway: 0.055,
  });
  const steamB = createSteam({
    count: 6,
    color: '#ffffff',
    x: 0.01,
    y: 0.36,
    z: 0.01,
    spread: 0.1,
    rise: 0.62,
    size: 0.12,
    grow: 1.6,
    opacity: 0.3,
    duration: 2.7,
    sway: 0.04,
  });
  group.add(steamA.group, steamB.group);

  group.position.y = -0.02;
  group.userData.tick = (dt, t) => {
    steamA.update(dt, t);
    steamB.update(dt, t);
  };
  return group;
}

/* -------------------------------------------------- 圣诞限量盲盒公仔 */

export function buildPlush(assets) {
  void assets;
  const group = new THREE.Group();
  const pl = new THREE.Group();
  group.add(pl);

  const furBump = noiseTex(96, 0.5, 0.6, 5, { repeat: [3, 3] });
  const furMat = std({ color: 0xf3d9b8, roughness: 1, metalness: 0, bumpMap: furBump, bumpScale: 0.6, envMapIntensity: 0.32 });
  const bellyMat = std({ color: 0xfff1dc, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  const pinkMat = std({ color: 0xffa9b4, roughness: 0.9, metalness: 0, envMapIntensity: 0.3 });
  const darkMat = phys({ color: 0x15110f, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1 });

  // body + belly
  pl.add(mk(sph(0.17, 32, 24), furMat, { y: -0.165, sy: 0.95, sz: 0.9 }));
  pl.add(mk(sph(0.105, 24, 18), bellyMat, { y: -0.17, z: 0.085, sz: 0.55 }));
  // feet
  for (const s of [-1, 1]) {
    pl.add(mk(sph(0.078, 24, 18), furMat, { x: s * 0.085, y: -0.3, z: 0.07, sy: 0.72, sz: 1.25, ry: s * 0.2 }));
    pl.add(mk(sph(0.045, 16, 12), pinkMat, { x: s * 0.09, y: -0.312, z: 0.155, sy: 0.6, sz: 0.5, ry: s * 0.2, cast: false }));
  }
  // arms (held slightly out)
  for (const s of [-1, 1]) {
    pl.add(mk(sph(0.062, 20, 14), furMat, { x: s * 0.168, y: -0.115, z: 0.07, sx: 0.85, sy: 1.35, sz: 0.85, rz: s * 0.55 }));
  }
  // head
  const head = new THREE.Group();
  head.position.y = 0.115;
  pl.add(head);
  head.add(mk(sph(0.235, 40, 30), furMat, { sy: 0.92, sz: 0.94 }));
  // muzzle
  head.add(mk(sph(0.095, 24, 18), bellyMat, { y: -0.055, z: 0.175, sy: 0.72, sz: 0.62 }));
  // nose + mouth
  head.add(mk(sph(0.024, 14, 10), std({ color: 0x5a3a2a, roughness: 0.4 }), { y: -0.032, z: 0.245, sz: 0.8 }));
  // eyes
  for (const s of [-1, 1]) {
    head.add(mk(sph(0.03, 16, 12), darkMat, { x: s * 0.088, y: 0.022, z: 0.2, sz: 0.8 }));
    head.add(mk(sph(0.009, 8, 6), basic({ color: 0xffffff }), { x: s * 0.088 + 0.01, y: 0.034, z: 0.223, cast: false }));
    // blush
    head.add(mk(sph(0.032, 16, 10), std({ color: 0xffa0aa, roughness: 0.9, transparent: true, opacity: 0.75 }), { x: s * 0.15, y: -0.04, z: 0.148, sx: 1, sy: 0.66, sz: 0.25, ry: s * 0.65, cast: false }));
  }
  // big round ears
  for (const s of [-1, 1]) {
    head.add(mk(sph(0.098, 26, 20), furMat, { x: s * 0.168, y: 0.195, z: -0.005, sz: 0.55, rz: s * -0.25 }));
    head.add(mk(sph(0.062, 20, 14), pinkMat, { x: s * 0.168, y: 0.19, z: 0.032, sz: 0.4, rz: s * -0.25, cast: false }));
  }

  // red-white striped scarf
  const scarfTex = tex(256, 32, (ctx, w, h) => {
    ctx.fillStyle = '#d92b2b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbf3e6';
    for (let i = 0; i < 8; i++) ctx.fillRect(i * 32 + 12, 0, 16, h);
  });
  scarfTex.wrapS = THREE.RepeatWrapping;
  scarfTex.repeat.set(3, 1);
  const scarfMat = std({ map: scarfTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 });
  pl.add(mk(torus(0.142, 0.048, 14, 44), scarfMat, { y: 0.0, rx: Math.PI / 2, sz: 1.15 }));
  // scarf knot + hanging tail (with horizontal stripes)
  const tailTex = tex(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d92b2b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbf3e6';
    for (let i = 0; i < 6; i++) ctx.fillRect(0, i * 24 + 6, w, 11);
  });
  const tailMat = std({ map: tailTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 });
  const tail = new THREE.Group();
  tail.position.set(0.095, -0.03, 0.13);
  tail.rotation.set(0.18, 0.1, -0.22);
  tail.add(mk(rbox(0.085, 0.17, 0.032, 0.014, 2), tailMat, { y: -0.085 }));
  for (let i = 0; i < 4; i++) {
    tail.add(mk(rbox(0.014, 0.045, 0.026, 0.006, 1), std({ color: 0xfbf3e6, roughness: 0.95 }), { x: -0.03 + i * 0.02, y: -0.192, cast: false }));
  }
  pl.add(tail);
  pl.add(mk(sph(0.055, 16, 12), scarfMat, { x: 0.07, y: -0.005, z: 0.135, sx: 1.1, sy: 1, sz: 0.8 }));

  pl.position.y = 0.02;
  group.position.y = -0.01;

  const PERIOD = 0.66;
  group.userData.tick = (dt, t) => {
    const ph = (t % PERIOD) / PERIOD;
    const jump = Math.sin(ph * Math.PI);
    const grounded = 1 - jump;
    const stretch = 1 + 0.075 * Math.sin(ph * TAU) * grounded + 0.05 * jump;
    pl.position.y = 0.02 + jump * 0.085;
    pl.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    pl.rotation.z = Math.sin(t * 1.9) * 0.045;
    pl.rotation.y = Math.sin(t * 1.35) * 0.14;
    tail.rotation.z = -0.22 + Math.sin(t * 5.2) * 0.16;
    head.rotation.z = Math.sin(t * 2.6) * 0.035;
  };
  return group;
}
