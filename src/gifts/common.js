// N 普通 — twelve everyday "meh" gifts, hand-built with love (and a little pity).
import * as THREE from 'three';
import {
  MAT,
  TAU,
  basic,
  createBubbles,
  createSteam,
  cyl,
  emitLocal,
  glowSprite,
  lathe,
  mk,
  noiseTex,
  phys,
  rbox,
  seeded,
  shared,
  sph,
  std,
  sweep,
  tex,
  torus,
  tube,
} from './materials.js';
import { t as T, IS_EN, fitFont, sansFont } from '../i18n.js';

/* -------------------------------------------------- 冰镇无糖可乐 */

export function buildCola() {
  const group = new THREE.Group();
  const R = 0.2;
  const H = 0.56;

  const labelTex = tex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a0b0e';
    ctx.fillRect(0, 0, w, h);
    const design = (cx) => {
      ctx.save();
      ctx.translate(cx, 0);
      // red ribbon swoosh
      ctx.fillStyle = '#d81f2c';
      ctx.beginPath();
      ctx.moveTo(-w * 0.24, h * 0.6);
      ctx.bezierCurveTo(-w * 0.12, h * 0.28, -w * 0.03, h * 0.62, 0, h * 0.47);
      ctx.bezierCurveTo(w * 0.04, h * 0.3, w * 0.14, h * 0.5, w * 0.24, h * 0.3);
      ctx.lineTo(w * 0.24, h * 0.44);
      ctx.bezierCurveTo(w * 0.14, h * 0.66, w * 0.05, h * 0.46, 0, h * 0.66);
      ctx.bezierCurveTo(-w * 0.04, h * 0.84, -w * 0.13, h * 0.5, -w * 0.24, h * 0.82);
      ctx.closePath();
      ctx.fill();
      // big word mark
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 86px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ZERO', 0, h * 0.33);
      ctx.fillStyle = '#ff3b3b';
      ctx.font = 'bold 30px "Arial Black", Impact, sans-serif';
      ctx.fillText('SUGAR · COLA', 0, h * 0.47);
      ctx.fillStyle = '#f2f2f2';
      const colaWord = T('无糖可乐', 'SUGAR-FREE COLA');
      fitFont(ctx, colaWord, 34, 'bold', sansFont, 400);
      ctx.fillText(colaWord, 0, h * 0.79);
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillStyle = '#b9c0c9';
      ctx.fillText('0 kcal · 330 ml · ICE COLD', 0, h * 0.9);
      ctx.restore();
    };
    design(w * 0.25);
    design(w * 0.75);
  });

  const bodyMat = std({ map: labelTex, metalness: 0.62, roughness: 0.26, envMapIntensity: 1.25 });
  const body = mk(cyl(R, R, H, 56, true), bodyMat, { cast: true });
  group.add(body);

  // aluminum shoulder / base / lid
  const alu = std({ color: 0xd8dde2, metalness: 1, roughness: 0.22, envMapIntensity: 1.35 });
  const top = lathe(
    [
      [R, H / 2 - 0.002],
      [R, H / 2 + 0.022],
      [0.186, H / 2 + 0.048],
      [0.172, H / 2 + 0.064],
      [0.168, H / 2 + 0.07],
    ],
    56,
  );
  group.add(mk(top, alu));
  group.add(mk(torus(0.168, 0.007, 8, 56), alu, { y: H / 2 + 0.07, rx: Math.PI / 2 }));
  const lidMat = std({ color: 0xcfd4d9, metalness: 1, roughness: 0.3, envMapIntensity: 1.1 });
  group.add(mk(cyl(0.167, 0.167, 0.008, 48), lidMat, { y: H / 2 + 0.064 }));
  group.add(mk(torus(0.09, 0.006, 6, 32), alu, { y: H / 2 + 0.069, rx: Math.PI / 2, x: 0.03 }));
  // pull tab
  const tab = new THREE.Group();
  tab.add(mk(rbox(0.055, 0.008, 0.1, 0.003, 2), alu, { cast: false }));
  tab.add(mk(torus(0.022, 0.006, 6, 20), alu, { x: 0.024, y: 0.001, rx: Math.PI / 2, cast: false }));
  tab.position.set(-0.02, H / 2 + 0.072, 0.0);
  tab.rotation.y = 0.35;
  group.add(tab);
  const bottom = lathe(
    [
      [0.168, -H / 2 - 0.03],
      [0.182, -H / 2 - 0.02],
      [R, -H / 2 + 0.002],
    ],
    56,
  );
  group.add(mk(bottom, alu, { rx: Math.PI }));

  // condensation droplets
  const dropMat = phys({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.7,
    envMapIntensity: 2.3,
    depthWrite: false,
  });
  const dropGeo = sph(1, 10, 8);
  const rnd = seeded(21);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * TAU;
    const y = -H / 2 + 0.03 + rnd() * (H - 0.06);
    const s = 0.011 + rnd() * 0.013;
    const d = mk(dropGeo, dropMat, {
      x: Math.sin(a) * (R + 0.002),
      y,
      z: Math.cos(a) * (R + 0.002),
      sx: s * (0.8 + rnd() * 0.5),
      sy: s * (1.1 + rnd() * 0.9),
      sz: s * 0.42,
      cast: false,
    });
    d.rotation.y = a;
    d.rotation.z = (rnd() - 0.5) * 0.4;
    group.add(d);
  }

  // fizz bubbles
  const bubbles = createBubbles({
    count: 18,
    color: 0xffe9e0,
    radius: 0.31,
    radiusJitter: 0.09,
    yMin: -0.3,
    yMax: 0.48,
    size: 0.028,
    opacity: 0.34,
  });
  group.add(bubbles.group);

  group.userData.tick = (dt, t) => bubbles.update(dt, t);
  return group;
}

/* -------------------------------------------------- 街头热烤红薯 */

/* -------------------------------------------------- 落单的圣诞袜 */

