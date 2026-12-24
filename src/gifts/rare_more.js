// R 稀有（扩充）— drone, boombox, perfume, VR headset, telescope.
// Same conventions as rare.js: sculpted prop (~0.7–0.95 units), animated by
// userData.tick(dt, t, env), readable in the settled reveal pose (t >= 1.5).
import * as THREE from 'three';
import {
  TAU,
  basic,
  brushedTex,
  cyl,
  emitLocal,
  glowSprite,
  halo,
  mk,
  phys,
  rbox,
  sph,
  std,
  sweep,
  tex,
  torus,
  tube,
} from './materials.js';
import { t, fitFont, sansFont } from '../i18n.js';

const cap = (r, len, seg = 12) => new THREE.CapsuleGeometry(r, len, 4, seg);

/* -------------------------------------------------- 迷你航拍无人机 */

export function buildDrone() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const body = new THREE.Group();
  root.add(body);

  const shell = std({ color: 0xd3d9df, roughness: 0.42, metalness: 0.35, envMapIntensity: 1.0 });
  const dark = std({ color: 0x23262b, roughness: 0.5, metalness: 0.4, envMapIntensity: 0.9 });
  const black = std({ color: 0x121316, roughness: 0.45, metalness: 0.3 });
  const propMat = std({ color: 0x181a1e, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide });
  const orange = phys({ color: 0xff7a2a, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 0.9 });
  const steel = std({ color: 0xc9ced4, metalness: 1, roughness: 0.25, envMapIntensity: 1.4 });
  const lensMat = phys({ color: 0x0b1a2a, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.0 });

  // fuselage
  body.add(mk(rbox(0.22, 0.08, 0.28, 0.04, 5), shell, {}));
  body.add(mk(rbox(0.13, 0.05, 0.17, 0.025, 4), dark, { y: 0.055, z: -0.02 }));
  body.add(mk(rbox(0.16, 0.05, 0.03, 0.015, 3), dark, { y: 0, z: 0.145 }));
  body.add(mk(rbox(0.1, 0.012, 0.02, 0.006, 2), orange, { y: 0.026, z: 0.152 }));

  // arms, motor pods, landing legs, propellers, LEDs
  const MOT = 0.255;
  const props = [];
  const leds = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const front = sz > 0;
    body.add(mk(
      tube(
        [
          [sx * 0.08, 0.004, sz * 0.1],
          [sx * 0.17, 0.022, sz * 0.18],
          [sx * MOT, 0.02, sz * MOT],
        ],
        0.02,
        { tubular: 18, radial: 8 },
      ),
      dark,
      {},
    ));
    body.add(mk(cyl(0.04, 0.043, 0.055, 20), dark, { x: sx * MOT, y: 0.045, z: sz * MOT }));
    body.add(mk(cyl(0.02, 0.022, 0.02, 14), steel, { x: sx * MOT, y: 0.078, z: sz * MOT }));
    // landing leg
    body.add(mk(cyl(0.008, 0.008, 0.07, 8), black, { x: sx * 0.07, y: -0.07, z: sz * 0.09, rx: sz * 0.25, rz: -sx * 0.25 }));

    // two-blade propeller with orange tips + faint blur disc
    const pg = new THREE.Group();
    pg.position.set(sx * MOT, 0.098, sz * MOT);
    for (const k of [0, 1]) {
      const blade = new THREE.Group();
      blade.rotation.y = k * Math.PI;
      blade.add(mk(rbox(0.125, 0.006, 0.028, 0.008, 3), propMat, { x: 0.065, rx: 0.18 }));
      blade.add(mk(rbox(0.026, 0.0065, 0.03, 0.008, 2), orange, { x: 0.122, rx: 0.18 }));
      pg.add(blade);
    }
    pg.add(mk(cyl(0.016, 0.018, 0.016, 12), dark, {}));
    const blurMat = basic({ color: 0xbfd4e6, transparent: true, opacity: 0.035, depthWrite: false, side: THREE.DoubleSide });
    pg.add(mk(cyl(0.14, 0.14, 0.0015, 32, false), blurMat, { y: 0.012, cast: false }));
    body.add(pg);
    props.push({ pg, dir: sx * sz > 0 ? 1 : -1 });

    // nav LED: red at the front, green at the rear
    const col = front ? '#ff3a2a' : '#3cff7a';
    const g = glowSprite(col, 0.11, 0.55);
    g.position.set(sx * MOT, 0.032, sz * (MOT + 0.04));
    body.add(g);
    const bulb = mk(sph(0.012, 10, 8), std({ color: 0x330a0a, emissive: front ? 0xff3a2a : 0x3cff7a, emissiveIntensity: 1.6, roughness: 0.3 }), {
      x: sx * MOT,
      y: 0.032,
      z: sz * (MOT + 0.048),
      cast: false,
    });
    body.add(bulb);
    leds.push({ g, mat: bulb.material, front });
  }

  // landing skids
  for (const sx of [-1, 1]) {
    body.add(mk(rbox(0.018, 0.014, 0.2, 0.006, 2), black, { x: sx * 0.075, y: -0.108 }));
    for (const sz of [-1, 1]) body.add(mk(cyl(0.007, 0.007, 0.045, 8), black, { x: sx * 0.075, y: -0.085, z: sz * 0.06 }));
  }

  // gimbal camera under the nose
  const gimbal = new THREE.Group();
  gimbal.position.set(0, -0.06, 0.12);
  gimbal.add(mk(sph(0.045, 20, 14), dark, {}));
  gimbal.add(mk(cyl(0.03, 0.03, 0.02, 20), black, { z: 0.03, rx: Math.PI / 2 }));
  gimbal.add(mk(torus(0.024, 0.005, 8, 22), std({ color: 0x3a7be0, emissive: 0x2a5ab0, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 }), { z: 0.05 }));
  gimbal.add(mk(cyl(0.019, 0.019, 0.006, 20), lensMat, { z: 0.046, rx: Math.PI / 2, cast: false }));
  gimbal.rotation.x = 0.42;
  body.add(gimbal);

  // a little antenna nub on the tail
  body.add(mk(cyl(0.004, 0.006, 0.07, 8), black, { x: 0.06, y: 0.085, z: -0.11, rx: -0.5 }));
  body.add(mk(sph(0.008, 8, 6), orange, { x: 0.06, y: 0.114, z: -0.13 }));

  group.rotation.y = -0.5;
  root.position.y = 0.08;
  group.add(halo('#7fd8ff', 1.25, 0.18));

  group.userData.tick = (dt, t) => {
    for (const p of props) p.pg.rotation.y += dt * 42 * p.dir;
    body.position.y = 0.02 + Math.sin(t * 2.3) * 0.018;
    body.rotation.z = Math.sin(t * 2.3 + 0.7) * 0.045;
    body.rotation.x = Math.sin(t * 1.9) * 0.035;
    gimbal.rotation.x = 0.42 + Math.sin(t * 1.1) * 0.07;
    for (const l of leds) {
      const k = 0.5 + 0.5 * Math.sin(t * (l.front ? 5.0 : 3.0) + (l.front ? 0 : 1.6));
      l.g.material.opacity = 0.3 + 0.42 * k;
      l.mat.emissiveIntensity = 0.9 + 1.3 * k;
    }
  };
  return group;
}

