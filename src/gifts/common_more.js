// N 普通（扩充）— fifteen more everyday letdowns & holiday leftovers.
// Same conventions as common.js: build a small sculpted prop (~0.5–0.9 units),
// animate it through userData.tick(dt, t, env), keep it readable in the reveal pose.
import * as THREE from 'three';
import {
  TAU,
  brushedTex,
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
import { t, IS_EN, fitFont, sansFont } from '../i18n.js';

const cap = (r, len, seg = 12) => new THREE.CapsuleGeometry(r, len, 4, seg);

/* -------------------------------------------------- 姜饼人 */

export function buildGingerbread() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const cookie = std({ color: 0xc07b3e, roughness: 0.86, metalness: 0, envMapIntensity: 0.35 });
  const icing = std({ color: 0xfff6ea, roughness: 0.42, metalness: 0, envMapIntensity: 0.5 });
  const choc = std({ color: 0x3a2214, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.5 });
  const candyRed = phys({ color: 0xe23b3b, roughness: 0.24, clearcoat: 0.85, clearcoatRoughness: 0.15, envMapIntensity: 0.85 });
  const candyGreen = phys({ color: 0x2fae62, roughness: 0.24, clearcoat: 0.85, clearcoatRoughness: 0.15, envMapIntensity: 0.85 });

  const man = new THREE.Group();
  root.add(man);

  // head + torso (squashed in z so it reads like a thick baked cookie)
  man.add(mk(sph(0.15, 26, 18), cookie, { y: 0.33, sz: 0.52 }));
  man.add(mk(cap(0.106, 0.13, 16), cookie, { y: 0.085, sz: 0.5, sx: 1.04 }));

  // limbs: capsule + white icing cuff ring
  const limb = (r, len, x, y, angle) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.rotation.z = angle;
    g.add(mk(cap(r, len, 14), cookie, { sz: 0.5, sx: 1.04 }));
    g.add(mk(torus(r * 1.02, 0.015, 8, 22), icing, { y: len / 2 + r * 0.3, rx: Math.PI / 2, sy: 0.56 }));
    man.add(g);
    return g;
  };
  limb(0.056, 0.16, -0.145, 0.185, 1.08);
  limb(0.056, 0.16, 0.145, 0.185, -1.08);
  limb(0.062, 0.14, -0.085, -0.13, 0.36);
  limb(0.062, 0.14, 0.085, -0.13, -0.36);

  // chocolate-chip eyes + smile
  for (const sx of [-1, 1]) man.add(mk(sph(0.023, 12, 10), choc, { x: sx * 0.052, y: 0.365, z: 0.07, sz: 0.55 }));
  man.add(mk(torus(0.05, 0.012, 8, 24, Math.PI * 0.85), choc, { y: 0.336, z: 0.073, rz: Math.PI + Math.PI * 0.075 }));
  // rosy candy cheeks
  for (const sx of [-1, 1]) man.add(mk(sph(0.02, 10, 8), candyRed, { x: sx * 0.092, y: 0.325, z: 0.055, sz: 0.3 }));
  // gumdrop buttons
  man.add(mk(sph(0.029, 14, 12), candyRed, { y: 0.175, z: 0.054, sz: 0.55 }));
  man.add(mk(sph(0.029, 14, 12), candyGreen, { y: 0.095, z: 0.056, sz: 0.55 }));
  man.add(mk(sph(0.029, 14, 12), candyRed, { y: 0.015, z: 0.055, sz: 0.55 }));
  // icing zig-zag bow at the neck
  for (const sx of [-1, 1]) {
    man.add(mk(torus(0.03, 0.011, 6, 16), icing, { x: sx * 0.036, y: 0.225, z: 0.06, rz: sx * 0.5, sy: 0.7 }));
  }

  man.position.y = -0.1;
  group.rotation.y = -0.3;
  root.position.y = 0.06;
  group.add(halo('#ffb066', 1.15, 0.18));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    man.rotation.z = Math.sin(t * 1.7) * 0.05;
    man.position.y = -0.1 + Math.sin(t * 2.1) * 0.012;
    acc += dt;
    if (acc > 0.22) {
      acc = 0;
      const a = Math.random() * TAU;
      emitLocal(env, group, Math.cos(a) * 0.3, -0.28 + Math.random() * 0.62, 0.12, {
        count: 1, colors: ['#ffd9a0', '#ffb066', '#fff2dc'], speed: 0.1, up: 0.45, spread: 0.04, life: 1.1, size: 0.07, gravity: -0.12, drag: 0.6,
      });
    }
  };
  return group;
}

/* -------------------------------------------------- 圣诞拉炮 */

export function buildCracker() {
  const group = new THREE.Group();
  const ck = new THREE.Group();
  group.add(ck);

  const bodyTex = tex(1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d21c30');
    g.addColorStop(0.42, '#a81225');
    g.addColorStop(0.58, '#b8162a');
    g.addColorStop(1, '#7d0b19');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // gold bands at both ends
    ctx.fillStyle = '#e8b54a';
    for (const x of [34, 72, w - 90, w - 52]) ctx.fillRect(x, 0, 14, h);
    // repeating diamonds + dots
    for (let x = 142; x <= w - 142; x += 88) {
      ctx.save();
      ctx.translate(x, h / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f3c65c';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.fillStyle = '#9b0f20';
      ctx.fillRect(-6.5, -6.5, 13, 13);
      ctx.restore();
      ctx.fillStyle = '#f6d47c';
      ctx.beginPath();
      ctx.arc(x + 44, h / 2, 5.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 44, 38, 4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 44, h - 38, 4, 0, TAU);
      ctx.fill();
    }
    // thin gold pinstripes
    ctx.fillStyle = 'rgba(243,198,92,0.75)';
    ctx.fillRect(96, 16, w - 192, 3);
    ctx.fillRect(96, h - 19, w - 192, 3);
  });
  const bodyMat = phys({ map: bodyTex, roughness: 0.3, metalness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 1.0 });
  const pleatMat = phys({ color: 0xe6b148, metalness: 0.55, roughness: 0.36, clearcoat: 0.4, flatShading: true, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const goldMat = std({ color: 0xffd06a, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });

  // main barrel along X
  ck.add(mk(cyl(0.1, 0.1, 0.42, 32), bodyMat, { rz: Math.PI / 2 }));

  // pleated gold ends
  const pleatGeo = lathe(
    [
      [0.102, 0.0],
      [0.095, 0.018],
      [0.104, 0.036],
      [0.08, 0.06],
      [0.088, 0.08],
      [0.06, 0.1],
      [0.066, 0.118],
      [0.036, 0.133],
      [0.0, 0.138],
    ],
    16,
  );
  ck.add(mk(pleatGeo, pleatMat, { x: 0.208, rz: -Math.PI / 2 }));
  ck.add(mk(pleatGeo, pleatMat, { x: -0.208, rz: Math.PI / 2 }));
  // ribbon ties
  ck.add(mk(torus(0.103, 0.013, 8, 32), goldMat, { x: 0.212, ry: Math.PI / 2 }));
  ck.add(mk(torus(0.103, 0.013, 8, 32), goldMat, { x: -0.212, ry: Math.PI / 2 }));

  // holly sprig on top
  const leafMat = std({ color: 0x1e7a3a, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.6 });
  const berryMat = phys({ color: 0xd8202c, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1, envMapIntensity: 0.9 });
  for (const sx of [-1, 1]) {
    ck.add(mk(sph(0.07, 12, 10), leafMat, { x: sx * 0.08 - 0.02, y: 0.106, z: 0.02, rz: sx * 0.5, sz: 0.16, sy: 0.42 }));
  }
  ck.add(mk(sph(0.023, 12, 10), berryMat, { x: -0.045, y: 0.114, z: 0.03 }));
  ck.add(mk(sph(0.021, 12, 10), berryMat, { x: -0.002, y: 0.118, z: 0.042 }));
  ck.add(mk(sph(0.02, 12, 10), berryMat, { x: -0.02, y: 0.108, z: 0.06 }));

  // two gold glints
  const glints = [];
  for (const x of [-0.28, 0.12, 0.3]) {
    const s = glowSprite('#ffe6a8', 0.18, 0.45);
    s.position.set(x, x < 0 ? 0.07 : 0.02, x < 0 ? 0.06 : -0.05);
    ck.add(s);
    glints.push(s);
  }

  ck.rotation.z = -0.2;
  group.rotation.y = -0.26;
  ck.position.y = 0.03;
  group.add(halo('#ff5a5a', 1.25, 0.18));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    ck.rotation.z = -0.2 + Math.sin(t * 1.5) * 0.035;
    ck.rotation.x = Math.sin(t * 1.1) * 0.07;
    for (let i = 0; i < glints.length; i++) {
      const k = 0.5 + 0.5 * Math.sin(t * 3.4 + i * 2.1);
      glints[i].material.opacity = 0.18 + 0.5 * k;
      glints[i].scale.setScalar(0.12 + 0.1 * k);
    }
    acc += dt;
    if (acc > 0.16) {
      acc = 0;
      emitLocal(env, group, (Math.random() - 0.5) * 0.62, 0.02 + Math.random() * 0.2, 0.1, {
        count: 1, colors: ['#ffd76a', '#ffe9b8', '#ff7a6a'], speed: 0.12, up: 0.6, spread: 0.04, life: 1.05, size: 0.075, gravity: -0.2, drag: 0.55,
      });
    }
  };
  return group;
}

/* -------------------------------------------------- 缠成一团的彩灯 */

export function buildTangle() {
  const group = new THREE.Group();
  const knot = new THREE.Group();
  group.add(knot);

  const rnd = seeded(77);
  const pts = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU;
    pts.push(
      new THREE.Vector3(
        Math.sin(a * 2 + 0.5) * 0.22 + Math.sin(a * 5 + 1.0) * 0.075 + (rnd() - 0.5) * 0.05,
        Math.sin(a * 3 + 0.9) * 0.13 + Math.cos(a * 4 + 0.3) * 0.055,
        Math.cos(a * 2 + 0.2) * 0.18 + Math.cos(a * 3 + 0.9) * 0.075 + (rnd() - 0.5) * 0.04,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.6);
  const wireMat = std({ color: 0x1d6a3a, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.6 });
  knot.add(mk(new THREE.TubeGeometry(curve, 280, 0.011, 6, true), wireMat, {}));

  // bulb colors: classic red / gold / green / blue
  const COLORS = ['#ff4438', '#ffc53d', '#3ee07a', '#49a8ff'];
  const bulbGeo = lathe(
    [
      [0.0, 0.0],
      [0.02, 0.01],
      [0.031, 0.034],
      [0.03, 0.06],
      [0.02, 0.082],
      [0.009, 0.094],
      [0.0, 0.098],
    ],
    14,
  );
  const socketGeo = cyl(0.018, 0.024, 0.036, 12);
  const socketMat = std({ color: 0x1a1c20, roughness: 0.55, metalness: 0.2 });
  const bulbs = [];
  const COUNT = 13;
  for (let i = 0; i < COUNT; i++) {
    const u = (i + 0.45) / COUNT;
    const P = curve.getPointAt(u % 1);
    const dir = P.clone().normalize().add(new THREE.Vector3(0, 0.4, 0.15)).normalize();
    const col = COLORS[i % COLORS.length];
    const mat = std({ color: col, emissive: col, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0, envMapIntensity: 0.7 });
    const g = new THREE.Group();
    g.position.copy(P);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(mk(socketGeo, socketMat, { y: -0.016 }));
    g.add(mk(bulbGeo, mat, { y: 0.0 }));
    const gl = glowSprite(col, 0.22, 0.5);
    gl.position.set(0, 0.06, 0);
    g.add(gl);
    knot.add(g);
    bulbs.push({ mat, gl, i });
  }

  // plug dangling at the start of the wire
  const P0 = curve.getPointAt(0);
  const plug = new THREE.Group();
  plug.position.copy(P0).add(new THREE.Vector3(0.04, -0.07, 0.05));
  plug.rotation.set(0.3, 0.4, -0.5);
  plug.add(mk(rbox(0.085, 0.055, 0.045, 0.014, 3), socketMat, {}));
  plug.add(mk(rbox(0.012, 0.045, 0.008, 0.004, 2), std({ color: 0xc9a44a, metalness: 0.9, roughness: 0.3 }), { x: -0.02, y: -0.046 }));
  plug.add(mk(rbox(0.012, 0.045, 0.008, 0.004, 2), std({ color: 0xc9a44a, metalness: 0.9, roughness: 0.3 }), { x: 0.02, y: -0.046 }));
  knot.add(plug);

  group.rotation.y = 0.32;
  group.add(halo('#ffb84a', 1.3, 0.2));

  group.userData.tick = (dt, t, env) => {
    knot.rotation.y = 0.32 + Math.sin(t * 0.75) * 0.14;
    knot.position.y = 0.02 + Math.sin(t * 1.6) * 0.01;
    for (const b of bulbs) {
      const k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 - b.i * 0.85), 2);
      b.mat.emissiveIntensity = 0.28 + k * 2.4;
      b.gl.material.opacity = 0.1 + k * 0.6;
      b.gl.scale.setScalar(0.17 + k * 0.12);
    }
  };
  return group;
}