export function buildStocking() {
  const group = new THREE.Group();
  const sway = new THREE.Group(); // pivot at the top cuff
  sway.position.y = 0.4;
  group.add(sway);
  const body = new THREE.Group();
  body.position.y = -0.4;
  sway.add(body);

  const shape = new THREE.Shape();
  shape.moveTo(-0.135, 0.33);
  shape.lineTo(0.135, 0.33);
  shape.lineTo(0.135, -0.04);
  shape.quadraticCurveTo(0.14, -0.13, 0.25, -0.16);
  shape.lineTo(0.31, -0.175);
  shape.quadraticCurveTo(0.39, -0.2, 0.385, -0.27);
  shape.quadraticCurveTo(0.37, -0.34, 0.27, -0.34);
  shape.lineTo(0.02, -0.34);
  shape.quadraticCurveTo(-0.145, -0.35, -0.145, -0.2);
  shape.lineTo(-0.14, 0.1);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.0375);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;

  // Normalized planar UVs + knitted jacquard texture
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  }
  uv.needsUpdate = true;

  const knit = tex(512, 1024, (ctx, w, h) => {
    // base red knit
    ctx.fillStyle = '#c0202e';
    ctx.fillRect(0, 0, w, h);
    // stitch rows
    const stitch = (alpha, color) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4;
      for (let y = 0; y < h; y += 13) {
        for (let x = (Math.round(y / 13) % 2) * 7; x < w; x += 14) {
          ctx.beginPath();
          ctx.moveTo(x - 4, y);
          ctx.lineTo(x, y + 8);
          ctx.lineTo(x + 4, y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    stitch(0.32, '#8f1420');
    stitch(0.16, '#ff8a8a');

    // white cuff band (top of canvas = top of sock)
    const band = (y0, y1, col = '#f4efe2') => {
      ctx.fillStyle = col;
      ctx.fillRect(0, y0, w, y1 - y0);
    };
    band(0, 96);
    ctx.fillStyle = '#d8d0bd';
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 4, 96);
    band(108, 122);
    // fair-isle snowflake band
    const flake = (cx, cy, r) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#f4efe2';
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
    for (let i = 0; i < 3; i++) flake(85 + i * 170, 215, 52);
    flake(256, 310, 26);
    // zigzag chevron rows
    ctx.strokeStyle = '#f4efe2';
    ctx.lineWidth = 7;
    for (const yy of [385, 415]) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) {
        const y = yy + ((x / 32) % 2 === 0 ? -14 : 14);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // scattered tiny snow dots
    ctx.fillStyle = '#f4efe2';
    for (let i = 0; i < 46; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * w, 470 + Math.random() * 430, 4 + Math.random() * 4, 0, TAU);
      ctx.fill();
    }
    // white heel (bottom-left) and toe (bottom-right)
    ctx.fillStyle = '#f4efe2';
    ctx.beginPath();
    ctx.ellipse(18, 905, 105, 150, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(500, 875, 130, 170, 0, 0, TAU);
    ctx.fill();
    // re-run stitches over white patches so they read as knit
    ctx.globalCompositeOperation = 'source-atop';
    stitch(0.12, '#6b4a3a');
    ctx.globalCompositeOperation = 'source-over';
  });

  const sockMat = std({ map: knit, roughness: 0.94, metalness: 0, envMapIntensity: 0.35 });
  const sock = mk(geo, sockMat);
  body.add(sock);

  // fluffy white cuff
  const fuzzTex = tex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f5f0e4';
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(5);
    for (let x = 0; x < w; x += 10) {
      ctx.fillStyle = `rgba(190,180,160,${0.25 + rnd() * 0.2})`;
      ctx.fillRect(x, 0, 3, h);
      ctx.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.3})`;
      ctx.fillRect(x + 5, 0, 3, h);
    }
  });
  const cuffMat = std({ map: fuzzTex, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  const cuff = mk(rbox(0.37, 0.13, 0.2, 0.055, 4), cuffMat, { y: 0.325, cast: true });
  body.add(cuff);
  // hanging loop
  const loopMat = std({ color: 0xf4efe2, roughness: 0.9 });
  body.add(mk(torus(0.045, 0.013, 8, 24, Math.PI), loopMat, { y: 0.395, x: -0.08, rz: 0.35 }));

  group.userData.tick = (dt, t) => {
    sway.rotation.z = Math.sin(t * 1.75) * 0.11;
    sway.rotation.x = Math.sin(t * 1.3 + 0.8) * 0.05;
  };
  return group;
}

/* -------------------------------------------------- 半卷透明胶带 */

export function buildTape() {
  const group = new THREE.Group();
  const roll = new THREE.Group();
  group.add(roll);

  // cardboard core (axis along Z)
  const coreTex = tex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ece7dc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8202e';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = '#2b6cb0';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) ctx.fillText('CLEAR TAPE · 48mm × 50m', 130 + i * 340, h * 0.56);
    ctx.fillStyle = '#c9bfa8';
    for (let x = 0; x < w; x += 26) ctx.fillRect(x, 0, 2, h);
  });
  const coreMat = std({ map: coreTex, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  const core = mk(cyl(0.148, 0.148, 0.15, 48, true), coreMat, { rx: Math.PI / 2 });
  roll.add(core);
  // cardboard rim rings
  const card = std({ color: 0xc8a877, roughness: 0.9 });
  roll.add(mk(torus(0.148, 0.007, 6, 48), card, { z: 0.075 }));
  roll.add(mk(torus(0.148, 0.007, 6, 48), card, { z: -0.075 }));

  // translucent cellophane body
  const film = phys({
    color: 0xfff4d2,
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.24,
    envMapIntensity: 2.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  roll.add(mk(cyl(0.292, 0.292, 0.15, 64, true), film, { rx: Math.PI / 2, cast: false }));

  // layered rings on both faces — the "half roll" look
  const layerMat = phys({
    color: 0xfff8e2,
    metalness: 0,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const radii = [0.172, 0.196, 0.22, 0.245, 0.268, 0.286];
  for (const z of [0.071, -0.071]) {
    for (let i = 0; i < radii.length; i++) {
      roll.add(mk(torus(radii[i], 0.0032, 5, 56), layerMat, { z, cast: false }));
    }
    // free edge of the outer wrap (partial arc)
    roll.add(mk(torus(0.291, 0.004, 5, 40, 3.85), layerMat, { z, rz: 0.4, cast: false }));
  }

  // outer partial wrap (leaves a gap where the tape has been used)
  const wrapGeo = new THREE.CylinderGeometry(0.297, 0.297, 0.148, 64, 1, true, 0.4, 3.85);
  const wrapMat = film.clone();
  wrapMat.opacity = 0.34;
  roll.add(mk(wrapGeo, wrapMat, { rx: Math.PI / 2, cast: false }));

  // peeling loose end: continues tangentially from the wrap edge, curling away from the roll
  {
    const len = 0.24;
    const thetaEnd = 4.25; // wraps end here (CylinderGeometry: x = r sinθ, z = r cosθ → world (r sinθ, -r cosθ))
    const P = new THREE.Vector2(0.297 * Math.sin(thetaEnd), -0.297 * Math.cos(thetaEnd));
    const tangent = new THREE.Vector2(Math.cos(thetaEnd), Math.sin(thetaEnd));
    const outward = new THREE.Vector2(Math.sin(thetaEnd), -Math.cos(thetaEnd));
    const g = new THREE.PlaneGeometry(len, 0.148, 16, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / len + 0.5;
      const w = p.getY(i);
      const along = u * len;
      const curl = u * u * 0.085;
      p.setXYZ(
        i,
        P.x + tangent.x * along + outward.x * curl,
        P.y + tangent.y * along + outward.y * curl,
        w + u * u * 0.06,
      );
    }
    g.computeVertexNormals();
    const stripMat = film.clone();
    stripMat.opacity = 0.4;
    stripMat.side = THREE.DoubleSide;
    const strip = new THREE.Mesh(g, stripMat);
    strip.castShadow = false;
    roll.add(strip);
  }

  roll.rotation.x = 0.04;
  roll.rotation.y = -0.12;
  group.rotation.x = -0.1;

  return group;
}

/* -------------------------------------------------- 2026 年度纯净空气 */

export function buildAir() {
  const group = new THREE.Group();
  const W = 0.42;
  const H = 0.3;
  const D = 0.42;

  const glassMat = phys({
    color: 0xdff1ff,
    metalness: 0,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 2.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frameMat = std({ color: 0xb9d2e4, metalness: 0.35, roughness: 0.28, envMapIntensity: 1.1 });

  const box = new THREE.Group();
  box.position.y = -0.08;
  group.add(box);

  // 5 faces of thin glass + edge frame
  const t = 0.008;
  const panels = [
    [W, H, t, 0, 0, D / 2],
    [W, H, t, 0, 0, -D / 2],
    [t, H, D, W / 2, 0, 0],
    [t, H, D, -W / 2, 0, 0],
    [W, t, D, 0, -H / 2, 0],
  ];
  for (const [w, h, d, x, y, z] of panels) {
    box.add(mk(new THREE.BoxGeometry(w, h, d), glassMat, { x, y, z, cast: false }));
  }
  const strut = 0.014;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box.add(mk(new THREE.BoxGeometry(strut, H, strut), frameMat, { x: (sx * W) / 2, y: 0, z: (sz * D) / 2, cast: false }));
    }
  }
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box.add(mk(new THREE.BoxGeometry(W, strut, strut), frameMat, { x: 0, y: (sy * H) / 2, z: (sz * D) / 2, cast: false }));
    }
    for (const sx of [-1, 1]) {
      box.add(mk(new THREE.BoxGeometry(strut, strut, D), frameMat, { x: (sx * W) / 2, y: (sy * H) / 2, z: 0, cast: false }));
    }
  }

  // popped-open lid hinged at the back top edge
  const lid = new THREE.Group();
  lid.position.set(0, H / 2, -D / 2);
  lid.rotation.x = -2.05; // flung open backwards
  box.add(lid);
  const lidPanel = mk(new THREE.BoxGeometry(W, t, D), glassMat, { z: D / 2, cast: false });
  lid.add(lidPanel);
  for (const sx of [-1, 1]) {
    lid.add(mk(new THREE.BoxGeometry(strut, strut, D), frameMat, { x: (sx * W) / 2, z: D / 2, cast: false }));
  }
  lid.add(mk(new THREE.BoxGeometry(W, strut, strut), frameMat, { z: D, y: 0, cast: false }));
  lid.add(mk(new THREE.BoxGeometry(W, strut, strut), frameMat, { z: 0.012, y: 0, cast: false }));
  // hinge cylinders
  for (const sx of [-0.12, 0.12]) {
    box.add(mk(cyl(0.012, 0.012, 0.07, 12), frameMat, { x: sx, y: H / 2 + 0.004, z: -D / 2, rz: Math.PI / 2, cast: false }));
  }

  // certificate label on the front panel
  const labelTex = tex(512, 300, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#e6f1fb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9cc3e6';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#1f4f7a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('PURE AIR', w / 2, 92);
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillStyle = '#2f7ec4';
    ctx.fillText('2026', w / 2, 186);
    ctx.fillStyle = '#3a6c93';
    const airLabel = T('年度纯净空气 · 限定版', '2026 Pure Air · Limited Edition');
    fitFont(ctx, airLabel, 26, 'bold', sansFont, 440);
    ctx.fillText(airLabel, w / 2, 232);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = '#7a9bb5';
    ctx.fillText('0 kcal · 0 kg · NET WT 0.00 g', w / 2, 266);
  });
  const labelMat = std({ map: labelTex, roughness: 0.7, metalness: 0, envMapIntensity: 0.4 });
  box.add(mk(new THREE.PlaneGeometry(0.3, 0.176), labelMat, { z: D / 2 + 0.006, y: -0.015, cast: false }));

  // 两缕白雾
  const wispA = createSteam({
    count: 5,
    color: '#f2f9ff',
    x: -0.07,
    y: 0.02,
    z: 0.02,
    spread: 0.05,
    rise: 0.62,
    size: 0.19,
    grow: 1.6,
    opacity: 0.6,
    duration: 2.2,
    sway: 0.05,
  });
  const wispB = createSteam({
    count: 5,
    color: '#eef7ff',
    x: 0.075,
    y: -0.03,
    z: -0.02,
    spread: 0.05,
    rise: 0.68,
    size: 0.17,
    grow: 1.7,
    opacity: 0.5,
    duration: 2.7,
    sway: 0.04,
  });
  group.add(wispA.group, wispB.group);

  group.userData.tick = (dt, t) => {
    wispA.update(dt, t);
    wispB.update(dt, t);
  };
  return group;
}

/* -------------------------------------------------- 深夜桶装泡面 */

export function buildNoodles() {
  const group = new THREE.Group();
  const rTop = 0.235;
  const rBot = 0.17;
  const H = 0.46;

  const labelTex = tex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f6f0e2';
    ctx.fillRect(0, 0, w, h);
    const design = (cx) => {
      ctx.save();
      ctx.translate(cx, 0);
      // top red band
      ctx.fillStyle = '#c8202e';
      ctx.fillRect(-w * 0.25, 0, w * 0.5, h * 0.16);
      ctx.fillStyle = '#ffe9a8';
      const nodBrand = T('深夜泡面', 'MIDNIGHT NOODLES');
      fitFont(ctx, nodBrand, 46, 'bold', sansFont, w * 0.5 - 40);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nodBrand, 0, h * 0.085);
      // lower red field
      ctx.fillStyle = '#c8202e';
      ctx.fillRect(-w * 0.25, h * 0.62, w * 0.5, h * 0.38);
      // bowl
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, h * 0.6, w * 0.17, h * 0.16, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#8a1d10';
      ctx.beginPath();
      ctx.ellipse(0, h * 0.6, w * 0.155, h * 0.12, 0, 0, TAU);
      ctx.fill();
      // noodle swirls
      ctx.strokeStyle = '#ffd35a';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 26; i++) {
          const a = (i / 26) * TAU * 1.3 + k * 0.5;
          const rr = (0.035 + 0.026 * k) * w * (0.6 + 0.4 * Math.sin(i * 0.9 + k));
          const x = Math.cos(a) * rr;
          const y = Math.sin(a) * rr * 0.42 + h * 0.6 - 8;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // toppings
      ctx.fillStyle = '#4aa64a';
      for (const [dx, dy] of [[-24, -16], [16, 8], [30, -14], [-6, 10]]) {
        ctx.beginPath();
        ctx.arc(dx, h * 0.6 + dy, 5, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#e8342a';
      for (const [dx, dy] of [[-34, 6], [8, -20]]) {
        ctx.beginPath();
        ctx.arc(dx, h * 0.6 + dy, 6, 0, TAU);
        ctx.fill();
      }
      // big title
      ctx.fillStyle = '#c8202e';
      const nodTitle = T('红烧牛肉', 'BRAISED BEEF');
      fitFont(ctx, nodTitle, 92, '900', sansFont, w * 0.5 - 56);
      ctx.fillText(nodTitle, 0, h * 0.34);
      ctx.fillStyle = '#2b2b2b';
      ctx.font = 'bold 34px "Arial Black", Arial, sans-serif';
      ctx.fillText('MIDNIGHT NOODLES', 0, h * 0.48);
      ctx.fillStyle = '#fff3d0';
      const nodSub = T('凌晨两点 · 大桶装', '2 A.M. · Big Bucket');
      fitFont(ctx, nodSub, 30, 'bold', sansFont, w * 0.5 - 60);
      ctx.fillText(nodSub, 0, h * 0.75);
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText('BIG BUCKET · 120 g', 0, h * 0.86);
      ctx.restore();
    };
    design(w * 0.25);
    design(w * 0.75);
  });
  const cupMat = std({ map: labelTex, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 });
  group.add(mk(cyl(rTop, rBot, H, 48, true), cupMat, { y: -0.07 }));

  // paper rim + inside wall
  const paperWhite = std({ color: 0xf4efe3, roughness: 0.7, side: THREE.DoubleSide });
  group.add(mk(torus(rTop - 0.002, 0.014, 8, 48), paperWhite, { y: 0.16, rx: Math.PI / 2 }));
  const innerMat = std({ color: 0x4a3524, roughness: 0.8, side: THREE.DoubleSide });
  group.add(mk(cyl(rTop - 0.012, rBot - 0.01, H - 0.04, 40, true), innerMat, { y: -0.075 }));
  group.add(mk(new THREE.CircleGeometry(rBot - 0.006, 32), paperWhite, { y: -0.3, rx: Math.PI / 2 }));

  // broth & noodles mound
  const brothMat = std({ color: 0x8a4a1c, roughness: 0.25, metalness: 0.05, envMapIntensity: 0.9 });
  group.add(mk(new THREE.CircleGeometry(rTop - 0.015, 40), brothMat, { y: 0.095, rx: -Math.PI / 2 }));

  // 面条和配菜整体压低：最高点离盖底（y=0.174）留 1.5 cm 以上，不再顶穿锡纸盖
  const noodleMat = std({ color: 0xf4c64e, roughness: 0.48, metalness: 0.02, envMapIntensity: 0.6, emissive: new THREE.Color(0x6a3c00), emissiveIntensity: 0.12 });
  for (let k = 0; k < 6; k++) {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU;
      const rr = 0.06 + 0.075 * Math.abs(Math.sin(i * 0.42 + k * 0.7)) + k * 0.012;
      pts.push([Math.cos(a) * rr, 0.105 + 0.02 * Math.sin(a * 5 + k) + k * 0.004, Math.sin(a) * rr]);
    }
    group.add(mk(tube(pts, 0.013, { tubular: 60, radial: 6, closed: true }), noodleMat));
  }
  // toppings
  const scallion = std({ color: 0x4fb04a, roughness: 0.6 });
  const chili = std({ color: 0xd8302a, roughness: 0.5 });
  const beef = std({ color: 0x6a3a20, roughness: 0.7 });
  const rnd = seeded(9);
  for (let i = 0; i < 10; i++) {
    const a = rnd() * TAU;
    const r = rnd() * 0.15;
    group.add(mk(sph(0.014, 8, 6), scallion, { x: Math.cos(a) * r, y: 0.142 + rnd() * 0.008, z: Math.sin(a) * r, sy: 0.5, cast: false }));
  }
  for (let i = 0; i < 3; i++) {
    const a = rnd() * TAU;
    const r = 0.05 + rnd() * 0.09;
    group.add(mk(sph(0.018, 10, 8), chili, { x: Math.cos(a) * r, y: 0.148, z: Math.sin(a) * r, sy: 0.4, cast: false }));
  }
  for (let i = 0; i < 4; i++) {
    const a = rnd() * TAU;
    const r = 0.04 + rnd() * 0.09;
    group.add(mk(rbox(0.035, 0.02, 0.028, 0.008, 2), beef, { x: Math.cos(a) * r, y: 0.144, z: Math.sin(a) * r, ry: rnd() * 3, cast: false }));
  }

  // 锡纸盖：一整片连着的撕开造型——
  // 圆盖在前方沿一条弦线切开，后 240° 弧 + 直线弦边平铺在卷边上（y 略高于卷边顶 0.174，不切进卷边）；
  // 切下的前半圈半圆扇形从弦线整条边连着折起（不是只碰两个角）、向上卷成盖舌：
  // 卷曲面是原扇形的等距弯折，贴图坐标沿用原平面位置，所以折线处红环/印字连续；盖舌背面是银色锡纸。
  const lidR = rTop + 0.004;
  const LID_Y = 0.1765;
  const LID_T = 0.0025; // 锡纸厚度
  const peelHalf = Math.PI / 3; // 撕开扇形半角 60°，朝 +z 前方
  const chordZ = lidR * Math.cos(peelHalf);
  // 盖和叉子整体绕 Y 转一点：默认正面视角就能看清平铺盖上的印字和敞口
  const lidGroup = new THREE.Group();
  lidGroup.rotation.y = 0.78;
  group.add(lidGroup);
  const lidTex = tex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#dfe4ea');
    g.addColorStop(0.5, '#f7f9fb');
    g.addColorStop(1, '#c4cbd4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 红色圆环（底部一段随扇形卷到盖舌上，折线处图案连续）
    ctx.strokeStyle = '#c8202e';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 222, 0, TAU);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8202e';
    // 印字略偏画布左前，避开卷起盖舌的遮挡
    const tx = w / 2 - 36;
    if (IS_EN) {
      fitFont(ctx, 'MIDNIGHT', 70, '900', sansFont, 320);
      ctx.fillText('MIDNIGHT', tx, 192);
      fitFont(ctx, 'NOODLES', 70, '900', sansFont, 320);
      ctx.fillText('NOODLES', tx, 258);
      ctx.fillStyle = '#555';
      fitFont(ctx, 'PEEL HERE ▸ READY TO EAT', 24, 'bold', sansFont, 330);
      ctx.fillText('PEEL HERE ▸ READY TO EAT', tx, 316);
    } else {
      ctx.font = '900 78px "PingFang SC", "Microsoft YaHei", "Arial Black", sans-serif';
      ctx.fillText('深夜泡面', tx, 234);
      ctx.fillStyle = '#555';
      ctx.font = 'bold 30px Arial, sans-serif';
      ctx.fillText('PEEL HERE ▸ 掀开即食', tx, 298);
    }
    // 画布底部扇形区域（撕开的盖舌）印字，卷起后从上方/后方可见
    ctx.fillStyle = '#c8202e';
    fitFont(ctx, 'PEEL HERE ▸', 30, 'bold', sansFont, 250);
    ctx.fillText('PEEL HERE ▸', w / 2, 424);
  });
  const foilTop = std({ map: lidTex, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 });
  const foilBack = std({ color: 0xe2e6ea, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.4 });
  // 平铺部分：整圆沿弦线 z = chordZ 切开（保留后半 240° 弧 + 直线弦边，弦线就是盖舌的折轴），
  // 贴在卷边顶上（下方垫一层银色底面）；贴图 uv 与原整圆盖一致，折线处图案与盖舌连续
  {
    const N = 48;
    const beta0 = Math.PI / 2 + peelHalf; // 弦线左端 (-xc, chordZ)
    const span = TAU - 2 * peelHalf; // 绕背面 240° 弧到弦线右端 (+xc, chordZ)
    const pos = [0, LID_Y, 0];
    const uv = [0.5, 0.5];
    const idx = [];
    for (let k = 0; k <= N; k++) {
      const b = beta0 + (span * k) / N;
      const x = lidR * Math.cos(b);
      const z = lidR * Math.sin(b);
      pos.push(x, LID_Y, z);
      uv.push(0.5 + x / (2 * lidR), 0.5 - z / (2 * lidR));
    }
    for (let k = 0; k < N; k++) idx.push(0, k + 2, k + 1); // 俯视逆时针 → 法线 +y
    idx.push(0, 1, N + 1); // 圆心到整条弦线的三角补片：把半圆口补成直边
    const mkLidFace = (y, flip, withUv) => {
      const p = pos.slice();
      for (let i = 1; i < p.length; i += 3) p[i] = y;
      const ix = idx.slice();
      if (flip) {
        for (let i = 0; i < ix.length; i += 3) {
          const t = ix[i + 1];
          ix[i + 1] = ix[i + 2];
          ix[i + 2] = t;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      if (withUv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      return geo;
    };
    lidGroup.add(mk(mkLidFace(LID_Y, false, true), foilTop));
    lidGroup.add(mk(mkLidFace(LID_Y - LID_T, true, false), foilBack, { cast: false }));
  }
  // 盖沿：一圈薄薄的锡纸边，封住盖与卷边之间的缝
  lidGroup.add(mk(new THREE.CylinderGeometry(lidR, lidR, LID_T + 0.0015, 48, 1, true, peelHalf - TAU, TAU - 2 * peelHalf), foilBack, { y: LID_Y - LID_T / 2, cast: false }));
  // 卷起的盖舌：以弦线为折轴，按弧长 d 向上、向后卷（曲率 FLAP_K），
  // 边界沿原扇形圆弧收拢；法线解析给出，折线处与平铺面法线一致
  {
    const FLAP_K = 22; // 卷曲半径 ≈ 4.5 cm
    const xc = lidR * Math.sin(peelHalf);
    const nx = 24;
    const nd = 14;
    const top = { pos: [], uv: [], nor: [], idx: [] };
    const back = { pos: [], nor: [], idx: [] };
    for (let i = 0; i <= nx; i++) {
      const x = -xc + (2 * xc * i) / nx;
      const dMax = Math.max(0.0015, Math.sqrt(lidR * lidR - x * x) - chordZ);
      for (let j = 0; j <= nd; j++) {
        const d = (dMax * j) / nd;
        const a = FLAP_K * d;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const y = LID_Y + (1 - ca) / FLAP_K;
        const z = chordZ + sa / FLAP_K;
        top.pos.push(x, y, z);
        top.nor.push(0, ca, -sa);
        top.uv.push(0.5 + x / (2 * lidR), 0.5 - (chordZ + d) / (2 * lidR));
        back.pos.push(x, y - LID_T * ca, z + LID_T * sa);
        back.nor.push(0, -ca, sa);
      }
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nd; j++) {
        const a = i * (nd + 1) + j;
        const b = a + 1;
        const c = a + nd + 1;
        const e = c + 1;
        top.idx.push(a, b, c, b, e, c);
        back.idx.push(a, c, b, b, c, e);
      }
    }
    const makeGeo = (s, withUv) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
      if (withUv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
      geo.setIndex(s.idx);
      return geo;
    };
    lidGroup.add(mk(makeGeo(top, true), foilTop));
    lidGroup.add(mk(makeGeo(back, false), foilBack, { cast: false }));
  }

  // plastic fork：从前方敞口处的面条里斜插出来，朝右上、略朝前；
  // 叉柄穿过敞口扇形（离弦线盖舌、平铺盖、卷边的距离都在 2 cm 以上），叉齿朝上
  {
    const forkMat = std({ color: 0xf6f4ee, roughness: 0.36, metalness: 0, envMapIntensity: 0.7 });
    const fork = new THREE.Group();
    fork.add(mk(rbox(0.032, 0.34, 0.012, 0.005, 2), forkMat));
    fork.add(mk(rbox(0.062, 0.05, 0.012, 0.006, 2), forkMat, { y: 0.185 }));
    for (let i = 0; i < 4; i++) {
      fork.add(mk(rbox(0.011, 0.075, 0.01, 0.004, 2), forkMat, { x: -0.022 + i * 0.0147, y: 0.24 }));
    }
    fork.position.set(0.11, 0.235, 0.2);
    fork.rotation.set(0.45, 0.25, -0.58);
    lidGroup.add(fork);
  }

  // steam
  const steam = createSteam({
    count: 9,
    color: '#fff8ee',
    x: -0.03,
    y: 0.19,
    z: 0.0,
    spread: 0.15,
    rise: 0.58,
    size: 0.22,
    grow: 1.6,
    opacity: 0.34,
    duration: 2.5,
    sway: 0.06,
  });
  group.add(steam.group);

  group.userData.tick = (dt, t) => steam.update(dt, t);
  return group;
}

/* -------------------------------------------------- 打死结的数据线 */

// USB-C plug built along +Y; y = 0 is where the cable enters the strain relief.
function makeTypeC(whiteMat, metalMat, slotMat) {
  const g = new THREE.Group();
  // ribbed strain relief sleeve that swallows the cable end
  g.add(mk(cyl(0.023, 0.03, 0.058, 18), whiteMat, { y: 0.02 }));
  for (let i = 0; i < 3; i++) {
    g.add(mk(torus(0.0275 + i * 0.0022, 0.0055, 8, 20), whiteMat, { y: 0.014 + i * 0.017, rx: Math.PI / 2 }));
  }
  // smooth white capsule housing (classic USB-C connector)
  g.add(mk(rbox(0.084, 0.118, 0.048, 0.023, 4), whiteMat, { y: 0.108 }));
  // slim polished collar
  g.add(mk(rbox(0.062, 0.014, 0.036, 0.006, 2), metalMat, { y: 0.172 }));
  // metal USB-C tongue
  g.add(mk(rbox(0.058, 0.05, 0.03, 0.014, 3), metalMat, { y: 0.198 }));
  // dark contact slot on both flat faces of the tongue
  for (const sz of [-1, 1]) {
    g.add(mk(rbox(0.04, 0.014, 0.004, 0.002, 1), slotMat, { y: 0.2, z: sz * 0.0145, cast: false }));
  }
  return g;
}

export function buildCable() {
  const group = new THREE.Group();
  const cableMat = phys({
    color: 0xd2d9e2,
    metalness: 0,
    roughness: 0.48,
    clearcoat: 0.35,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.7,
  });
  const metalMat = std({ color: 0xd2d8df, metalness: 1, roughness: 0.22, envMapIntensity: 1.35 });
  const slotMat = std({ color: 0x1a1d22, roughness: 0.62 });

  // One continuous cable: plug A -> tail -> a full trefoil knot -> tail -> plug B.
  // The trefoil is spliced open at its bottom "neck"; both tails grow straight out of
  // the splice tangentially, so the tube is a single unbroken Catmull-Rom curve.
  const S = 0.086;
  const TILT = 0.26; // lean the knot back a touch so the face looks at the camera
  const cosT = Math.cos(TILT);
  const sinT = Math.sin(TILT);
  const K = (u) => {
    const x = (Math.sin(u) + 2 * Math.sin(2 * u)) * S;
    const y = (Math.cos(u) - 2 * Math.cos(2 * u) + 0.5) * S;
    const z = -1.3 * Math.sin(3 * u) * S;
    // rotate about X: top leans toward the viewer
    return new THREE.Vector3(x, y * cosT - z * sinT, y * sinT + z * cosT);
  };

  // The bottom arc of the trefoil (u in [2.6, 2π-2.6]) is left out: the two remaining
  // ends sit low-left and low-right of the knot and the tails simply continue out of them.
  const dK = 0.012;
  const tan = (u) => K(u + dK).sub(K(u - dK)).normalize();
  const U_R = TAU - 2.6; // right-lower end; the knot leaves it heading up
  const U_L = 2.6 + TAU; // left-lower end; the knot arrives here heading down
  const R = K(U_R);
  const L = K(U_L);
  const tR = tan(U_R);
  const tL = tan(U_L);

  const P = [];
  const push = (v) => P.push(v.clone());
  // point at `dist` along dir from base, plus a cartesian nudge
  const off = (base, dir, dist, dx, dy, dz) =>
    base.clone().addScaledVector(dir, dist).add(new THREE.Vector3(dx, dy, dz));

  // ---- tail B: plug B -> up into R (tR points up, so negative distances go down)
  push(off(R, tR, -0.205, 0.13, 0.01, -0.005));
  push(off(R, tR, -0.155, 0.08, 0.005, 0.0));
  push(off(R, tR, -0.1, 0.04, 0.0, 0.005));
  push(off(R, tR, -0.05, 0.012, 0.0, 0.004));

  // ---- knot arc: u from U_R increasing all the way round to U_L
  const KN = 150;
  for (let i = 0; i <= KN; i++) {
    P.push(K(U_R + ((U_L - U_R) * i) / KN));
  }

  // ---- tail A: out of L heading down, bowing out to the left
  push(off(L, tL, 0.045, -0.005, 0.0, -0.005));
  push(off(L, tL, 0.09, -0.03, 0.0, -0.005));
  push(off(L, tL, 0.15, -0.075, 0.005, 0.01));
  push(off(L, tL, 0.205, -0.13, 0.012, 0.02));

  const curve = new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0.5);
  const tubeGeo = new THREE.TubeGeometry(curve, 520, 0.0245, 12, false);
  group.add(mk(tubeGeo, cableMat));

  // rounded end caps tucked under the plugs
  const capA = mk(sph(0.0245, 14, 10), cableMat, {});
  capA.position.copy(P[0]);
  group.add(capA);
  const capB = mk(sph(0.0245, 14, 10), cableMat, {});
  capB.position.copy(P[P.length - 1]);
  group.add(capB);

  // plugs oriented along the end tangents, overlapping the tube ends slightly
  const up = new THREE.Vector3(0, 1, 0);
  const placePlug = (pos, dir) => {
    const plug = makeTypeC(cableMat, metalMat, slotMat);
    plug.position.copy(pos);
    plug.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    group.add(plug);
  };
  const dirA = P[1].clone().sub(P[0]).normalize(); // cable leaves P[0] this way -> plug points opposite
  const dirB = P[P.length - 1].clone().sub(P[P.length - 3]).normalize(); // cable runs into the last plug
  placePlug(P[0].clone().addScaledVector(dirA, 0.022), dirA.clone().negate());
  placePlug(P[P.length - 1].clone().addScaledVector(dirB, -0.022), dirB);

  // recenter: knot center around (0, 0.02), whole cable within ~[-0.5, 0.5]^2
  const cy = -0.02;
  group.children.forEach((c) => {
    c.position.y += cy;
  });
  group.rotation.z = 0.16;
  group.rotation.x = 0.06;
  group.position.y = 0.06;
  return group;
}

/* -------------------------------------------------- 单只荧光绿洞洞鞋 */

export function buildClog() {
  const group = new THREE.Group();
  const shoe = new THREE.Group();
  shoe.position.y = 0.17;
  shoe.rotation.y = -0.42;
  group.add(shoe);

  const neon = phys({
    color: 0x58e000,
    metalness: 0.02,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
    emissive: new THREE.Color(0x1a4d00),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide,
  });
  const holeMat = std({ color: 0x092002, roughness: 0.9 });
  const trimMat = std({ color: 0x44a30a, roughness: 0.6 });
  const insoleMat = std({ color: 0x36800a, roughness: 0.85 });

  // ---- profile -------------------------------------------------------
  // design space: toe at +x, heel at -x, sole bottom at y = -0.311
  const L = 0.36;
  const Y0 = -0.202; // where the upper meets the sole
  const halfW = (x) => {
    const t = Math.max(-1, Math.min(1, x / L));
    const e = Math.sqrt(Math.max(0, 1 - t * t));
    return 0.132 * e * (1 - 0.13 * Math.exp(-Math.pow((t + 0.22) / 0.17, 2)));
  };
  const upperW = (x) => Math.max(0.0005, halfW(x) - 0.01);
  // cross-section height H(x) of the upper (0 at both tips → rounded toe / heel)
  const HK = [
    [-0.359, 0.006],
    [-0.35, 0.05],
    [-0.338, 0.098],
    [-0.305, 0.132],
    [-0.24, 0.146],
    [-0.13, 0.15],
    [-0.03, 0.156],
    [0.05, 0.168],
    [0.13, 0.172],
    [0.21, 0.166],
    [0.285, 0.142],
    [0.33, 0.11],
    [0.35, 0.062],
    [0.359, 0.006],
  ];
  const H = (x) => {
    const n = HK.length;
    if (x <= HK[0][0]) return HK[0][1];
    if (x >= HK[n - 1][0]) return HK[n - 1][1];
    let i = 0;
    while (i < n - 2 && x > HK[i + 1][0]) i++;
    const p0 = HK[Math.max(0, i - 1)];
    const p1 = HK[i];
    const p2 = HK[i + 1];
    const p3 = HK[Math.min(n - 1, i + 2)];
    const u = (x - p1[0]) / (p2[0] - p1[0]);
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * (p2[0] - p1[0]);
    const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * (p2[0] - p1[0]);
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * p1[1] +
      (u3 - 2 * u2 + u) * m1 +
      (-2 * u3 + 3 * u2) * p2[1] +
      (u3 - u2) * m2
    );
  };
  const smooth01 = (u) => {
    u = Math.max(0, Math.min(1, u));
    return u * u * (3 - 2 * u);
  };
  // foot-entry opening between the heel counter and the instep
  const OPEN_B = -0.315;
  const OPEN_A = 0.055;
  const OPEN_ANG = 0.9;
  const rimPhi = (x) => {
    const t = (x - OPEN_B) / (OPEN_A - OPEN_B);
    if (t <= 0 || t >= 1) return Math.PI / 2;
    const a = OPEN_ANG * Math.min(smooth01(t / 0.16), smooth01((1 - t) / 0.16));
    return Math.PI / 2 - a;
  };
  const surf = (x, phi, out = new THREE.Vector3()) =>
    out.set(x, Y0 + H(x) * Math.sin(phi), upperW(x) * Math.cos(phi));
  const surfN = (x, phi) => {
    const e = 1e-3;
    const tx = surf(x + e, phi).sub(surf(x - e, phi));
    const tp = surf(x, phi + e).sub(surf(x, phi - e));
    const n = tp.cross(tx).normalize();
    if (n.y * Math.sin(phi) + n.z * Math.cos(phi) < 0) n.negate();
    return n;
  };

  // ---- sole: thick foot-shaped slab with rounded edge ----------------
  const outline = (scale) => {
    const pts = [];
    const N = 72;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const x = L * Math.cos(a);
      pts.push(new THREE.Vector2(x * scale, halfW(x) * Math.sin(a) * scale));
    }
    return pts;
  };
  const soleGeo = new THREE.ExtrudeGeometry(new THREE.Shape(outline(1)), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  soleGeo.rotateX(-Math.PI / 2);
  soleGeo.translate(0, -0.28, 0);
  shoe.add(mk(soleGeo, neon, {}));

  // darker rubber outsole hugging the sole outline
  const treadGeo = new THREE.ExtrudeGeometry(new THREE.Shape(outline(0.94)), {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  treadGeo.rotateX(-Math.PI / 2);
  treadGeo.translate(0, -0.309, 0);
  shoe.add(mk(treadGeo, trimMat, { cast: false }));

  // footbed visible through the opening
  const insoleGeo = new THREE.ExtrudeGeometry(new THREE.Shape(outline(0.9)), { depth: 0.014, bevelEnabled: false });
  insoleGeo.rotateX(-Math.PI / 2);
  insoleGeo.translate(0, -0.19, 0);
  shoe.add(mk(insoleGeo, insoleMat, { cast: false }));

  // ---- upper shell: toe box + heel counter, open at the ankle --------
  const NX = 56;
  const M = 18;
  const X0 = -0.359;
  const X1 = 0.359;
  const gridGeo = (back) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= NX; i++) {
      const x = X0 + ((X1 - X0) * i) / NX;
      const pr = rimPhi(x);
      for (let j = 0; j <= M; j++) {
        const phi = back ? Math.PI - pr + (pr * j) / M : (pr * j) / M;
        const p = surf(x, phi);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < M; j++) {
        const a = i * (M + 1) + j;
        const b = a + 1;
        const c = a + (M + 1);
        const d = c + 1;
        if (!back) idx.push(a, c, b, c, d, b);
        else idx.push(a, d, b, a, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  shoe.add(mk(gridGeo(false), neon, {}));
  shoe.add(mk(gridGeo(true), neon, {}));

  // rolled collar rim around the opening
  const rimPts = [];
  const RN = 24;
  for (let i = 0; i <= RN; i++) {
    const x = OPEN_B + ((OPEN_A - OPEN_B) * i) / RN;
    rimPts.push(surf(x, rimPhi(x)).add(new THREE.Vector3(0, 0.002, 0)));
  }
  for (let i = RN - 1; i >= 1; i--) {
    const x = OPEN_B + ((OPEN_A - OPEN_B) * i) / RN;
    rimPts.push(surf(x, Math.PI - rimPhi(x)).add(new THREE.Vector3(0, 0.002, 0)));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true, 'catmullrom', 0.5);
  shoe.add(mk(new THREE.TubeGeometry(rimCurve, 150, 0.0115, 8, true), neon, {}));

  // ---- molded ventilation holes (surface-conforming ring + recess) ---
  const Z = new THREE.Vector3(0, 0, 1);
  const T = Math.PI / 2;
  const spAt = (x, phi) => Math.hypot(upperW(x) * Math.sin(phi), H(x) * Math.cos(phi));
  // section angle whose arc length from the top centre (φ = π/2) equals s; +s → −z side
  const phiAtArc = (x, s) => {
    if (!s) return T;
    const sg = s > 0 ? 1 : -1;
    let phi = T;
    let rem = Math.abs(s);
    for (let n = 0; n < 240 && rem > 1e-4; n++) {
      const d = 0.01 * sg;
      const ds = spAt(x, phi + d / 2) * 0.01;
      if (ds >= rem) {
        phi += d * (rem / ds);
        rem = 0;
      } else {
        phi += d;
        rem -= ds;
      }
    }
    return phi;
  };
  const addHole = (x0, s, r = 0.0165) => {
    const phi0 = phiAtArc(x0, s);
    const sp = Math.max(0.01, spAt(x0, phi0));
    const at = (du, dv, lift) => {
      const xx = x0 + du;
      const pp = phi0 + dv / sp;
      return surf(xx, pp).addScaledVector(surfN(xx, pp), lift);
    };
    // dark recessed patch
    const K = 20;
    const c = at(0, 0, 0.0012);
    const dPos = [c.x, c.y, c.z];
    const dIdx = [];
    for (let k = 0; k < K; k++) {
      const th = (k / K) * TAU;
      const q = at(Math.cos(th) * r * 0.95, Math.sin(th) * r * 0.95, 0.0012);
      dPos.push(q.x, q.y, q.z);
    }
    for (let k = 0; k < K; k++) dIdx.push(0, 1 + k, 1 + ((k + 1) % K));
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    dGeo.setIndex(dIdx);
    dGeo.computeVertexNormals();
    shoe.add(mk(dGeo, holeMat, { cast: false }));
    // raised molded ring hugging the surface
    const K2 = 22;
    const RS = 7;
    const tube = 0.0048;
    const cPts = [];
    for (let k = 0; k < K2; k++) {
      const th = (k / K2) * TAU;
      cPts.push(at(Math.cos(th) * r, Math.sin(th) * r, 0.0018));
    }
    const rPos = [];
    const rIdx = [];
    const t = new THREE.Vector3();
    const n = new THREE.Vector3();
    const b = new THREE.Vector3();
    const n2 = new THREE.Vector3();
    for (let k = 0; k < K2; k++) {
      const p = cPts[k];
      t.copy(cPts[(k + 1) % K2]).sub(cPts[(k + K2 - 1) % K2]).normalize();
      const th = (k / K2) * TAU;
      n.copy(surfN(x0 + Math.cos(th) * r, phi0 + (Math.sin(th) * r) / sp));
      b.crossVectors(t, n).normalize();
      n2.crossVectors(b, t).normalize();
      for (let j = 0; j < RS; j++) {
        const a = (j / RS) * TAU;
        const ca = Math.cos(a) * tube;
        const sa = Math.sin(a) * tube;
        rPos.push(p.x + n2.x * ca + b.x * sa, p.y + n2.y * ca + b.y * sa, p.z + n2.z * ca + b.z * sa);
      }
    }
    for (let k = 0; k < K2; k++) {
      for (let j = 0; j < RS; j++) {
        const a = k * RS + j;
        const b2 = k * RS + ((j + 1) % RS);
        const c2 = ((k + 1) % K2) * RS + j;
        const e2 = ((k + 1) % K2) * RS + ((j + 1) % RS);
        rIdx.push(a, c2, b2, b2, c2, e2);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rGeo.setIndex(rIdx);
    rGeo.computeVertexNormals();
    shoe.add(mk(rGeo, neon, { cast: false }));
  };
  // staggered rows across the vamp (s = arc distance from the top centre)
  for (const s of [0, -0.05, 0.05, -0.1, 0.1]) addHole(0.165, s);
  for (const s of [-0.025, 0.025, -0.075, 0.075]) addHole(0.235, s);
  for (const s of [0, -0.05, 0.05]) addHole(0.3, s);
  // side vents low on both quarters
  for (const s of [-0.15, 0.15]) {
    addHole(0.075, s);
    addHole(0.14, s);
  }

  // ---- heel strap: flat band wrapping the back of the heel -----------
  const flatBand = (pts, halfWidth, halfThick, tubular = 72, radial = 10) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      false,
      'catmullrom',
      0.5,
    );
    const frames = curve.computeFrenetFrames(tubular, false);
    const pos = [];
    const idx = [];
    const P = new THREE.Vector3();
    for (let i = 0; i <= tubular; i++) {
      const u = i / tubular;
      curve.getPointAt(u, P);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const k = Math.min(1, 0.45 + 5 * Math.min(u, 1 - u));
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * TAU;
        const c = Math.cos(a) * halfThick * k;
        const s = Math.sin(a) * halfWidth * k;
        pos.push(P.x + B.x * s + N.x * c, P.y + B.y * s + N.y * c, P.z + B.z * s + N.z * c);
      }
    }
    for (let i = 0; i < tubular; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * radial + j;
        const b = i * radial + ((j + 1) % radial);
        const c = a + radial;
        const d = b + radial;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  const strapLo = [
    [-0.195, 0.048, 0.092],
    [-0.246, 0.056, 0.101],
    [-0.294, 0.066, 0.09],
    [-0.33, 0.074, 0.064],
    [-0.355, 0.08, 0.033],
    [-0.364, 0.082, 0],
  ];
  const strapPts = [
    ...strapLo.map(([x, dy, z]) => [x, Y0 + dy, z]),
    ...strapLo.slice(0, -1).reverse().map(([x, dy, z]) => [x, Y0 + dy, -z]),
  ];
  shoe.add(mk(flatBand(strapPts, 0.026, 0.008), neon, {}));

  // strap pivot rivets
  for (const sz of [-1, 1]) {
    shoe.add(mk(cyl(0.021, 0.021, 0.018, 18), trimMat, { x: -0.195, y: Y0 + 0.048, z: sz * 0.099, rx: Math.PI / 2 }));
  }

  // ---- gold star charm (jibbitz) on the instep ------------------------
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? 1 : 0.46;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * rr * 0.0365;
    const y = Math.sin(a) * rr * 0.0365;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const charmMat = std({
    color: 0xffc93a,
    roughness: 0.35,
    metalness: 0.4,
    emissive: new THREE.Color(0x7a4c00),
    emissiveIntensity: 0.3,
  });
  const cp = surf(0.107, T);
  const cn = surfN(0.107, T);
  const charm = mk(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }),
    charmMat,
    {},
  );
  charm.position.copy(cp).addScaledVector(cn, -0.001);
  charm.quaternion.setFromUnitVectors(Z, cn);
  charm.rotateZ(0.3);
  shoe.add(charm);

  group.rotation.x = 0.04;
  group.userData.tick = (dt, t) => {
    neon.emissiveIntensity = 0.1 + 0.05 * Math.sin(t * 2.4);
  };
  return group;
}

/* -------------------------------------------------- 快见底的抽纸盒 */

export function buildTissue() {
  const group = new THREE.Group();
  const boxTex = tex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#bcd6f8');
    g.addColorStop(1, '#8fb7ec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(31);
    const flake = (cx, cy, r, col) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, r * 0.22);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.32, -r * 0.8);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(-r * 0.32, -r * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    };
    for (let i = 0; i < 14; i++) flake(rnd() * w, 26 + rnd() * (h - 52), 12 + rnd() * 15, i % 3 === 0 ? '#ffffff' : '#3f74bd');
    ctx.fillStyle = '#e0455a';
    ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SNOW SOFT · 4-PLY · 120 PULLS', w / 2, h - 11);
  });
  const boxMat = std({ map: boxTex, roughness: 0.78, metalness: 0, envMapIntensity: 0.45 });
  const box = mk(rbox(0.64, 0.2, 0.3, 0.035, 4), boxMat, { y: -0.08 });
  group.add(box);

  // oval opening + plastic rim on top
  const opening = mk(new THREE.CircleGeometry(0.12, 32), std({ color: 0x1c2a3a, roughness: 0.9 }), {
    y: 0.021,
    rx: -Math.PI / 2,
    sz: 0.4,
    cast: false,
  });
  group.add(opening);
  const rim = mk(torus(0.12, 0.011, 8, 40), std({ color: 0xf5f8fc, roughness: 0.45, metalness: 0.05 }), {
    y: 0.023,
    rx: Math.PI / 2,
    sz: 0.4,
  });
  group.add(rim);

  // last lonely tissue corner
  const g = new THREE.PlaneGeometry(0.17, 0.165, 10, 12);
  g.translate(0, 0.0825, 0); // pivot at base
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 0.17 + 0.5;
    const v = p.getY(i) / 0.165;
    const widthK = 0.34 + 0.8 * v;
    const x = (u - 0.5) * 0.17 * widthK + v * v * 0.035;
    const z = Math.sin(v * 2.5) * 0.055 + Math.pow(u - 0.5, 2) * 0.09 * v - v * 0.02;
    p.setXYZ(i, x, p.getY(i), z);
  }
  g.computeVertexNormals();
  const tissueMat = std({ color: 0xfcfcfd, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.35 });
  const tissue = mk(g, tissueMat, { x: 0.02, y: 0.012, z: 0.0, ry: 0.3, rz: -0.1 });
  group.add(tissue);

  // a crumpled tissue ball — evidence of the empty box
  const crumple = mk(new THREE.IcosahedronGeometry(0.05, 1), tissueMat, { x: 0.25, y: 0.055, z: 0.11, sx: 1.15, sy: 0.8, sz: 1, ry: 0.6 });
  group.add(crumple);

  group.rotation.x = 0.06;
  group.userData.tick = (dt, t) => {
    tissue.rotation.z = -0.1 + Math.sin(t * 2.15) * 0.075;
    tissue.rotation.x = Math.sin(t * 1.6 + 0.7) * 0.06;
  };
  return group;
}

/* -------------------------------------------------- 只剩 2 厘米的铅笔 */

export function buildPencil() {
  const group = new THREE.Group();
  const root = new THREE.Group(); // inner scale holder: the game overwrites root.scale with ORN_SCALE
  const pose = new THREE.Group();
  group.add(root);
  root.add(pose);

  // pencil local frame: axis = Y, eraser at -Y, graphite tip at +Y (laid diagonally below)
  const px = new THREE.Group();
  pose.add(px);

  const R = 0.08;
  const BODY_TOP = 0.17;
  const BODY_BOT = -0.19;

  // hex-body label: printed along the axis on every facet so it reads from any angle
  const labelTex = tex(1024, 512, (ctx, w, h) => {
    const face = w / 6;
    for (let f = 0; f < 6; f++) {
      ctx.fillStyle = f % 2 ? '#f1ae15' : '#f8bd21';
      ctx.fillRect(f * face, 0, face + 1, h);
      // facet sheen across the width, then a crisp ridge line on each edge
      const g = ctx.createLinearGradient(f * face, 0, (f + 1) * face, 0);
      g.addColorStop(0, 'rgba(110,58,0,0.22)');
      g.addColorStop(0.2, 'rgba(255,242,190,0.18)');
      g.addColorStop(0.78, 'rgba(255,242,190,0.0)');
      g.addColorStop(1, 'rgba(70,36,2,0.26)');
      ctx.fillStyle = g;
      ctx.fillRect(f * face, 0, face, h);
      ctx.fillStyle = 'rgba(46,28,8,0.7)';
      ctx.fillRect(f * face - 1.5, 0, 3, h);
    }
    for (let f = 0; f < 6; f++) {
      ctx.save();
      ctx.translate(f * face + face / 2, h / 2);
      ctx.rotate(Math.PI / 2); // letters run along the pencil, tip -> eraser (reads upright in the reveal pose)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2b2117';
      ctx.font = 'italic 900 80px "Arial Black", Arial, sans-serif';
      ctx.fillText('No. 2', 0, -10);
      ctx.fillStyle = '#3a2b1a';
      ctx.font = 'bold 50px Arial, sans-serif';
      ctx.fillText('HB', 0, 62);
      ctx.fillStyle = 'rgba(43,33,23,0.85)';
      ctx.fillRect(-44, 100, 88, 6);
      ctx.restore();
    }
  });
  const paintMat = std({ map: labelTex, roughness: 0.4, metalness: 0.02, envMapIntensity: 0.85 });

  // yellow hexagonal body (stub: 0.36 long)
  px.add(mk(cyl(R, R, BODY_TOP - BODY_BOT, 6), paintMat, { y: (BODY_TOP + BODY_BOT) / 2 }));

  // painted rim where the sharpening starts; hides the hex -> cone seam
  const collarMat = std({ color: 0xf3b117, roughness: 0.42, metalness: 0.02, envMapIntensity: 0.8 });
  px.add(mk(cyl(R * 1.05, R * 1.05, 0.03, 6), collarMat, { y: BODY_TOP + 0.004 }));

  // solid sharpened wood cone + graphite tip (closed frusta, no see-through interior)
  const woodMat = std({ color: 0xe9c690, roughness: 0.76, metalness: 0, envMapIntensity: 0.42 });
  const coneH = 0.115;
  const coneRTop = 0.026;
  const coneRBot = 0.071;
  const coneY0 = BODY_TOP - 0.004;
  px.add(mk(new THREE.CylinderGeometry(coneRTop, coneRBot, coneH + 0.004, 28, 1, false), woodMat, { y: coneY0 + (coneH + 0.004) / 2 }));
  const leadMat = std({ color: 0x2c2d33, roughness: 0.3, metalness: 0.55, envMapIntensity: 1.1 });
  const tipH = 0.055;
  const tipY0 = coneY0 + coneH - 0.002;
  px.add(mk(new THREE.CylinderGeometry(0.007, coneRTop + 0.0008, tipH, 20, 1, false), leadMat, { y: tipY0 + tipH / 2 }));

  // brass ferrule with crimp rings
  const ferruleMat = std({ color: 0xd2a63c, metalness: 1, roughness: 0.28, envMapIntensity: 1.35 });
  const ferTop = BODY_BOT + 0.004;
  const ferH = 0.062;
  px.add(mk(cyl(R * 1.025, R * 1.025, ferH, 24), ferruleMat, { y: ferTop - ferH / 2 }));
  px.add(mk(torus(R * 1.04, 0.0075, 6, 30), ferruleMat, { y: ferTop - 0.012, rx: Math.PI / 2, cast: false }));
  px.add(mk(torus(R * 1.04, 0.0075, 6, 30), ferruleMat, { y: ferTop - ferH + 0.012, rx: Math.PI / 2, cast: false }));

  // worn pink eraser with a rounded, used-up end
  const eraserMat = std({ color: 0xf28ba0, roughness: 0.86, metalness: 0, envMapIntensity: 0.35 });
  const erTop = ferTop - ferH + 0.004;
  px.add(
    mk(
      lathe(
        [
          [R * 0.9, 0.0],
          [R * 0.9, -0.052],
          [R * 0.86, -0.074],
          [R * 0.62, -0.088],
          [R * 0.3, -0.094],
          [0.0, -0.095],
        ],
        28,
      ),
      eraserMat,
      { y: erTop },
    ),
  );

  // lay the stub diagonally: tip up-left, leaning a touch into depth
  px.rotation.z = 1.2;
  px.position.set(0.012, 0.004, 0);
  pose.rotation.x = -0.14;

  // fresh curls of shaving + graphite dust beside the sharpened tip
  const shavingMat = std({ color: 0xecd0a0, roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.42 });
  const rimMat = std({ color: 0xf7b81c, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  const shaving = (r, h, arc, o) => {
    const g = new THREE.Group();
    g.add(mk(new THREE.CylinderGeometry(r, r * 0.9, h, 24, 1, true, Math.PI / 2 - arc, arc), shavingMat, {}));
    g.add(mk(new THREE.TorusGeometry(r * 0.98, 0.0065, 6, 26, arc), rimMat, { y: h / 2 - 0.001, rx: Math.PI / 2, cast: false }));
    g.position.set(o.x, o.y, o.z);
    g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    root.add(g);
    return g;
  };
  shaving(0.05, 0.07, 2.5, { x: -0.3, y: 0.05, z: 0.075, rx: 1.15, ry: 0.3, rz: 0.65 });
  shaving(0.042, 0.056, 2.7, { x: -0.225, y: -0.02, z: 0.105, rx: 1.3, ry: -0.5, rz: -0.55 });
  const crumbMat = std({ color: 0x2c2d33, roughness: 0.4, metalness: 0.4 });
  root.add(mk(sph(0.009, 10, 8), crumbMat, { x: -0.262, y: 0.022, z: 0.115, cast: false }));
  root.add(mk(sph(0.006, 8, 6), crumbMat, { x: -0.243, y: 0.012, z: 0.132, cast: false }));
  root.add(mk(sph(0.005, 8, 6), crumbMat, { x: -0.318, y: -0.008, z: 0.085, cast: false }));

  root.scale.setScalar(1.34);
  root.position.y = 0.01;
  return group;
}