/* -------------------------------------------------- 复古手提音响 */

export function buildBoombox() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bb = new THREE.Group();
  root.add(bb);

  const bodyMat = std({ color: 0x1c1e23, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.8 });
  const silver = std({ color: 0xc6ccd3, metalness: 1, roughness: 0.24, envMapIntensity: 1.5 });
  const panelMat = std({ map: brushedTex(0.82, 11), metalness: 0.92, roughness: 0.3, envMapIntensity: 1.4 });
  const chrome = std({ color: 0xe8ecf0, metalness: 1, roughness: 0.1, envMapIntensity: 1.8 });
  const darkMat = std({ color: 0x141519, roughness: 0.55, metalness: 0.3 });
  const rubber = std({ color: 0x101114, roughness: 0.9, metalness: 0 });
  const redMat = phys({ color: 0xd92a2a, roughness: 0.3, clearcoat: 0.7, envMapIntensity: 0.9 });
  const orangeCap = phys({ color: 0xff7a2a, roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.0 });
  const glassMat = phys({ color: 0x11151c, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.0 });

  // cabinet
  bb.add(mk(rbox(0.9, 0.44, 0.22, 0.055, 5), bodyMat, {}));
  bb.add(mk(rbox(0.845, 0.385, 0.02, 0.02, 3), panelMat, { z: 0.112 }));
  bb.add(mk(rbox(0.86, 0.022, 0.17, 0.01, 2), redMat, { y: 0.216 }));
  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bb.add(mk(cyl(0.03, 0.032, 0.028, 14), rubber, { x: sx * 0.36, y: -0.228, z: sz * 0.07 }));

  // speaker grille texture (concentric perforated metal)
  const grilleTex = tex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#121418';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    for (let r = 8; r <= 124; r += 11) {
      const n = Math.floor((TAU * r) / 11);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + (r / 11) * 0.3;
        ctx.fillStyle = 'rgba(196,204,214,0.6)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 0, TAU);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(206,214,224,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, TAU);
    ctx.stroke();
  });
  const grilleMat = std({ map: grilleTex, roughness: 0.46, metalness: 0.45, envMapIntensity: 1.1 });

  // twin speakers
  const cones = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.Group();
    sp.position.set(sx * 0.285, -0.005, 0.124);
    sp.add(mk(torus(0.135, 0.02, 10, 40), silver, {}));
    const discMat = grilleMat.clone();
    const disc = mk(new THREE.CircleGeometry(0.13, 40), discMat, { z: 0.004, cast: false });
    sp.add(disc);
    const cone = new THREE.Group();
    cone.position.set(0, 0, 0.008);
    cone.add(mk(sph(0.046, 18, 12), orangeCap, { sz: 0.42 }));
    cone.add(mk(torus(0.06, 0.008, 6, 24), darkMat, { z: 0.002 }));
    sp.add(cone);
    bb.add(sp);
    cones.push({ discMat, cone });
  }

  // center cassette deck
  bb.add(mk(rbox(0.22, 0.135, 0.022, 0.02, 3), chrome, { y: 0.032, z: 0.128 }));
  bb.add(mk(rbox(0.19, 0.1, 0.014, 0.014, 2), glassMat, { y: 0.028, z: 0.137 }));
  bb.add(mk(rbox(0.15, 0.026, 0.004, 0.008, 1), std({ color: 0xf2e6c8, roughness: 0.55 }), { y: 0.066, z: 0.1435, cast: false }));
  const reels = [];
  for (const sx of [-1, 1]) {
    const reel = new THREE.Group();
    reel.position.set(sx * 0.046, 0.02, 0.1445);
    reel.add(mk(cyl(0.027, 0.027, 0.006, 20), std({ color: 0xf4f4f0, roughness: 0.4, emissive: 0x2a2a26, emissiveIntensity: 0.3 }), { rx: Math.PI / 2, cast: false }));
    reel.add(mk(rbox(0.04, 0.012, 0.007, 0.003, 1), darkMat, { cast: false }));
    reel.add(mk(cyl(0.008, 0.008, 0.008, 10), darkMat, { rx: Math.PI / 2, cast: false }));
    bb.add(reel);
    reels.push(reel);
  }

  // transport keys
  for (let i = 0; i < 6; i++) {
    const km = i === 2 ? redMat : i % 2 === 0 ? silver : chrome;
    bb.add(mk(rbox(0.034, 0.03, 0.03, 0.008, 2), km, { x: -0.1085 + i * 0.0434, y: -0.098, z: 0.13 }));
  }

  // VU meter bars above the deck
  const barCols = [0x3cff9a, 0x3cff9a, 0xffe04a, 0xffe04a, 0xff9a3a, 0xff4a3a, 0xff4a3a];
  const bars = [];
  const barBase = 0.128;
  for (let i = 0; i < barCols.length; i++) {
    const mat = std({ color: 0x112018, emissive: barCols[i], emissiveIntensity: 1.5, roughness: 0.4 });
    const m = mk(rbox(0.015, 0.048, 0.006, 0.003, 2), mat, { x: -0.09 + i * 0.03, y: barBase + 0.024, z: 0.124, cast: false });
    bb.add(m);
    bars.push({ m, mat, ph: i * 0.9 });
  }

  // carry handle with rubber grip
  bb.add(mk(
    sweep(
      [
        [-0.25, 0.212, -0.02],
        [-0.25, 0.3, -0.02],
        [-0.16, 0.352, -0.02],
        [0.16, 0.352, -0.02],
        [0.25, 0.3, -0.02],
        [0.25, 0.212, -0.02],
      ],
      (t) => 0.015 + 0.011 * Math.sin(Math.PI * t),
      { tubular: 64, radial: 10 },
    ),
    chrome,
    {},
  ));
  bb.add(mk(rbox(0.24, 0.05, 0.058, 0.018, 3), rubber, { y: 0.352, z: -0.02 }));

  // telescoping antenna
  const ant = new THREE.Group();
  ant.position.set(0.37, 0.21, -0.06);
  ant.rotation.set(-0.1, 0, -0.24);
  ant.add(mk(cyl(0.016, 0.018, 0.03, 12), darkMat, { y: 0.01 }));
  ant.add(mk(cyl(0.007, 0.007, 0.14, 10), silver, { y: 0.095 }));
  ant.add(mk(cyl(0.005, 0.005, 0.14, 8), chrome, { y: 0.225 }));
  ant.add(mk(sph(0.012, 12, 8), chrome, { y: 0.298 }));
  bb.add(ant);

  bb.rotation.x = 0.05;
  group.rotation.y = -0.36;
  root.position.y = 0.02;
  group.add(halo('#ff8a5a', 1.35, 0.2));

  group.userData.tick = (dt, t) => {
    // beat: 104 bpm-ish kick pulse
    const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 6.4), 3);
    for (const c of cones) {
      c.cone.scale.setScalar(1 + 0.16 * beat);
      c.discMat.emissive.setRGB(0.28 * beat, 0.1 * beat, 0.02 * beat);
    }
    for (const r of reels) r.rotation.z = t * 1.9;
    for (const b of bars) {
      const k = 0.3 + 0.7 * Math.abs(Math.sin(t * (3.1 + b.ph * 0.4) + b.ph));
      b.m.scale.y = k;
      b.m.position.y = barBase + 0.024 * k;
      b.mat.emissiveIntensity = 1.0 + 1.2 * k;
    }
    bb.position.y = Math.sin(t * 6.4) * 0.004 * beat;
  };
  return group;
}