/* -------------------------------------------------- 世界最好老板马克杯 */

export function buildMug() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const mug = new THREE.Group();
  root.add(mug);

  const ceramic = phys({ color: 0xf6f1e7, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
  const ceramicDim = phys({ color: 0xefe8da, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const coffee = phys({ color: 0x3a2113, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.15 });
  const crema = std({ color: 0xa06a3a, roughness: 0.5, metalness: 0.05 });

  // mug body (lathe: outer wall, rolled rim, inner wall)
  const bodyGeo = lathe(
    [
      [0.0, -0.135],
      [0.13, -0.135],
      [0.152, -0.122],
      [0.161, -0.09],
      [0.165, 0.0],
      [0.165, 0.1],
      [0.16, 0.128],
      [0.151, 0.136],
      [0.146, 0.129],
      [0.146, 0.1],
      [0.146, -0.04],
      [0.13, -0.075],
      [0.06, -0.09],
      [0.0, -0.09],
    ],
    44,
  );
  mug.add(mk(bodyGeo, ceramic, {}));

  // curved printed label wrapped on the front
  const labelTex = tex(1024, 420, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1c1c22';
    ctx.font = '900 96px "Arial Black", Arial, sans-serif';
    ctx.fillText("WORLD'S BEST", w / 2, 112);
    ctx.fillText('BOSS', w / 2, 216);
    ctx.fillStyle = '#c41e2f';
    const mugLabel = t('★ 世界最好老板 ★', '★ WORLD’S BEST BOSS ★');
    fitFont(ctx, mugLabel, 74, 'bold', sansFont, w - 90);
    ctx.fillText(mugLabel, w / 2, 326);
    ctx.strokeStyle = '#c41e2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(290, 384);
    ctx.lineTo(734, 384);
    ctx.stroke();
  });
  const labelMat = std({
    map: labelTex, transparent: true, roughness: 0.35, metalness: 0, envMapIntensity: 0.5,
    polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false,
  });
  mug.add(mk(new THREE.CylinderGeometry(0.168, 0.168, 0.135, 36, 1, true, -0.95, 1.9), labelMat, { y: 0.022, cast: false }));

  // handle
  mug.add(mk(torus(0.075, 0.023, 12, 40, Math.PI * 1.15), ceramic, { x: 0.167, y: 0.0, rz: -Math.PI * 0.575 }));

  // coffee + crema ring
  mug.add(mk(cyl(0.145, 0.145, 0.008, 36), coffee, { y: 0.083, cast: false }));
  mug.add(mk(torus(0.118, 0.007, 6, 40), crema, { y: 0.0875, rx: Math.PI / 2, cast: false }));

  // saucer
  const saucerGeo = lathe(
    [
      [0.0, -0.012],
      [0.15, -0.012],
      [0.215, -0.003],
      [0.236, 0.009],
      [0.231, 0.015],
      [0.2, 0.007],
      [0.12, -0.001],
      [0.0, -0.001],
    ],
    44,
  );
  root.add(mk(saucerGeo, ceramicDim, { y: -0.15 }));

  const steam = createSteam({ count: 6, color: '#fff6ea', x: 0, y: 0.13, z: 0, spread: 0.1, rise: 0.46, size: 0.2, grow: 1.6, opacity: 0.22, duration: 2.8 });
  root.add(steam.group);

  group.rotation.y = -0.34;
  root.position.y = 0.04;
  group.add(halo('#ffe0b0', 1.15, 0.16));

  group.userData.tick = (dt, t) => {
    steam.update(dt, t);
    mug.rotation.z = Math.sin(t * 1.15) * 0.018;
  };
  return group;
}

/* -------------------------------------------------- 一节没电的 5 号电池 */

export function buildBattery() {
  const group = new THREE.Group();
  const pose = new THREE.Group();
  group.add(pose);

  const wrapTex = tex(512, 512, (ctx, w, h) => {
    // top copper cap
    let g = ctx.createLinearGradient(0, 0, 0, 92);
    g.addColorStop(0, '#e89538');
    g.addColorStop(1, '#c06a1c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 92);
    // body
    g = ctx.createLinearGradient(0, 92, 0, 440);
    g.addColorStop(0, '#2a2d34');
    g.addColorStop(0.5, '#17191e');
    g.addColorStop(1, '#0f1115');
    ctx.fillStyle = g;
    ctx.fillRect(0, 92, w, 348);
    // bottom silver band
    g = ctx.createLinearGradient(0, 440, 0, h);
    g.addColorStop(0, '#d3d8de');
    g.addColorStop(1, '#868d96');
    ctx.fillStyle = g;
    ctx.fillRect(0, 440, w, h - 440);
    // vertical label panels (front + back, since u wraps around)
    for (const cx of [w / 2, 0, w]) {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // copper plus
      ctx.fillStyle = '#fff8ec';
      ctx.fillRect(-22, 36, 44, 10);
      ctx.fillRect(-5, 19, 10, 44);
      // AA
      ctx.fillStyle = '#f4f6f8';
      ctx.font = '900 148px "Arial Black", Arial, sans-serif';
      ctx.fillText('AA', 0, 188);
      // 1.5V
      ctx.fillStyle = '#ffcf5a';
      ctx.font = '900 58px Arial, sans-serif';
      ctx.fillText('1.5V', 0, 292);
      // empty battery icon
      ctx.strokeStyle = '#ff5544';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-78, 332, 136, 62, 12);
      ctx.stroke();
      ctx.fillStyle = '#ff5544';
      ctx.fillRect(60, 350, 12, 26);
      ctx.font = '900 40px Arial, sans-serif';
      ctx.fillText('0%', -10, 366);
      // brand
      ctx.fillStyle = '#b9c2cc';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillText('N O P O W E R', 0, 422);
      // minus
      ctx.fillStyle = '#33373d';
      ctx.fillRect(-22, 468, 44, 10);
      ctx.restore();
    }
    // glossy highlight down the wrap
    g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.14)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const wrapMat = phys({ map: wrapTex, roughness: 0.3, metalness: 0.45, clearcoat: 0.65, clearcoatRoughness: 0.2, envMapIntensity: 1.0 });
  const copper = std({ color: 0xd07a24, metalness: 0.8, roughness: 0.26, envMapIntensity: 1.3 });
  const silver = std({ color: 0xc8cdd4, metalness: 1, roughness: 0.24, envMapIntensity: 1.4 });
  const darkRing = std({ color: 0x1a1c20, roughness: 0.5, metalness: 0.2 });

  // body (rotate y by PI so the label centre faces the camera)
  pose.add(mk(cyl(0.085, 0.085, 0.4, 40), wrapMat, { ry: Math.PI }));
  // shoulder + top plate
  pose.add(mk(cyl(0.068, 0.085, 0.024, 40), copper, { y: 0.212 }));
  pose.add(mk(cyl(0.068, 0.068, 0.007, 36), copper, { y: 0.2275 }));
  // positive nub
  pose.add(mk(cyl(0.028, 0.033, 0.028, 24), silver, { y: 0.243 }));
  pose.add(mk(sph(0.028, 20, 12), silver, { y: 0.256, sy: 0.45 }));
  // negative bottom
  pose.add(mk(cyl(0.08, 0.078, 0.02, 40), silver, { y: -0.207 }));
  pose.add(mk(torus(0.0855, 0.0045, 6, 40), darkRing, { y: 0.196, rx: Math.PI / 2 }));

  // dying spark at the nub
  const spark = glowSprite('#ff8a4a', 0.16, 0);
  spark.position.set(0, 0.285, 0);
  pose.add(spark);

  pose.rotation.z = 0.11;
  pose.position.y = 0.01;
  group.rotation.y = -0.42;
  group.add(halo('#ff8a4a', 1.1, 0.15));

  group.userData.tick = (dt, t) => {
    pose.rotation.z = 0.11 + Math.sin(t * 1.25) * 0.025;
    const p = (t * 0.55) % 1;
    const spike = Math.exp(-Math.pow((p - 0.1) / 0.03, 2));
    const flicker = Math.max(0, spike * (0.45 + 0.55 * Math.sin(t * 64)));
    spark.material.opacity = 0.9 * flicker;
    spark.scale.setScalar(0.1 + 0.12 * flicker);
  };
  return group;
}

/* -------------------------------------------------- 谢谢惠顾刮刮乐 */

export function buildTicket() {
  const group = new THREE.Group();
  const cardG = new THREE.Group();
  group.add(cardG);

  const cardTex = tex(768, 512, (ctx, w, h) => {
    const rnd = seeded(31);
    // paper base
    ctx.fillStyle = '#fff6e2';
    ctx.fillRect(0, 0, w, h);
    // faint guilloche
    ctx.strokeStyle = 'rgba(214,170,90,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 120 + i * 64, 70 + i * 38, 0, 0, TAU);
      ctx.stroke();
    }
    // red border
    ctx.strokeStyle = '#c41e2f';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#e2b24c';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    // header banner
    const hg = ctx.createLinearGradient(0, 34, 0, 132);
    hg.addColorStop(0, '#e8394a');
    hg.addColorStop(1, '#b1122a');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.roundRect(38, 36, w - 76, 96, 16);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const tTitle = t('幸运刮刮乐', 'Lucky Scratch');
    fitFont(ctx, tTitle, 60, '900', sansFont, 330);
    ctx.fillText(tTitle, 66, 86);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a';
    const tPrize = t('头奖 ¥1,000,000', 'Jackpot ¥1,000,000');
    fitFont(ctx, tPrize, 34, 'bold', sansFont, 270);
    ctx.fillText(tPrize, w - 64, 86);

    // play area frame
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.roundRect(40, 152, w - 80, 244, 14);
    ctx.fill();
    ctx.strokeStyle = '#e2b24c';
    ctx.lineWidth = 5;
    ctx.stroke();
    // silver scratch coating
    const sg = ctx.createLinearGradient(44, 156, w - 44, 392);
    sg.addColorStop(0, '#d7dbe0');
    sg.addColorStop(0.35, '#aeb4bc');
    sg.addColorStop(0.55, '#e4e7ea');
    sg.addColorStop(0.8, '#9aa1aa');
    sg.addColorStop(1, '#c9ced4');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(46, 158, w - 92, 232, 10);
    ctx.fill();
    // brushed foil streaks
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`;
      ctx.lineWidth = 1 + rnd() * 2;
      const y = 160 + rnd() * 228;
      const x = 46 + rnd() * 560;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 40 + rnd() * 90, y + (rnd() - 0.5) * 8);
      ctx.stroke();
    }
    // hint text on foil
    ctx.fillStyle = 'rgba(70,76,86,0.8)';
    const tHint = t('刮开此涂层 · 有机会获得 ¥1,000,000', 'Scratch here to win ¥1,000,000');
    fitFont(ctx, tHint, 26, 'bold', sansFont, w - 130);
    ctx.fillText(tHint, w / 2, 190);

    // scratched blob revealing the result
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(120, 300);
    ctx.bezierCurveTo(130, 232, 250, 222, 340, 240);
    ctx.bezierCurveTo(430, 218, 560, 232, 606, 286);
    ctx.bezierCurveTo(640, 340, 560, 388, 452, 378);
    ctx.bezierCurveTo(360, 398, 220, 392, 150, 360);
    ctx.bezierCurveTo(118, 344, 110, 322, 120, 300);
    ctx.closePath();
    ctx.fillStyle = '#fffdf4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,126,136,0.55)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.clip();
    // revealed content
    ctx.fillStyle = '#c41e2f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(w / 2 + 30, 305);
    ctx.rotate(-0.07);
    const tLose = t('谢谢惠顾', 'No Prize');
    fitFont(ctx, tLose, 96, '900', sansFont, 420);
    ctx.fillText(tLose, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#6b5a3a';
    const tSub = t('差一点就中奖啦，下次一定！', 'So close! Better luck next time!');
    fitFont(ctx, tSub, 27, 'bold', sansFont, 400);
    ctx.fillText(tSub, w / 2 + 34, 362);
    // sad face
    ctx.strokeStyle = '#c41e2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(150, 300, 26, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#c41e2f';
    ctx.beginPath();
    ctx.arc(141, 293, 4, 0, TAU);
    ctx.arc(159, 293, 4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(150, 322, 13, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    // red stamp
    ctx.save();
    ctx.translate(620, 340);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(196,30,47,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-70, -32, 140, 64, 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(196,30,47,0.85)';
    const tStamp = t('未中奖', 'NO WIN');
    fitFont(ctx, tStamp, 34, 'bold', sansFont, 122);
    ctx.fillText(tStamp, 0, 2);
    ctx.restore();
    ctx.restore();
    // foil scrapes around the blob
    ctx.strokeStyle = 'rgba(110,116,126,0.45)';
    ctx.lineWidth = 5;
    for (const [x0, y0, x1, y1] of [[90, 250, 170, 236], [590, 226, 650, 262], [120, 380, 190, 392], [540, 384, 630, 366]]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // footer
    ctx.fillStyle = '#7a3a12';
    ctx.textAlign = 'left';
    const tValid = t('有效期至 2025.12.31 · 兑奖地点：梦里', 'Valid until 2025.12.31 · Redeem in a dream');
    fitFont(ctx, tValid, 25, 'bold', sansFont, 452);
    ctx.fillText(tValid, 44, 442);
    ctx.fillStyle = '#9a8a6a';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText(t('No. 20251231 · 感谢参与', 'No. 20251231 · Thanks for playing'), 44, 472);
    // barcode
    ctx.fillStyle = '#2b2418';
    let bx = w - 250;
    while (bx < w - 44) {
      const bw = 2 + Math.floor(rnd() * 4) * 2;
      ctx.fillRect(bx, 424, bw, 54);
      bx += bw + 2 + Math.floor(rnd() * 3) * 2;
    }
  });

  const paper = std({ map: cardTex, roughness: 0.6, metalness: 0.04, envMapIntensity: 0.5 });
  const edge = std({ color: 0xf1e7d2, roughness: 0.8, metalness: 0 });
  cardG.add(mk(rbox(0.62, 0.42, 0.014, 0.016, 3), edge, { cast: true }));
  cardG.add(mk(new THREE.PlaneGeometry(0.605, 0.405), paper, { z: 0.0084, cast: false }));

  // gold coin scratching the foil
  const gold = std({ color: 0xffc94a, metalness: 1, roughness: 0.16, envMapIntensity: 1.7, emissive: 0x3a2200, emissiveIntensity: 0.3 });
  const goldDark = std({ color: 0xd39a2a, metalness: 1, roughness: 0.3, envMapIntensity: 1.3 });
  const coin = new THREE.Group();
  coin.add(mk(cyl(0.082, 0.082, 0.014, 36), gold, {}));
  coin.add(mk(torus(0.066, 0.007, 8, 36), goldDark, { y: 0.007, rx: Math.PI / 2 }));
  coin.add(mk(torus(0.03, 0.006, 8, 24), goldDark, { y: 0.007, rx: Math.PI / 2 }));
  coin.add(mk(cyl(0.017, 0.017, 0.006, 16), goldDark, { y: 0.009 }));
  coin.rotation.set(Math.PI / 2 - 0.42, 0.0, 0.3);
  const coinBase = new THREE.Vector3(0.08, 0.055, 0.075);
  coin.position.copy(coinBase);
  cardG.add(coin);
  const glint = glowSprite('#fff1c0', 0.16, 0.45);
  glint.position.set(0.1, 0.08, 0.1);
  cardG.add(glint);

  cardG.rotation.set(-0.1, 0.0, 0.05);
  cardG.position.y = 0.02;
  group.rotation.y = -0.26;
  group.add(halo('#ffd166', 1.2, 0.17));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    coin.position.x = coinBase.x + Math.sin(t * 5.2) * 0.11;
    coin.position.y = coinBase.y + Math.sin(t * 5.2 + 0.9) * 0.02;
    coin.rotation.z = 0.3 + Math.sin(t * 5.2) * 0.12;
    const k = 0.5 + 0.5 * Math.sin(t * 4.2);
    glint.material.opacity = 0.2 + 0.45 * k;
    glint.position.x = coin.position.x;
    glint.position.y = coin.position.y + 0.03;
    acc += dt;
    if (acc > 0.1) {
      acc = 0;
      emitLocal(env, group, coin.position.x, coin.position.y + 0.02, 0.1, {
        count: 1, colors: ['#e8ecf0', '#c9ced4', '#ffe6a0'], speed: 0.16, up: 0.25, spread: 0.06, life: 0.6, size: 0.05, gravity: -0.8, drag: 0.3,
      });
    }
  };
  return group;
}

/* -------------------------------------------------- 落单的毛线手套 */

export function buildMitten() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const woolBump = noiseTex(128, 0.5, 1.0, 5, { repeat: [3, 3] });
  const wool = std({ color: 0xd63a45, roughness: 0.95, metalness: 0, bumpMap: woolBump, bumpScale: 0.012, envMapIntensity: 0.3 });
  const icing = std({ color: 0xfff7ec, roughness: 0.62, metalness: 0, envMapIntensity: 0.4 });
  const knitTex = tex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f2ead9';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = '#e2d6bd';
      ctx.fillRect(x, 0, 7, h);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x + 9, 0, 3, h);
    }
  });
  const cuffMat = std({ map: knitTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 });

  // mitten silhouette (thumb on the right)
  const s = new THREE.Shape();
  s.moveTo(-0.13, -0.25);
  s.lineTo(0.13, -0.25);
  s.lineTo(0.14, -0.02);
  s.bezierCurveTo(0.28, -0.03, 0.36, 0.06, 0.32, 0.16);
  s.bezierCurveTo(0.29, 0.23, 0.2, 0.22, 0.155, 0.14);
  s.bezierCurveTo(0.2, 0.3, 0.1, 0.42, 0.0, 0.42);
  s.bezierCurveTo(-0.12, 0.42, -0.19, 0.28, -0.155, 0.08);
  s.lineTo(-0.14, -0.02);
  s.closePath();
  const mittenGeo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 });
  mittenGeo.translate(0, 0, -0.015);
  root.add(mk(mittenGeo, wool, {}));

  // ribbed cuff
  root.add(mk(rbox(0.36, 0.16, 0.135, 0.055, 5), cuffMat, { y: -0.3 }));
  // hanging loop
  root.add(mk(torus(0.05, 0.013, 8, 26), cuffMat, { x: 0.215, y: -0.3, z: 0.0 }));

  // white snowflake on the palm
  const flake = new THREE.Group();
  flake.position.set(-0.005, 0.15, 0.0455);
  for (let i = 0; i < 6; i++) {
    flake.add(mk(cap(0.0085, 0.06, 8), icing, { rz: (i * Math.PI) / 3 }));
    // little branches
    for (const sx of [-1, 1]) {
      flake.add(mk(cap(0.0055, 0.022, 6), icing, { x: sx * 0.026 * Math.cos((i * Math.PI) / 3 + Math.PI / 2), y: sx * 0.026 * Math.sin((i * Math.PI) / 3 + Math.PI / 2), rz: (i * Math.PI) / 3 + sx * 0.8, sz: 0.7 }));
    }
  }
  flake.add(mk(sph(0.017, 12, 10), icing, { sz: 0.5 }));
  root.add(flake);
  // little white dots along the top edge
  for (const [x, y] of [[-0.07, 0.355], [0.0, 0.38], [0.07, 0.355]]) {
    root.add(mk(sph(0.014, 10, 8), icing, { x, y, z: 0.038, sz: 0.45, cast: false }));
  }

  root.rotation.z = 0.13;
  root.position.y = 0.02;
  group.rotation.y = -0.32;
  group.add(halo('#ff6b6b', 1.15, 0.17));

  group.userData.tick = (dt, t) => {
    root.rotation.z = 0.13 + Math.sin(t * 1.5) * 0.045;
    root.rotation.x = Math.sin(t * 1.1 + 0.5) * 0.05;
  };
  return group;
}

/* -------------------------------------------------- 空快递纸箱 */

export function buildCarton() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const cardTex = tex(512, 512, (ctx, w, h) => {
    const rnd = seeded(12);
    ctx.fillStyle = '#b9854f';
    ctx.fillRect(0, 0, w, h);
    // corrugation streaks
    for (let y = 0; y < h; y += 7) {
      ctx.fillStyle = y % 14 ? 'rgba(255,225,180,0.09)' : 'rgba(70,40,10,0.11)';
      ctx.fillRect(0, y, w, 3);
    }
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,230,190,0.07)' : 'rgba(70,40,10,0.08)';
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 8);
    }
  });
  const cardMat = std({ map: cardTex, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });

  const W = 0.62, H = 0.44, D = 0.5, T = 0.016;
  // walls + bottom (really hollow so you can see it is empty)
  root.add(mk(rbox(W, T, D, 0.004, 2), cardMat, { y: -H / 2 + T / 2 }));
  root.add(mk(rbox(W, H, T, 0.004, 2), cardMat, { z: D / 2 - T / 2 }));
  root.add(mk(rbox(W, H, T, 0.004, 2), cardMat, { z: -D / 2 + T / 2 }));
  root.add(mk(rbox(T, H, D - 2 * T, 0.004, 2), cardMat, { x: -W / 2 + T / 2 }));
  root.add(mk(rbox(T, H, D - 2 * T, 0.004, 2), cardMat, { x: W / 2 - T / 2 }));

  const top = H / 2;
  // swinging flaps on pivots at the top edges
  const flap = (w, d, px, py, pz, axis, ang, ox, oz) => {
    const pv = new THREE.Group();
    pv.position.set(px, py, pz);
    pv.add(mk(rbox(w, 0.014, d, 0.004, 2), cardMat, { x: ox, z: oz }));
    pv.rotation[axis] = ang;
    root.add(pv);
    return pv;
  };
  const frontFlap = flap(0.61, 0.245, 0, top, D / 2 - 0.004, 'x', 2.55, 0, -0.1225);
  flap(0.61, 0.245, 0, top, -D / 2 + 0.004, 'x', -2.45, 0, 0.1225);
  flap(0.26, 0.49, W / 2 - 0.004, top, 0, 'z', -2.5, -0.13, 0);
  flap(0.26, 0.49, -W / 2 + 0.004, top, 0, 'z', 2.2, 0.13, 0);

  // shipping label on the front wall
  const labelTex = tex(512, 340, (ctx, w, h) => {
    const rnd = seeded(9);
    ctx.fillStyle = '#f7f4ec';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(6, 6, w - 12, 58);
    ctx.fillStyle = '#fff';
    ctx.font = '900 36px "Arial Black", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(t('EXPRESS · 空运', 'EXPRESS · AIR'), 24, 36);
    ctx.fillStyle = '#222';
    const cTo = t('收件人：拆礼物的你', 'To: You, the Gift Unwrapper');
    fitFont(ctx, cTo, 30, 'bold', sansFont, 464);
    ctx.fillText(cTo, 24, 104);
    const cIn = t('内件：空气（赠品）', 'Contents: Air (free gift)');
    fitFont(ctx, cIn, 30, 'bold', sansFont, 464);
    ctx.fillText(cIn, 24, 148);
    ctx.fillStyle = '#555';
    const cWt = t('重量：0 g · 请轻拿轻放', 'Weight: 0 g · Handle with care');
    fitFont(ctx, cWt, 22, 'bold', sansFont, 464);
    ctx.fillText(cWt, 24, 190);
    // barcode
    ctx.fillStyle = '#111';
    let bx = 24;
    while (bx < 240) {
      const bw = 2 + Math.floor(rnd() * 4) * 2;
      ctx.fillRect(bx, 228, bw, 76);
      bx += bw + 2 + Math.floor(rnd() * 3) * 2;
    }
    // big red "空" stamp
    ctx.save();
    ctx.translate(392, 240);
    ctx.rotate(-0.2);
    ctx.strokeStyle = 'rgba(196,30,47,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(196,30,47,0.85)';
    const cStamp = t('空', 'AIR');
    fitFont(ctx, cStamp, 92, '900', sansFont, 112);
    ctx.textAlign = 'center';
    ctx.fillText(cStamp, 0, 4);
    ctx.restore();
  });
  root.add(mk(new THREE.PlaneGeometry(0.25, 0.166), std({ map: labelTex, roughness: 0.7, metalness: 0 }), { x: 0.13, y: -0.03, z: D / 2 + 0.0015, cast: false }));

  // packing slip lying at the bottom inside
  const slipTex = tex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fbf8f0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#bbb';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#333';
    ctx.textAlign = 'center';
    const sHead = t('装箱清单', 'PACKING LIST');
    fitFont(ctx, sHead, 30, 'bold', sansFont, 220);
    ctx.fillText(sHead, w / 2, 62);
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", "Arial", sans-serif';
    ctx.fillStyle = '#666';
    const sAir = t('空气 × 1 箱', 'Air × 1 box');
    fitFont(ctx, sAir, 24, 'bold', sansFont, 220);
    ctx.fillText(sAir, w / 2, 118);
    const sVac = t('（已抽真空）', '(vacuum-sealed)');
    fitFont(ctx, sVac, 24, 'bold', sansFont, 220);
    ctx.fillText(sVac, w / 2, 158);
    ctx.fillStyle = '#c41e2f';
    const sThx = t('谢谢惠顾', 'Thanks for playing');
    fitFont(ctx, sThx, 26, 'bold', sansFont, 220);
    ctx.fillText(sThx, w / 2, 240);
  });
  root.add(mk(new THREE.PlaneGeometry(0.17, 0.21), std({ map: slipTex, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }), { x: 0.04, y: -H / 2 + T + 0.002, z: 0.02, rx: -Math.PI / 2, rz: 0.32, cast: false }));

  root.rotation.set(0.17, 0.38, 0);
  root.position.y = 0.03;
  group.add(halo('#d9b38c', 1.25, 0.17));

  group.userData.tick = (dt, t) => {
    root.rotation.z = Math.sin(t * 1.5) * 0.018;
    root.position.y = 0.03 + Math.sin(t * 1.9 + 1) * 0.007;
    frontFlap.rotation.x = 2.55 + Math.sin(t * 2.6) * 0.05;
  };
  return group;
}

/* -------------------------------------------------- 食堂的一次性筷子 */

export function buildChopsticks() {
  const group = new THREE.Group();
  const pose = new THREE.Group();
  group.add(pose);

  const sleeveTex = tex(256, 460, (ctx, w, h) => {
    ctx.fillStyle = '#f6efdf';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c41e2f';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = '#c41e2f';
    ctx.fillRect(20, h - 74, w - 40, 46);
    ctx.fillStyle = '#f6efdf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const kLabel = t('一次性筷子 · 请勿浪费', 'Disposable Chopsticks');
    fitFont(ctx, kLabel, 24, 'bold', sansFont, 222);
    ctx.fillText(kLabel, w / 2, h - 50);
    ctx.fillStyle = '#c41e2f';
    const chars = IS_EN ? ['EAT', 'ON', 'TIME'] : ['按', '时', '吃', '饭'];
    fitFont(ctx, 'TIME', 68, '900', sansFont, 210);
    for (let i = 0; i < chars.length; i++) ctx.fillText(chars[i], w / 2, IS_EN ? 150 + i * 90 : 84 + i * 78);
    ctx.fillStyle = '#b8862e';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('NO. 2026', w / 2, 38);
  });
  const sleeveMat = std({ map: sleeveTex, roughness: 0.74, metalness: 0, envMapIntensity: 0.4 });
  const wood = std({ color: 0xe9c891, roughness: 0.68, metalness: 0, envMapIntensity: 0.4 });
  const woodDark = std({ color: 0xd7b277, roughness: 0.7, metalness: 0, envMapIntensity: 0.4 });

  // full stick A + upper half of stick B (which split at the tip)
  pose.add(mk(new THREE.CylinderGeometry(0.023, 0.011, 0.78, 4), wood, { x: -0.036, ry: Math.PI / 4 }));
  pose.add(mk(new THREE.CylinderGeometry(0.023, 0.017, 0.5, 4), wood, { x: 0.036, y: 0.14, ry: Math.PI / 4 }));

  // broken lower half of stick B: one single piece (no extra slivers, so the tip never reads as a fork),
  // wobbling about the snap point hidden inside the sleeve; `frag` cancels the fixed 0.24 tilt so the
  // broken half starts collinear with upper stick B at the break and then swings out to its own lane
  const splinter = new THREE.Group();
  splinter.position.set(0.036, -0.1, 0);
  splinter.rotation.z = 0.24;
  const frag = new THREE.Group();
  frag.rotation.z = -0.24;
  frag.position.x = 0.004;
  splinter.add(frag);
  frag.add(mk(new THREE.CylinderGeometry(0.017, 0.003, 0.29, 4), woodDark, { y: -0.145, ry: Math.PI / 4 }));
  pose.add(splinter);

  // paper sleeve around the middle
  pose.add(mk(rbox(0.2, 0.36, 0.054, 0.008, 2), sleeveMat, {}));
  // crimped sleeve ends
  pose.add(mk(rbox(0.205, 0.016, 0.058, 0.004, 2), std({ color: 0xe8dfc9, roughness: 0.8 }), { y: 0.174 }));
  pose.add(mk(rbox(0.205, 0.016, 0.058, 0.004, 2), std({ color: 0xe8dfc9, roughness: 0.8 }), { y: -0.174 }));

  pose.rotation.set(0.06, -0.34, -0.55);
  pose.position.y = 0.02;
  group.add(halo('#ffd9a0', 1.15, 0.16));

  group.userData.tick = (dt, t) => {
    pose.rotation.z = -0.55 + Math.sin(t * 1.4) * 0.035;
    splinter.rotation.z = 0.24 + Math.sin(t * 4.5) * 0.035;
  };
  return group;
}

/* -------------------------------------------------- 快化掉的雪人 */

export function buildSnowman() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const snowBump = noiseTex(128, 0.5, 1.0, 9, { repeat: [3, 3] });
  const snow = std({ color: 0xf2f7ff, roughness: 0.88, metalness: 0, bumpMap: snowBump, bumpScale: 0.02, envMapIntensity: 0.38 });
  const coal = std({ color: 0x16171a, roughness: 0.6, metalness: 0.1 });
  const carrot = std({ color: 0xff8a2a, roughness: 0.55, metalness: 0 });
  const scarfRed = std({ color: 0xd6303c, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });
  const scarfCream = std({ color: 0xf4ecd8, roughness: 0.9, metalness: 0 });
  const twig = std({ color: 0x4a2f1c, roughness: 0.85, metalness: 0 });
  const black = std({ color: 0x121316, roughness: 0.3, metalness: 0.2, envMapIntensity: 1.0 });
  const puddleMat = phys({ color: 0x9fd8ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.8, depthWrite: false });

  // melt puddle
  root.add(mk(cyl(0.33, 0.35, 0.02, 40), puddleMat, { y: -0.31, sz: 0.82, cast: false }));
  root.add(mk(sph(0.075, 16, 10), puddleMat, { x: 0.3, y: -0.315, z: 0.12, sy: 0.12, sz: 1.3, cast: false }));
  root.add(mk(sph(0.06, 16, 10), puddleMat, { x: -0.27, y: -0.315, z: 0.15, sy: 0.12, sz: 1.2, cast: false }));

  // body
  root.add(mk(sph(0.21, 32, 22), snow, { y: -0.115, sy: 0.9 }));
  root.add(mk(sph(0.155, 28, 20), snow, { y: 0.125 }));
  const head = mk(sph(0.11, 28, 20), snow, { y: 0.335 });
  root.add(head);

  // face
  for (const sx of [-1, 1]) root.add(mk(sph(0.016, 12, 10), coal, { x: sx * 0.04, y: 0.365, z: 0.093, sz: 0.6 }));
  root.add(mk(new THREE.CylinderGeometry(0.0, 0.024, 0.13, 12), carrot, { y: 0.316, z: 0.168, rx: 1.75 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * Math.PI;
    root.add(mk(sph(0.0115, 10, 8), coal, { x: -Math.cos(a) * 0.05, y: 0.301 - Math.sin(a) * 0.02, z: 0.088, sz: 0.6, cast: false }));
  }
  // buttons
  for (const [y, z] of [[0.18, 0.142], [0.12, 0.153], [0.06, 0.14]]) {
    root.add(mk(sph(0.017, 12, 10), coal, { y, z, sz: 0.55, cast: false }));
  }

  // scarf
  root.add(mk(torus(0.098, 0.034, 12, 40), scarfRed, { y: 0.238, rx: Math.PI / 2, sz: 0.8 }));
  root.add(mk(sph(0.038, 14, 12), scarfRed, { x: 0.06, y: 0.226, z: 0.105 }));
  const tail = new THREE.Group();
  tail.position.set(0.082, 0.13, 0.12);
  tail.rotation.z = -0.14;
  tail.add(mk(rbox(0.075, 0.21, 0.028, 0.012, 3), scarfRed, {}));
  tail.add(mk(rbox(0.078, 0.03, 0.031, 0.008, 2), scarfCream, { y: 0.055 }));
  tail.add(mk(rbox(0.078, 0.03, 0.031, 0.008, 2), scarfCream, { y: -0.02 }));
  tail.add(mk(rbox(0.078, 0.05, 0.031, 0.008, 2), scarfCream, { y: -0.095 }));
  root.add(tail);

  // twig arms
  root.add(mk(cyl(0.011, 0.007, 0.24, 8), twig, { x: -0.215, y: 0.175, rz: 1.05 }));
  root.add(mk(cyl(0.011, 0.007, 0.24, 8), twig, { x: 0.215, y: 0.17, rz: -1.0 }));
  root.add(mk(cyl(0.006, 0.004, 0.075, 6), twig, { x: -0.3, y: 0.245, rz: 0.35 }));
  root.add(mk(cyl(0.006, 0.004, 0.075, 6), twig, { x: 0.3, y: 0.24, rz: -0.5 }));

  // top hat
  const hat = new THREE.Group();
  hat.position.set(0, 0.43, 0);
  hat.rotation.set(-0.05, 0, 0.13);
  hat.add(mk(cyl(0.11, 0.11, 0.016, 32), black, { y: 0.008 }));
  hat.add(mk(cyl(0.068, 0.072, 0.15, 28), black, { y: 0.092 }));
  hat.add(mk(cyl(0.074, 0.075, 0.032, 28), scarfRed, { y: 0.04 }));
  hat.add(mk(sph(0.068, 24, 10), black, { y: 0.166, sy: 0.22 }));
  root.add(hat);

  // a nervous sweat drop sliding down the head
  const dropMat = phys({ color: 0x8fd8ff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.85, clearcoat: 1, envMapIntensity: 2.0, depthWrite: false });
  const drop = mk(
    lathe([[0.0, 0.0], [0.012, 0.008], [0.017, 0.024], [0.011, 0.042], [0.0, 0.052]], 14),
    dropMat,
    { x: 0.088, y: 0.4, z: 0.06, cast: false },
  );
  root.add(drop);

  root.rotation.set(0.03, 0.0, 0);
  group.rotation.y = -0.3;
  root.position.y = 0.02;
  group.add(halo('#bfe6ff', 1.25, 0.18));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    root.rotation.z = Math.sin(t * 1.4) * 0.018;
    hat.rotation.z = 0.13 + Math.sin(t * 1.9 + 0.6) * 0.03;
    const p = (t * 0.35) % 1;
    drop.position.y = 0.404 - p * 0.15;
    const fade = Math.pow(Math.sin(Math.PI * p), 0.6);
    dropMat.opacity = 0.88 * fade;
    drop.scale.setScalar(0.8 + 0.35 * p);
    acc += dt;
    if (acc > 0.2) {
      acc = 0;
      const a = Math.random() * TAU;
      emitLocal(env, group, Math.cos(a) * 0.26, -0.2 + Math.random() * 0.58, 0.1, {
        count: 1, colors: ['#ffffff', '#bfe6ff', '#dff2ff'], speed: 0.09, up: 0.4, spread: 0.04, life: 1.1, size: 0.07, gravity: -0.08, drag: 0.6,
      });
    }
  };
  return group;
}

/* -------------------------------------------------- 挤到变形的牙膏 */

export function buildToothpaste() {
  const group = new THREE.Group();
  const pose = new THREE.Group();
  group.add(pose);

  const labelTex = tex(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f7fbfc';
    ctx.fillRect(0, 0, w, h);
    // teal bands top & bottom
    let g = ctx.createLinearGradient(0, 0, 0, 78);
    g.addColorStop(0, '#17b6c8');
    g.addColorStop(1, '#0f93a6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 78);
    ctx.fillStyle = '#12a6b8';
    ctx.fillRect(0, h - 84, w, 84);
    // diagonal swoosh
    ctx.fillStyle = 'rgba(23,182,200,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.quadraticCurveTo(w * 0.28, 190, 0, 300);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 250);
    ctx.quadraticCurveTo(w * 0.72, 300, w, 420);
    ctx.closePath();
    ctx.fill();
    // front & back labels
    for (const cx of [w / 2, 0, w]) {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0e7f90';
      const pName = t('薄荷牙膏', 'MINT TOOTHPASTE');
      fitFont(ctx, pName, 92, '900', sansFont, 700);
      ctx.fillText(pName, 0, 208);
      ctx.fillStyle = '#17b6c8';
      ctx.font = '900 46px "Arial Black", Arial, sans-serif';
      ctx.fillText('MINT FRESH', 0, 288);
      ctx.fillStyle = '#ffffff';
      const pNet = t('净含量 120g · 清新口气', 'Net wt 120 g · Fresh breath');
      fitFont(ctx, pNet, 30, 'bold', sansFont, 720);
      ctx.fillText(pNet, 0, h - 42);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillText('FRESH · CLEAN · COOL', 0, 40);
      // little mint leaves
      ctx.fillStyle = '#7fe0c8';
      for (const [lx, ly, r] of [[-190, 210, -0.5], [190, 210, 0.5]]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(r);
        ctx.beginPath();
        ctx.ellipse(0, 0, 46, 18, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    // soft highlight
    const hg = ctx.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    hg.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);
  });
  const tubeMat = phys({ map: labelTex, roughness: 0.3, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 1.0 });

  // squeezed tube: cylinder deformed into a flat tube with a waist dent & tapered shoulder
  const tubeGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.44, 32, 22, false);
  const pos = tubeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i);
    const y = pos.getY(i);
    const u = y / 0.44; // -0.5 .. 0.5 (top = nozzle end)
    const tailT = Math.min(1, Math.max(0, (-u - 0.08) / 0.42));
    const waist = Math.exp(-Math.pow((u + 0.05) / 0.17, 2));
    let sx = 1 + 0.16 * tailT - 0.3 * waist;
    let sz = 0.52 - 0.26 * tailT - 0.14 * waist;
    const topT = Math.max(0, (u - 0.32) / 0.18);
    sx *= 1 - 0.5 * topT * topT;
    sz *= 1 - 0.05 * topT * topT;
    x *= sx;
    z *= sz;
    if (tailT > 0.8) z += Math.sin(x * 260) * 0.0025 * (tailT - 0.8) * 5;
    pos.setXYZ(i, x, y, z);
  }
  tubeGeo.computeVertexNormals();
  pose.add(mk(tubeGeo, tubeMat, { ry: Math.PI }));

  // crimped tail
  const crimpMat = std({ color: 0xdfeef1, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.8 });
  pose.add(mk(rbox(0.155, 0.032, 0.016, 0.006, 2), crimpMat, { y: -0.228 }));
  for (let i = -2; i <= 2; i++) pose.add(mk(rbox(0.012, 0.036, 0.019, 0.003, 1), std({ color: 0xb9d6dc, roughness: 0.5 }), { x: i * 0.03, y: -0.23, cast: false }));

  // shoulder + nozzle
  const whiteCap = phys({ color: 0xf4fafb, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.0 });
  const tealMat = phys({ color: 0x17b6c8, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.0 });
  pose.add(mk(cyl(0.03, 0.052, 0.05, 28), whiteCap, { y: 0.245 }));
  pose.add(mk(torus(0.035, 0.008, 8, 24), tealMat, { y: 0.272, rx: Math.PI / 2 }));
  pose.add(mk(cyl(0.022, 0.03, 0.036, 24), whiteCap, { y: 0.292 }));

  // squeezed-out paste swirl: white curl with a teal stripe
  const pasteMat = phys({ color: 0xffffff, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });
  const stripeMat = phys({ color: 0x27c6d8, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
  const swirl = new THREE.Group();
  swirl.position.set(0, 0.3, 0);
  const ptsW = [], ptsT = [];
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * Math.PI * 2.4;
    const r = 0.006 + a * 0.009;
    const yy = a * 0.0046;
    ptsW.push(new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r * 0.82));
    ptsT.push(new THREE.Vector3(Math.cos(a + 0.05) * (r + 0.007), yy + 0.006, Math.sin(a + 0.05) * (r + 0.007) * 0.82));
  }
  swirl.add(mk(tube(ptsW, 0.02, { tubular: 84, radial: 8 }), pasteMat, {}));
  swirl.add(mk(tube(ptsT.slice(8), 0.0065, { tubular: 64, radial: 6 }), stripeMat, { cast: false }));
  swirl.add(mk(sph(0.023, 16, 12), pasteMat, { y: 0.004 }));
  pose.add(swirl);
  const glint = glowSprite('#e6fbff', 0.15, 0.4);
  glint.position.set(0.02, 0.34, 0.09);
  pose.add(glint);

  pose.rotation.set(0.05, 0, -0.24);
  pose.position.y = -0.03;
  group.rotation.y = -0.3;
  group.add(halo('#9fe8ff', 1.15, 0.17));

  group.userData.tick = (dt, t) => {
    pose.rotation.z = -0.24 + Math.sin(t * 1.5) * 0.03;
    swirl.rotation.y = t * 0.55;
    const k = 0.5 + 0.5 * Math.sin(t * 3.2);
    glint.material.opacity = 0.18 + 0.4 * k;
    glint.scale.setScalar(0.11 + 0.08 * k);
  };
  return group;
}

/* -------------------------------------------------- 大半袋空气的薯片 */

function saddleChipGeo(size = 0.085, curve = 0.032) {
  const N = 12;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * 2 - 1;
      const t = (j / N) * 2 - 1;
      const d = Math.max(Math.abs(s), Math.abs(t));
      const k = 1 - 0.2 * Math.pow(d, 4);
      const x = s * size * k;
      const z = t * size * k;
      const y = (s * s - t * t) * curve + 0.012 * Math.cos(s * 3) * Math.cos(t * 3);
      pos.push(x, y, z);
      uv.push(i / N, j / N);
    }
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const c = a + N + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildChips() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bagG = new THREE.Group();
  root.add(bagG);

  // puffy foil bag (deformed rounded box)
  const bagGeo = rbox(0.46, 0.6, 0.12, 0.058, 6);
  const bp = bagGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const u = Math.min(1, Math.max(0, bp.getY(i) / 0.6 + 0.5));
    const bulge = 0.42 + 0.72 * Math.pow(Math.sin(Math.PI * u), 0.6);
    bp.setZ(i, bp.getZ(i) * bulge);
    // pinch the side seals a touch near the top and bottom
    bp.setX(i, bp.getX(i) * (0.96 + 0.04 * Math.sin(Math.PI * u)));
  }
  bagGeo.computeVertexNormals();
  const foilMat = phys({ color: 0xffcf3d, roughness: 0.28, metalness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 1.15 });
  bagG.add(mk(bagGeo, foilMat, {}));

  // printed label, gently wrapped on the pillow front
  const labelTex = tex(640, 840, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe55e');
    g.addColorStop(0.55, '#ffc32b');
    g.addColorStop(1, '#ff9f1c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // sunburst
    ctx.save();
    ctx.translate(w / 2, 430);
    for (let i = 0; i < 24; i++) {
      ctx.rotate(TAU / 24);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(520, -70);
      ctx.lineTo(520, 70);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // red banner
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath();
    ctx.roundRect(26, 28, w - 52, 104, 18);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 70px "Arial Black", Arial, sans-serif';
    ctx.fillText('POTATO CHIPS', w / 2, 82);
    // subline
    ctx.fillStyle = '#7a2c00';
    const cSub = t('大波浪薯片 · 精选氮气', 'WAVY CHIPS · SELECTED NITROGEN');
    fitFont(ctx, cSub, 44, '900', sansFont, 560);
    ctx.fillText(cSub, w / 2, 186);
    // white badge circle
    ctx.fillStyle = '#fff8e2';
    ctx.beginPath();
    ctx.arc(w / 2, 430, 168, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d92b2b';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fillStyle = '#d92b2b';
    ctx.font = '900 112px "Arial Black", Arial, sans-serif';
    ctx.fillText('70%', w / 2, 400);
    ctx.fillStyle = '#b3211f';
    const cAir = t('都是空气', 'JUST AIR');
    fitFont(ctx, cAir, 54, '900', sansFont, 286);
    ctx.fillText(cAir, w / 2, 492);
    // little chips around the badge
    for (const [x, y, r] of [[92, 320, -0.4], [548, 330, 0.5], [96, 540, 0.3], [552, 550, -0.3]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.fillStyle = '#f6d98a';
      ctx.strokeStyle = '#c99a3a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 34, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 16, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // bottom band
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath();
    ctx.roundRect(24, 676, w - 48, 88, 16);
    ctx.fill();
    ctx.fillStyle = '#fff';
    const cNet = t('净含量：薯片 30g ＋ 氮气 100g', 'Net wt: chips 30 g + nitrogen 100 g');
    fitFont(ctx, cNet, 36, 'bold', sansFont, 556);
    ctx.fillText(cNet, w / 2, 721);
    ctx.fillStyle = '#7a3a00';
    const cNote = t('图片仅供参考 · 开袋请深呼吸', 'Serving suggestion · open and breathe deeply');
    fitFont(ctx, cNote, 26, 'bold', sansFont, 560);
    ctx.fillText(cNote, w / 2, 806);
  });
  const labelGeo = new THREE.PlaneGeometry(0.42, 0.55, 10, 12);
  const lp = labelGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const u = Math.min(1, Math.abs(lp.getX(i) / 0.21));
    const v = Math.min(1, Math.abs(lp.getY(i) / 0.275));
    const cu = Math.max(0, Math.cos((u * Math.PI) / 2));
    const cv = Math.max(0, Math.cos((v * Math.PI) / 2));
    lp.setZ(i, 0.046 + 0.042 * Math.pow(cu, 0.6) * Math.pow(cv, 0.6));
  }
  labelGeo.computeVertexNormals();
  bagG.add(mk(labelGeo, std({ map: labelTex, roughness: 0.3, metalness: 0.35, envMapIntensity: 1.0 }), { cast: false }));

  // crimped seals top & bottom
  const sealMat = std({ color: 0xe8ecf0, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.3 });
  for (const sy of [-1, 1]) {
    bagG.add(mk(rbox(0.44, 0.05, 0.03, 0.01, 2), sealMat, { y: sy * 0.305 }));
    for (const dy of [-0.012, 0.012]) bagG.add(mk(rbox(0.445, 0.006, 0.034, 0.002, 1), std({ color: 0xc6ccd4, metalness: 0.9, roughness: 0.35 }), { y: sy * 0.305 + dy, cast: false }));
  }

  // a few real 3D chips floating beside the bag
  const chipTex = tex(128, 128, (ctx, w, h) => {
    const rnd = seeded(4);
    ctx.fillStyle = '#f2d27e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = rnd() > 0.45 ? 'rgba(210,160,70,0.55)' : 'rgba(255,240,190,0.6)';
      const rr = 2 + rnd() * 6;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, rr, rr * 0.7, rnd() * 3, 0, TAU);
      ctx.fill();
    }
  });
  const chipMat = std({ map: chipTex, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.45 });
  const chipGeo = saddleChipGeo(0.085, 0.034);
  const chips = [];
  for (const [x, y, z, rx, ry, rz] of [
    [0.3, 0.25, 0.05, 0.5, 0.6, 0.2],
    [0.34, 0.07, 0.0, -0.4, -0.5, 0.9],
    [0.27, -0.08, 0.08, 0.95, 0.2, -0.4],
  ]) {
    const m = mk(chipGeo, chipMat, { x, y, z, rx, ry, rz });
    root.add(m);
    chips.push({ m, x, y, z, rx, ry, rz, ph: chips.length * 1.9 });
  }

  bagG.rotation.z = -0.05;
  bagG.position.x = -0.06;
  root.position.y = -0.01;
  group.rotation.y = -0.24;
  group.add(halo('#ffd24a', 1.25, 0.18));

  group.userData.tick = (dt, t) => {
    const b = Math.sin(t * 2.2);
    bagG.scale.set(1 - 0.015 * b, 1, 1 + 0.06 * b);
    for (const c of chips) {
      c.m.position.y = c.y + Math.sin(t * 2.1 + c.ph) * 0.016;
      c.m.position.x = c.x + Math.sin(t * 1.3 + c.ph) * 0.01;
      c.m.rotation.y = c.ry + Math.sin(t * 1.4 + c.ph) * 0.35;
      c.m.rotation.z = c.rz + Math.sin(t * 1.1 + c.ph) * 0.2;
    }
  };
  return group;
}

/* -------------------------------------------------- 没电的遥控器 */

export function buildRemote() {
  const group = new THREE.Group();
  const pose = new THREE.Group();
  group.add(pose);

  const faceTex = tex(512, 1280, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // rounded body face
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(8, 8, w - 16, h - 16, 78);
    ctx.clip();
    let g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#31353d');
    g.addColorStop(0.5, '#23262c');
    g.addColorStop(1, '#191b20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soft edge highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // LED socket
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.arc(256, 62, 18, 0, TAU);
    ctx.fill();
    // power key pad (3D button sits on top)
    ctx.fillStyle = '#15171b';
    ctx.beginPath();
    ctx.roundRect(56, 118, 76, 76, 22);
    ctx.fill();
    // TV / AV labels
    ctx.fillStyle = '#7d8798';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('TV', 420, 138);
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('AV · HDMI', 420, 172);
    // D-pad shadow + arrows
    ctx.fillStyle = '#15171b';
    ctx.beginPath();
    ctx.arc(256, 400, 138, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#aeb7c4';
    const tri = (x, y, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(15, 12);
      ctx.lineTo(-15, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    tri(256, 288, 0);
    tri(256, 512, Math.PI);
    tri(144, 400, -Math.PI / 2);
    tri(368, 400, Math.PI / 2);
    ctx.fillStyle = '#d6dde6';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText('OK', 256, 400);

    // volume & channel rockers
    const rocker = (cx, label, top, mid, bot) => {
      ctx.fillStyle = '#353a44';
      ctx.beginPath();
      ctx.roundRect(cx - 34, 286, 68, 228, 34);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, 400);
      ctx.lineTo(cx + 26, 400);
      ctx.stroke();
      ctx.fillStyle = '#cfd6df';
      ctx.font = 'bold 34px Arial, sans-serif';
      ctx.fillText(top, cx, 330);
      ctx.fillText(mid, cx, 402);
      ctx.fillText(bot, cx, 474);
      ctx.fillStyle = '#7d8798';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText(label, cx, 546);
    };
    rocker(92, 'VOL', '+', '', '−');
    rocker(420, 'CH', '▲', '', '▼');

    // number pad
    const keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['INPUT', '0', 'MUTE'],
    ];
    const xs = [138, 256, 374];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = xs[c];
        const cy = 617 + r * 88;
        const kg = ctx.createLinearGradient(0, cy - 37, 0, cy + 37);
        kg.addColorStop(0, '#3d424d');
        kg.addColorStop(0.2, '#333844');
        kg.addColorStop(1, '#24272e');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.roundRect(cx - 52, cy - 37, 104, 74, 16);
        ctx.fill();
        ctx.fillStyle = '#e8edf3';
        const label = keys[r][c];
        ctx.font = label.length > 1 ? 'bold 22px Arial, sans-serif' : '900 44px Arial, sans-serif';
        ctx.fillText(label, cx, cy + 2);
      }
    }
    // coloured button shadows
    const colX = [112, 208, 304, 400];
    const cols = ['#4a1618', '#163a22', '#4a3a14', '#14274a'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(colX[i], 1000, 30, 0, TAU);
      ctx.fill();
    }
    // brand
    ctx.fillStyle = '#6d7787';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('U N I V E R S A L   R E M O T E', 256, 1124);
    ctx.fillStyle = '#4f5866';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('MODEL RM-2026', 256, 1168);
  });
  const faceMat = std({ map: faceTex, transparent: true, roughness: 0.48, metalness: 0.12, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false });

  const plastic = std({ color: 0x23262c, roughness: 0.5, metalness: 0.15, envMapIntensity: 0.8 });
  const btnDark = std({ color: 0x3a3f49, roughness: 0.38, metalness: 0.25, envMapIntensity: 0.9 });
  const btnRed = phys({ color: 0xe23b3b, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });

  const W = 0.24, H = 0.62, D = 0.05;
  pose.add(mk(rbox(W, H, D, 0.035, 5), plastic, {}));
  pose.add(mk(new THREE.PlaneGeometry(W, H), faceMat, { z: D / 2 + 0.0012, cast: false }));
  // IR emitter dome on top
  pose.add(mk(sph(0.019, 16, 12), phys({ color: 0x4a0f12, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 }), { y: H / 2 + 0.004, z: 0 }));

  // 3D keys
  const X = (px) => (px / 512 - 0.5) * W;
  const Y = (py) => (0.5 - py / 1280) * H;
  const Z = D / 2 + 0.006;
  // power
  pose.add(mk(rbox(0.05, 0.05, 0.016, 0.02, 4), btnRed, { x: X(94), y: Y(156), z: Z }));
  // d-pad ring + OK
  pose.add(mk(torus(0.058, 0.021, 12, 44), btnDark, { x: 0, y: Y(400), z: Z + 0.002 }));
  pose.add(mk(cyl(0.032, 0.032, 0.018, 24), btnDark, { x: 0, y: Y(400), z: Z + 0.002, rx: Math.PI / 2 }));
  // rockers
  pose.add(mk(rbox(0.04, 0.125, 0.016, 0.014, 3), btnDark, { x: X(92), y: Y(400), z: Z }));
  pose.add(mk(rbox(0.04, 0.125, 0.016, 0.014, 3), btnDark, { x: X(420), y: Y(400), z: Z }));
  // colour buttons
  const cMats = [
    phys({ color: 0xe23b3b, roughness: 0.28, clearcoat: 0.6, envMapIntensity: 0.9 }),
    phys({ color: 0x3fbf5f, roughness: 0.28, clearcoat: 0.6, envMapIntensity: 0.9 }),
    phys({ color: 0xf0c02c, roughness: 0.28, clearcoat: 0.6, envMapIntensity: 0.9 }),
    phys({ color: 0x3a7be0, roughness: 0.28, clearcoat: 0.6, envMapIntensity: 0.9 }),
  ];
  [112, 208, 304, 400].forEach((px, i) => {
    pose.add(mk(cyl(0.019, 0.019, 0.016, 20), cMats[i], { x: X(px), y: Y(1000), z: Z, rx: Math.PI / 2 }));
  });

  // weak LED
  const ledMat = std({ color: 0x3a0a0a, emissive: 0xff2a1a, emissiveIntensity: 0.08, roughness: 0.3, metalness: 0 });
  pose.add(mk(sph(0.011, 12, 10), ledMat, { y: Y(62), z: Z - 0.002, sz: 0.7, cast: false }));
  const ledGlow = glowSprite('#ff2a1a', 0.12, 0);
  ledGlow.position.set(0, Y(62), Z + 0.006);
  pose.add(ledGlow);

  pose.rotation.set(-0.12, 0, 0.04);
  pose.position.y = 0.02;
  group.rotation.y = -0.3;
  group.add(halo('#8fa8ff', 1.15, 0.16));

  group.userData.tick = (dt, t) => {
    pose.rotation.z = 0.04 + Math.sin(t * 1.3) * 0.018;
    const p = (t * 0.55) % 1;
    const spike = Math.exp(-Math.pow((p - 0.12) / 0.05, 2));
    const flicker = Math.max(0, spike * (0.55 + 0.45 * Math.sin(t * 58)));
    ledMat.emissiveIntensity = 0.06 + 2.4 * flicker;
    ledGlow.material.opacity = 0.55 * flicker;
    ledGlow.scale.setScalar(0.09 + 0.1 * flicker);
  };
  return group;
}

/* -------------------------------------------------- 歪掉的树顶星 */

function starShape(R, r, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 === 0 ? R : r;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function buildTopper() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const starG = new THREE.Group();
  root.add(starG);

  const gold = std({ color: 0xffd24a, metalness: 0.94, roughness: 0.12, envMapIntensity: 2.5, emissive: 0x8a4a00, emissiveIntensity: 0.42 });
  const goldDeep = std({ color: 0xffb93a, metalness: 1, roughness: 0.24, envMapIntensity: 2.0, emissive: 0x6a3c00, emissiveIntensity: 0.35 });
  const steelCoil = std({ color: 0xcfd5db, metalness: 1, roughness: 0.24, envMapIntensity: 1.5 });
  const gemMat = phys({ color: 0xd8243a, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, emissive: 0x5a0010, emissiveIntensity: 0.5 });

  // main star + raised inner star relief
  const starGeo = new THREE.ExtrudeGeometry(starShape(0.26, 0.115), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3, curveSegments: 4 });
  starGeo.translate(0, 0, -0.03);
  starG.add(mk(starGeo, gold, {}));
  const innerGeo = new THREE.ExtrudeGeometry(starShape(0.155, 0.07), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4 });
  innerGeo.translate(0, 0, -0.006);
  starG.add(mk(innerGeo, goldDeep, { z: 0.054 }));

  // tips beads
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * TAU) / 5;
    starG.add(mk(sph(0.024, 16, 12), gold, { x: Math.cos(a) * 0.275, y: Math.sin(a) * 0.275 }));
  }
  // centre gem + bezel
  starG.add(mk(sph(0.03, 20, 14), gemMat, { z: 0.07, sz: 0.62, cast: false }));
  starG.add(mk(torus(0.038, 0.008, 8, 24), gold, { z: 0.068 }));

  // coiled spring clip beneath the star
  const coils = [0.045, 0.038, 0.032, 0.026];
  coils.forEach((R, i) => {
    starG.add(mk(torus(R, 0.0085, 8, 26), i % 2 ? steelCoil : gold, { y: -0.205 - i * 0.03, z: -0.01, rx: Math.PI / 2 + 0.12 * i, cast: false }));
  });
  starG.add(mk(sph(0.02, 12, 10), gold, { y: -0.33, z: -0.01 }));

  // twinkles orbiting the star
  const twinkles = [];
  for (let i = 0; i < 4; i++) {
    const s = glowSprite('#fff0b8', 0.16, 0.6);
    starG.add(s);
    twinkles.push(s);
  }

  starG.rotation.set(0.02, -0.25, 0.2);
  root.position.y = 0.07;
  root.scale.setScalar(1.06);
  group.add(halo('#ffd76a', 1.3, 0.24));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    // crooked star swinging gently on its spring
    starG.rotation.z = 0.2 + Math.sin(t * 1.6) * 0.055;
    starG.rotation.y = -0.25 + Math.sin(t * 0.8) * 0.24;
    starG.rotation.x = 0.02 + Math.sin(t * 1.1 + 0.4) * 0.04;
    for (let i = 0; i < twinkles.length; i++) {
      const a = t * 1.1 + (i / twinkles.length) * TAU;
      twinkles[i].position.set(Math.cos(a) * 0.33, Math.sin(a * 1.3 + i) * 0.26, 0.08 + Math.sin(a) * 0.08);
      const k = 0.5 + 0.5 * Math.sin(t * 4.2 + i * 1.7);
      twinkles[i].material.opacity = 0.2 + 0.6 * k;
      twinkles[i].scale.setScalar(0.1 + 0.12 * k);
    }
    gemMat.emissiveIntensity = 0.4 + 0.3 * Math.sin(t * 3.1);
    acc += dt;
    if (acc > 0.13) {
      acc = 0;
      const a = Math.random() * TAU;
      const rr = 0.12 + Math.random() * 0.3;
      emitLocal(env, group, Math.cos(a) * rr, Math.sin(a) * rr * 0.8 + 0.06, 0.1, {
        count: 1, colors: ['#ffd76a', '#fff3c4', '#ffb838', '#ffffff'], speed: 0.14, up: 0.6, spread: 0.04, life: 1.15, size: 0.085, gravity: -0.3, drag: 0.45,
      });
    }
  };
  return group;
}

/* -------------------------------------------------- 泡着枸杞的保温杯 */

export function buildThermos() {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const flask = new THREE.Group();
  root.add(flask);

  const brushed = brushedTex(0.66, 7);
  const steel = std({ color: 0xdfe3e8, metalness: 1, roughness: 0.26, roughnessMap: brushed, envMapIntensity: 1.55 });
  const steelInside = std({ color: 0xb9bfc7, metalness: 1, roughness: 0.36, envMapIntensity: 1.2 });
  const goldMat = std({ color: 0xffc24d, metalness: 1, roughness: 0.18, envMapIntensity: 1.6 });
  const tea = phys({ color: 0x9a3418, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25, emissive: 0x3a0e04, emissiveIntensity: 0.35 });
  const berryMat = phys({ color: 0xe8432a, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.18, envMapIntensity: 0.9, emissive: 0x4a0c04, emissiveIntensity: 0.28 });

  // open vacuum flask body: outer wall, rolled lip, inner wall
  const bodyGeo = lathe(
    [
      [0.0, -0.25],
      [0.09, -0.25],
      [0.11, -0.235],
      [0.115, -0.2],
      [0.115, 0.15],
      [0.108, 0.185],
      [0.092, 0.205],
      [0.088, 0.215],
      [0.083, 0.215],
      [0.08, 0.2],
      [0.078, 0.12],
      [0.0, 0.12],
    ],
    48,
  );
  flask.add(mk(bodyGeo, steel, {}));
  // inner liner tinted slightly darker (extra ring just under the rim)
  flask.add(mk(cyl(0.082, 0.082, 0.03, 36, true), steelInside, { y: 0.2, cast: false }));
  // gold trim bands
  flask.add(mk(torus(0.089, 0.008, 8, 40), goldMat, { y: 0.206, rx: Math.PI / 2 }));
  flask.add(mk(cyl(0.1165, 0.1165, 0.02, 48), goldMat, { y: -0.19 }));
  // tea surface
  flask.add(mk(cyl(0.077, 0.077, 0.008, 36), tea, { y: 0.158, cast: false }));

  // goji berries floating in the tea
  const rnd = seeded(21);
  const berries = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd() * 0.5;
    const r = i === 0 ? 0.012 : 0.032 + rnd() * 0.028;
    const b = mk(sph(0.019, 14, 10), berryMat, { x: Math.cos(a) * r, y: 0.166, z: Math.sin(a) * r, sx: 1.28, sy: 0.68, sz: 0.86, ry: a, cast: false });
    flask.add(b);
    berries.push({ b, ph: rnd() * TAU, ay: a });
  }

  // printed decal on the front
  const decalTex = tex(640, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c41e2f';
    const fMain = t('多喝热水', 'DRINK MORE WATER');
    fitFont(ctx, fMain, 108, '900', sansFont, 560);
    ctx.fillText(fMain, w / 2, 108);
    ctx.fillStyle = '#b8862e';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(t('KEEP  WARM  ·  枸杞养生', 'KEEP  WARM  ·  GOJI WELLNESS'), w / 2, 196);
    ctx.fillStyle = '#c41e2f';
    ctx.fillRect(170, 226, 300, 5);
  });
  flask.add(
    mk(
      new THREE.CylinderGeometry(0.117, 0.117, 0.1, 32, 1, true, -0.85, 1.7),
      std({ map: decalTex, transparent: true, roughness: 0.36, metalness: 0.35, envMapIntensity: 1.0, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false }),
      { y: 0.045, cast: false },
    ),
  );

  // lid cup set down beside the flask
  const cupGeo = lathe(
    [
      [0.0, -0.055],
      [0.075, -0.055],
      [0.088, -0.04],
      [0.09, 0.02],
      [0.094, 0.045],
      [0.09, 0.052],
      [0.084, 0.052],
      [0.08, 0.02],
      [0.078, -0.035],
      [0.0, -0.035],
    ],
    40,
  );
  const cup = mk(cupGeo, steel, { x: 0.23, y: -0.198, z: 0.05 });
  root.add(cup);
  root.add(mk(torus(0.091, 0.006, 6, 36), goldMat, { x: 0.23, y: -0.15, z: 0.05, rx: Math.PI / 2 }));

  const steam = createSteam({ count: 7, color: '#fff4ea', x: 0, y: 0.22, z: 0, spread: 0.12, rise: 0.5, size: 0.22, grow: 1.7, opacity: 0.24, duration: 2.7 });
  root.add(steam.group);

  flask.rotation.z = -0.06;
  root.position.y = 0.03;
  group.rotation.y = -0.3;
  group.add(halo('#ffb46b', 1.2, 0.17));

  group.userData.tick = (dt, t) => {
    steam.update(dt, t);
    flask.rotation.z = -0.06 + Math.sin(t * 1.2) * 0.015;
    for (const br of berries) {
      br.b.position.y = 0.166 + Math.sin(t * 1.8 + br.ph) * 0.004;
      br.b.rotation.y = br.ay + Math.sin(t * 0.6 + br.ph) * 0.3;
    }
  };
  return group;
}