/* -------------------------------------------------- 圣诞限定香水 */

export function buildPerfume() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bottle = new THREE.Group();
  root.add(bottle);

  const glassMat = phys({
    color: 0xffd9e6,
    roughness: 0.03,
    metalness: 0,
    transparent: true,
    opacity: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.0,
    depthWrite: false,
  });
  const baseGlass = phys({
    color: 0xffe4ee,
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
    clearcoat: 1,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const liquidMat = phys({
    color: 0xe0607e,
    roughness: 0.1,
    metalness: 0,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
    emissive: 0x5a1220,
    emissiveIntensity: 0.4,
  });
  const gold = std({ color: 0xffc24d, metalness: 1, roughness: 0.16, envMapIntensity: 1.7, emissive: 0x4a2600, emissiveIntensity: 0.25 });
  const capMat = std({ color: 0xffcf5a, metalness: 1, roughness: 0.12, envMapIntensity: 2.0, flatShading: true, emissive: 0x3a2000, emissiveIntensity: 0.3 });
  const redSatin = phys({ color: 0xc41e2f, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });

  // faceted glass body + heavy glass base
  bottle.add(mk(rbox(0.3, 0.34, 0.13, 0.055, 6), glassMat, { cast: false }));
  bottle.add(mk(rbox(0.3, 0.04, 0.13, 0.018, 3), baseGlass, { y: -0.15, cast: false }));
  // liquid inside (~75% full)
  bottle.add(mk(rbox(0.252, 0.24, 0.094, 0.04, 5), liquidMat, { y: -0.038, cast: false }));

  // neck + collar + hex crystal cap
  bottle.add(mk(cyl(0.03, 0.036, 0.03, 20), glassMat, { y: 0.19, cast: false }));
  bottle.add(mk(cyl(0.046, 0.052, 0.05, 24), gold, { y: 0.205 }));
  bottle.add(mk(torus(0.052, 0.011, 8, 26), gold, { y: 0.232, rx: Math.PI / 2 }));
  bottle.add(mk(cyl(0.062, 0.075, 0.115, 6), capMat, { y: 0.295, ry: 0.52 }));
  bottle.add(mk(sph(0.03, 20, 12), gold, { y: 0.358, sy: 0.55 }));

  // label plaque
  const labelTex = tex(512, 340, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f8efdc';
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, 26);
    ctx.fill();
    ctx.strokeStyle = '#c99a3e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(20, 20, w - 40, h - 40, 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(201,154,62,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(32, 32, w - 64, h - 64, 10);
    ctx.stroke();
    ctx.fillStyle = '#8a1a2c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic bold 96px Georgia, "Times New Roman", serif';
    ctx.fillText('Noël', w / 2, 118);
    ctx.fillStyle = '#a8823e';
    ctx.fillRect(w / 2 - 70, 178, 140, 3);
    ctx.font = 'bold 32px Georgia, serif';
    ctx.fillStyle = '#5a2a20';
    ctx.fillText('EAU DE PARFUM', w / 2, 216);
    ctx.fillStyle = '#8a1a2c';
    const pfSub = t('圣诞限定 · 2026', 'Holiday Edition · 2026');
    fitFont(ctx, pfSub, 30, 'bold', sansFont, w - 120);
    ctx.fillText(pfSub, w / 2, 266);
  });
  const labelMat = std({ map: labelTex, roughness: 0.35, metalness: 0.22, transparent: true, envMapIntensity: 0.9 });
  bottle.add(mk(new THREE.PlaneGeometry(0.19, 0.126), labelMat, { y: -0.03, z: 0.0662, cast: false }));

  // ribbon bow around the neck
  for (const sx of [-1, 1]) {
    bottle.add(mk(torus(0.03, 0.012, 8, 22), redSatin, { x: sx * 0.044, y: 0.148, z: 0.056, rz: sx * 0.55, sx: 1.28, sz: 0.62 }));
    bottle.add(mk(rbox(0.028, 0.105, 0.008, 0.004, 2), redSatin, { x: sx * 0.03, y: 0.088, z: 0.058, rz: sx * 0.24 }));
  }
  bottle.add(mk(sph(0.019, 14, 10), redSatin, { y: 0.148, z: 0.062 }));

  // drifting scent motes
  const motes = [];
  for (let i = 0; i < 7; i++) {
    const s = glowSprite(i % 2 ? '#ffd6e4' : '#fff0c8', 0.075, 0.5);
    bottle.add(s);
    motes.push({ s, a: (i / 7) * TAU, r: 0.2 + (i % 3) * 0.05, ph: i * 1.3, sp: 0.35 + (i % 3) * 0.15 });
  }

  group.rotation.y = -0.3;
  root.position.y = 0.02;
  group.add(halo('#ffb3d1', 1.15, 0.2));

  group.userData.tick = (dt, t) => {
    bottle.rotation.z = Math.sin(t * 1.3) * 0.02;
    liquidMat.emissiveIntensity = 0.36 + Math.sin(t * 2.0) * 0.1;
    for (const m of motes) {
      const p = (t * 0.09 * m.sp + m.ph * 0.13) % 1;
      const a = m.a + t * m.sp;
      m.s.position.set(Math.cos(a) * m.r, -0.24 + p * 0.46, Math.sin(a) * m.r * 0.55 + 0.06);
      m.s.material.opacity = Math.sin(Math.PI * p) * 0.55;
      m.s.scale.setScalar(0.05 + 0.05 * Math.sin(Math.PI * p));
    }
  };
  return group;
}

/* -------------------------------------------------- 沉浸式 VR 头显 */

export function buildVR() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const shell = std({ color: 0xe9ebee, roughness: 0.38, metalness: 0.1, envMapIntensity: 0.85 });
  const fabric = std({ color: 0xcfd3d9, roughness: 0.88, metalness: 0, envMapIntensity: 0.3 });
  const darkFoam = std({ color: 0x16171a, roughness: 0.92, metalness: 0 });
  const visorMat = phys({ color: 0x07090c, roughness: 0.05, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2 });
  const ctrlMat = std({ color: 0xeef0f2, roughness: 0.4, metalness: 0.1, envMapIntensity: 0.8 });
  const btnDark = std({ color: 0x2a2d33, roughness: 0.5, metalness: 0.2 });
  const btnGlow = phys({ color: 0x7fe0ff, emissive: 0x3aa8d0, emissiveIntensity: 1.2, roughness: 0.3 });

  const head = new THREE.Group();
  root.add(head);

  // main visor shell + glossy front glass
  head.add(mk(rbox(0.46, 0.24, 0.2, 0.085, 6), shell, {}));
  head.add(mk(rbox(0.42, 0.175, 0.05, 0.06, 6), visorMat, { y: -0.008, z: 0.085 }));

  // glowing "eyes" display on the glass
  const eyeTex = tex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 50, 0, h - 50);
    g.addColorStop(0, 'rgba(60,220,255,0)');
    g.addColorStop(0.55, 'rgba(60,220,255,0.5)');
    g.addColorStop(1, 'rgba(170,120,255,0.12)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(40, 48, w - 80, h - 96, 60);
    ctx.fill();
    for (const cx of [w * 0.33, w * 0.67]) {
      ctx.strokeStyle = 'rgba(214,250,255,0.95)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, h / 2, 44, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,235,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx, h / 2, 26, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(cx - 10, h / 2 - 12, 7, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let y = 82; y < h - 82; y += 14) ctx.fillRect(100, y, w - 200, 2);
  });
  const eyeMat = basic({ map: eyeTex, transparent: true, depthWrite: false, toneMapped: false });
  head.add(mk(new THREE.PlaneGeometry(0.36, 0.145), eyeMat, { y: -0.008, z: 0.1135, cast: false }));
  const eyeGlow = glowSprite('#7fe0ff', 0.52, 0.32);
  eyeGlow.position.set(0, -0.008, 0.13);
  head.add(eyeGlow);

  // forehead cushion + face gasket
  head.add(mk(rbox(0.38, 0.19, 0.07, 0.075, 4), darkFoam, { y: -0.008, z: -0.085 }));
  head.add(mk(rbox(0.36, 0.045, 0.09, 0.02, 3), darkFoam, { y: 0.118, z: 0.0 }));

  // straps: top arch, back band, side rails + speaker pods
  head.add(mk(torus(0.23, 0.02, 10, 40, Math.PI), fabric, { y: 0.1, z: -0.02, rx: 0.16, sz: 2.4 }));
  head.add(mk(rbox(0.15, 0.04, 0.1, 0.018, 3), fabric, { y: 0.332, z: -0.058, rx: 0.16 }));
  head.add(mk(rbox(0.36, 0.085, 0.035, 0.02, 3), fabric, { y: 0.02, z: -0.155 }));
  for (const sx of [-1, 1]) {
    head.add(mk(rbox(0.05, 0.075, 0.22, 0.02, 3), fabric, { x: sx * 0.232, y: 0.025, z: -0.09, ry: sx * -0.12 }));
    head.add(mk(cyl(0.045, 0.05, 0.05, 20), shell, { x: sx * 0.245, y: -0.02, z: 0.02, rz: Math.PI / 2 }));
  }

  // two touch controllers trailing below
  const ctrls = [];
  for (const sx of [-1, 1]) {
    const cg = new THREE.Group();
    cg.position.set(sx * 0.31, -0.19, 0.14);
    cg.rotation.set(0.25, sx * -0.45, sx * 0.32);
    cg.add(mk(cap(0.024, 0.09, 12), ctrlMat, { y: -0.05 }));
    cg.add(mk(torus(0.062, 0.013, 8, 30), ctrlMat, { y: 0.06, rx: Math.PI / 2 - 0.35 }));
    cg.add(mk(cyl(0.03, 0.034, 0.022, 16), ctrlMat, { y: 0.022, rx: Math.PI / 2 }));
    cg.add(mk(sph(0.012, 10, 8), btnDark, { y: 0.022, z: 0.022 }));
    cg.add(mk(sph(0.011, 10, 8), btnGlow, { x: sx * 0.02, y: 0.048, z: 0.008, cast: false }));
    cg.add(mk(torus(0.07, 0.006, 6, 26), fabric, { y: -0.1, rx: Math.PI / 2 }));
    root.add(cg);
    ctrls.push({ cg, baseY: -0.19, ph: sx * 1.2 });
  }

  group.rotation.y = -0.32;
  root.position.y = 0.02;
  group.add(halo('#7fe0ff', 1.25, 0.2));

  group.userData.tick = (dt, t) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    eyeMat.opacity = 0.72 + 0.28 * pulse;
    eyeGlow.material.opacity = 0.2 + 0.18 * pulse;
    btnGlow.emissiveIntensity = 1.0 + 0.6 * pulse;
    head.position.y = 0.025 + Math.sin(t * 1.8) * 0.012;
    head.rotation.z = Math.sin(t * 1.3) * 0.03;
    head.rotation.y = Math.sin(t * 0.9) * 0.05;
    for (const c of ctrls) {
      c.cg.position.y = c.baseY + Math.sin(t * 1.8 + c.ph) * 0.016;
      c.cg.rotation.z = Math.sign(c.ph) * 0.32 + Math.sin(t * 1.5 + c.ph) * 0.06;
    }
  };
  return group;
}

/* -------------------------------------------------- 入门天文望远镜 */

export function buildTelescope() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const navy = phys({ color: 0x1c3a7a, roughness: 0.28, metalness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });
  const silver = std({ color: 0xcfd5db, metalness: 1, roughness: 0.26, envMapIntensity: 1.4 });
  const gold = std({ color: 0xf0b64a, metalness: 1, roughness: 0.24, envMapIntensity: 1.4 });
  const darkMetal = std({ color: 0x23262c, metalness: 0.7, roughness: 0.42, envMapIntensity: 0.9 });
  const rubber = std({ color: 0x15161a, roughness: 0.9, metalness: 0 });
  const white = std({ color: 0xf1f0ea, roughness: 0.4, metalness: 0.1 });
  const glassMat = phys({ color: 0x9fd4ff, roughness: 0.02, metalness: 0.1, clearcoat: 1, envMapIntensity: 2.4, emissive: 0x2a6ab0, emissiveIntensity: 0.7 });

  // tripod legs + spreader
  for (const az of [Math.PI * 0.5, Math.PI * 1.16, Math.PI * 1.84]) {
    const cx = Math.cos(az);
    const cz = Math.sin(az);
    const fx = cx * 0.24;
    const fz = cz * 0.24;
    root.add(mk(
      tube(
        [
          [cx * 0.025, 0.075, cz * 0.025],
          [cx * 0.13, -0.14, cz * 0.13],
          [fx, -0.35, fz],
        ],
        0.012,
        { tubular: 18, radial: 8 },
      ),
      silver,
      {},
    ));
    root.add(mk(cyl(0.016, 0.02, 0.03, 10), rubber, { x: fx, y: -0.36, z: fz }));
    root.add(mk(cyl(0.018, 0.018, 0.04, 10), darkMetal, { x: cx * 0.13, y: -0.14, z: cz * 0.13 }));
    root.add(mk(
      tube(
        [
          [cx * 0.125, -0.135, cz * 0.125],
          [cx * 0.07, -0.155, cz * 0.07],
          [cx * 0.035, -0.165, cz * 0.035],
        ],
        0.006,
        { tubular: 8, radial: 6 },
      ),
      silver,
      { cast: false },
    ));
  }
  root.add(mk(torus(0.035, 0.007, 6, 20), silver, { y: -0.165, rx: Math.PI / 2 }));

  // mount head + altitude axis
  root.add(mk(rbox(0.09, 0.06, 0.08, 0.02, 3), darkMetal, { y: 0.08 }));
  root.add(mk(cyl(0.03, 0.035, 0.03, 16), darkMetal, { y: 0.125 }));
  root.add(mk(cyl(0.02, 0.02, 0.05, 16), darkMetal, { y: 0.15, rx: Math.PI / 2 }));
  root.add(mk(cyl(0.018, 0.018, 0.03, 12), silver, { x: 0.058, y: 0.15, rz: Math.PI / 2 }));
  root.add(mk(cyl(0.008, 0.008, 0.07, 8), rubber, { x: 0.085, y: 0.15, rz: Math.PI / 2 }));
  root.add(mk(sph(0.014, 12, 8), rubber, { x: 0.125, y: 0.15 }));

  // optical tube assembly
  const scope = new THREE.Group();
  scope.position.set(0, 0.17, 0);
  root.add(scope);

  // saddle bracket clamping the tube
  scope.add(mk(rbox(0.1, 0.07, 0.11, 0.02, 3), darkMetal, { y: -0.005 }));

  // main tube (local +Y points at the objective)
  scope.add(mk(cyl(0.068, 0.068, 0.52, 36), navy, { y: 0.1 }));
  scope.add(mk(cyl(0.079, 0.079, 0.115, 36), darkMetal, { y: 0.395 }));
  scope.add(mk(torus(0.08, 0.007, 8, 36), gold, { y: 0.452, rx: Math.PI / 2 }));
  scope.add(mk(cyl(0.071, 0.071, 0.028, 36), gold, { y: 0.335 }));
  scope.add(mk(cyl(0.071, 0.071, 0.03, 36), white, { y: 0.05 }));
  // objective lens + glow
  const lens = mk(cyl(0.068, 0.068, 0.006, 36), glassMat, { y: 0.4515, cast: false });
  scope.add(lens);
  const objGlow = glowSprite('#9fd8ff', 0.34, 0.45);
  objGlow.position.set(0, 0.472, 0);
  scope.add(objGlow);

  // focuser + eyepiece + focus knob
  scope.add(mk(cyl(0.048, 0.054, 0.09, 28), silver, { y: -0.2 }));
  scope.add(mk(cyl(0.03, 0.036, 0.075, 24), darkMetal, { y: -0.28 }));
  scope.add(mk(torus(0.032, 0.006, 6, 24), gold, { y: -0.315, rx: Math.PI / 2 }));
  scope.add(mk(cyl(0.016, 0.016, 0.03, 12), darkMetal, { x: 0.058, y: -0.2, rz: Math.PI / 2 }));

  // finder scope on twin brackets
  scope.add(mk(cyl(0.021, 0.021, 0.16, 20), navy, { x: 0.092, y: 0.23, z: 0.01 }));
  scope.add(mk(cyl(0.024, 0.024, 0.03, 20), gold, { x: 0.092, y: 0.3, z: 0.01 }));
  scope.add(mk(rbox(0.07, 0.014, 0.024, 0.006, 2), darkMetal, { x: 0.05, y: 0.18, z: 0.01 }));
  scope.add(mk(rbox(0.07, 0.014, 0.024, 0.006, 2), darkMetal, { x: 0.05, y: 0.27, z: 0.01 }));

  // star twinkles around the objective
  const twinkles = [];
  const twDefs = [
    [0.07, 0.5, 0.08, 0.16, '#cfe9ff'],
    [-0.05, 0.56, -0.04, 0.12, '#ffffff'],
    [0.01, 0.63, 0.02, 0.1, '#ffe9b0'],
  ];
  for (const [x, y, z, size, col] of twDefs) {
    const s = glowSprite(col, size, 0.8);
    s.position.set(x, y, z);
    scope.add(s);
    twinkles.push({ s, size, ph: x * 20 + y * 13 });
  }

  scope.rotation.z = -0.56;
  group.rotation.y = -0.35;
  root.position.y = 0.03;
  root.scale.setScalar(0.94);
  group.add(halo('#8fb8ff', 1.3, 0.2));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    scope.rotation.z = -0.56 + Math.sin(t * 0.9) * 0.02;
    objGlow.material.opacity = 0.36 + 0.14 * Math.sin(t * 2.1);
    glassMat.emissiveIntensity = 0.6 + 0.2 * Math.sin(t * 2.1);
    for (const w of twinkles) {
      const k = 0.55 + 0.45 * Math.sin(t * 2.6 + w.ph);
      w.s.material.opacity = 0.35 + 0.55 * k;
      w.s.scale.setScalar(w.size * (0.75 + 0.5 * k));
    }
    acc += dt;
    if (acc > 0.24) {
      acc = 0;
      emitLocal(env, group, 0.24 + (Math.random() - 0.5) * 0.08, 0.56 + (Math.random() - 0.5) * 0.08, 0.03, {
        count: 1, colors: ['#cfe9ff', '#ffffff', '#ffe9b0'], speed: 0.1, up: 0.35, spread: 0.04, life: 1.2, size: 0.075, gravity: -0.1, drag: 0.5,
      });
    }
  };
  return group;
}
