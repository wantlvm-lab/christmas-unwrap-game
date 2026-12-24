// SSR 传说 — Rolex, Cybertruck, 1 kg gold bar.
import * as THREE from 'three';
import {
  TAU,
  basic,
  brushedTex,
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
  tex,
  torus,
} from './materials.js';

/* -------------------------------------------------- 劳力士绿水鬼 */

export function buildRolex() {
  const group = new THREE.Group();
  const watch = new THREE.Group();
  watch.position.y = -0.08;
  group.add(watch);

  const steel = phys({ color: 0xe2e6e9, metalness: 1, roughness: 0.12, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 1.6 });
  const steelLink = std({ color: 0xd6dadd, metalness: 1, roughness: 0.16, envMapIntensity: 1.45 });
  const greenCeramic = phys({ color: 0x0f7a45, metalness: 0.25, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });

  // --- Oyster bracelet: links sampled along a loop from the top lug to the bottom lug behind the case
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 0.275, 0.005],
      [0, 0.37, -0.015],
      [0, 0.48, -0.075],
      [0, 0.53, -0.16],
      [0, 0.47, -0.235],
      [0, 0.32, -0.27],
      [0, 0.14, -0.275],
      [0, -0.03, -0.265],
      [0, -0.17, -0.235],
      [0, -0.255, -0.175],
      [0, -0.285, -0.095],
      [0, -0.265, -0.03],
      [0, -0.21, 0.0],
      [0, -0.125, 0.005],
    ].map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'catmullrom',
    0.5,
  );
  const N = 26;
  const loopC = new THREE.Vector3(0, 0.09, -0.13);
  const centerGeo = rbox(0.072, 0.054, 0.036, 0.013, 2);
  const outerGeo = rbox(0.04, 0.05, 0.032, 0.011, 2);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const P = curve.getPointAt(u);
    const T = curve.getTangentAt(u).normalize();
    const R = P.clone().sub(loopC).normalize();
    // orthogonalize R against T
    R.addScaledVector(T, -R.dot(T)).normalize();
    const X = new THREE.Vector3().crossVectors(T, R).normalize();
    const m = new THREE.Matrix4().makeBasis(X, T, R);
    const link = new THREE.Group();
    link.position.copy(P);
    link.quaternion.setFromRotationMatrix(m);
    // small overlap gap avoidance: shrink slightly toward loop
    link.add(mk(centerGeo, steelLink, {}));
    link.add(mk(outerGeo, steelLink, { x: 0.059 }));
    link.add(mk(outerGeo, steelLink, { x: -0.059 }));
    // bright edge polish line on center link
    link.add(mk(rbox(0.074, 0.012, 0.038, 0.005, 1), steel, { z: 0.004, cast: false }));
    watch.add(link);
  }

  // --- case (center at y = 0.08)
  const head = new THREE.Group();
  head.position.set(0, 0.08, 0);
  watch.add(head);

  // case middle (steel cylinder along z)
  head.add(mk(cyl(0.2, 0.208, 0.082, 56), steel, { rx: Math.PI / 2, z: -0.004 }));
  // polished chamfer ring around bezel edge
  head.add(mk(torus(0.212, 0.011, 10, 64), steel, { z: 0.031 }));
  // ceramic bezel body (ring)
  const bezelRing = new THREE.Shape();
  bezelRing.absarc(0, 0, 0.222, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.148, 0, TAU, true);
  bezelRing.holes.push(hole);
  const bezelGeo = new THREE.ExtrudeGeometry(bezelRing, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: 64 });
  head.add(mk(bezelGeo, greenCeramic, { z: 0.026 }));
  // caseback
  head.add(mk(cyl(0.165, 0.17, 0.012, 40), steel, { rx: Math.PI / 2, z: -0.05 }));
  // lugs
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      head.add(mk(rbox(0.046, 0.095, 0.07, 0.014, 3), steel, { x: sx * 0.088, y: sy * 0.195, z: -0.004, rz: sy * sx * 0.22 }));
    }
  }
  // crown guards + winding crown (right side)
  head.add(mk(rbox(0.05, 0.034, 0.07, 0.012, 2), steel, { x: 0.2, y: 0.052, z: 0 }));
  head.add(mk(rbox(0.05, 0.034, 0.07, 0.012, 2), steel, { x: 0.2, y: -0.052, z: 0 }));
  head.add(mk(cyl(0.03, 0.032, 0.05, 24), steel, { x: 0.228, rz: Math.PI / 2 }));
  head.add(mk(torus(0.028, 0.006, 8, 24), steel, { x: 0.248, ry: Math.PI / 2 }));
  for (let i = 0; i < 5; i++) {
    head.add(mk(torus(0.031, 0.0035, 6, 20), steel, { x: 0.212 + i * 0.008, ry: Math.PI / 2, rz: 0 }));
  }

  // --- dial + bezel markings as one crisp canvas face
  const FACE = 1024;
  const cx = FACE / 2;
  const faceTex = tex(FACE, FACE, (ctx, w, h) => {
    const R = 256; // px radius = 0.222 world
    const rad = (r) => (r * R) / 0.222;
    const px = (cos, sin) => [cx + cos * R, cx + sin * R];
    ctx.clearRect(0, 0, w, h);

    // green ceramic bezel
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b5e36');
    bg.addColorStop(0.35, '#17975a');
    bg.addColorStop(0.55, '#0f7747');
    bg.addColorStop(1, '#07442a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cx, R, 0, TAU);
    ctx.fill();
    // ceramic sheen
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sheen = ctx.createLinearGradient(cx - R, cx - R, cx + R * 0.4, cx + R * 0.6);
    sheen.addColorStop(0, 'rgba(140,255,190,0)');
    sheen.addColorStop(0.42, 'rgba(140,255,190,0.34)');
    sheen.addColorStop(0.5, 'rgba(220,255,235,0.5)');
    sheen.addColorStop(0.58, 'rgba(140,255,190,0.3)');
    sheen.addColorStop(1, 'rgba(140,255,190,0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(cx, cx, R, 0, TAU);
    ctx.fill();
    ctx.restore();
    // inner bevel groove
    ctx.strokeStyle = 'rgba(0,20,10,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cx, rad(0.148) + 3, 0, TAU);
    ctx.stroke();

    // bezel engravings (platinum): 60 minute ticks; numerals every 10; markers 1-15
    ctx.strokeStyle = '#e6f4ec';
    ctx.fillStyle = '#e6f4ec';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 2;
    const angleOf = (n) => -Math.PI / 2 + (n / 60) * TAU;
    for (let n = 0; n < 60; n++) {
      if (n % 5 === 0) continue;
      const a = angleOf(n);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(...px(Math.cos(a) * rad(0.19), Math.sin(a) * rad(0.19)));
      ctx.lineTo(...px(Math.cos(a) * rad(0.212), Math.sin(a) * rad(0.212)));
      ctx.stroke();
    }
    for (let n = 0; n < 60; n += 5) {
      const a = angleOf(n);
      // 5-min bars
      ctx.save();
      ctx.translate(cx, cx);
      ctx.rotate(a + Math.PI / 2);
      if (n % 10 === 0) {
        ctx.lineWidth = 9;
      } else {
        ctx.lineWidth = 6;
      }
      ctx.beginPath();
      ctx.moveTo(0, -rad(0.212));
      ctx.lineTo(0, -rad(0.188));
      ctx.stroke();
      ctx.restore();
      // numerals 10..50
      if (n % 10 === 0 && n !== 0) {
        const num = n === 60 ? 60 : n;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * rad(0.176), cx + Math.sin(a) * rad(0.176));
        ctx.rotate(a + Math.PI / 2);
        ctx.font = 'bold 30px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), 0, 0);
        ctx.restore();
      }
    }
    // 0 / 60 triangle at top
    {
      const a = -Math.PI / 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * rad(0.184), cx + Math.sin(a) * rad(0.184));
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(14, 12);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;

    // black dial
    const dg = ctx.createRadialGradient(cx - 40, cx - 50, 10, cx, cx, rad(0.148));
    dg.addColorStop(0, '#15191d');
    dg.addColorStop(0.55, '#090b0d');
    dg.addColorStop(1, '#030405');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(cx, cx, rad(0.148), 0, TAU);
    ctx.fill();
    // subtle sunburst rays
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU;
      ctx.strokeStyle = `rgba(180,255,215,${i % 2 ? 0.028 : 0.012})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(...px(Math.cos(a) * rad(0.05), Math.sin(a) * rad(0.05)));
      ctx.lineTo(...px(Math.cos(a) * rad(0.142), Math.sin(a) * rad(0.142)));
      ctx.stroke();
    }
    ctx.restore();

    // minute track
    ctx.strokeStyle = 'rgba(215,235,225,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cx, rad(0.134), 0, TAU);
    ctx.stroke();
    for (let n = 0; n < 60; n++) {
      const a = angleOf(n);
      const r1 = rad(0.134);
      const r2 = rad(n % 5 === 0 ? 0.125 : 0.129);
      ctx.lineWidth = n % 5 === 0 ? 3.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(...px(Math.cos(a) * r1, Math.sin(a) * r1));
      ctx.lineTo(...px(Math.cos(a) * r2, Math.sin(a) * r2));
      ctx.stroke();
    }

    // hour markers: platinum surrounds with pale lume
    const marker = (n, kind) => {
      const a = angleOf(n);
      ctx.save();
      ctx.translate(cx + Math.cos(a) * rad(0.098), cx + Math.sin(a) * rad(0.098));
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#cfd8d4';
      ctx.strokeStyle = '#eef5f1';
      if (kind === 'rect') {
        ctx.beginPath();
        ctx.roundRect(-11, -17, 22, 34, 5);
        ctx.fill();
        ctx.fillStyle = '#e9fff4';
        ctx.beginPath();
        ctx.roundRect(-6, -12, 12, 24, 3);
        ctx.fill();
      } else if (kind === 'tri') {
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(15, 14);
        ctx.lineTo(-15, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e9fff4';
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 8);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#e9fff4';
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    };
    for (let hr = 0; hr < 12; hr++) {
      if (hr === 3) continue; // date window
      const kind = hr === 0 ? 'tri' : hr === 6 || hr === 9 ? 'rect' : 'dot';
      marker(hr, kind);
    }
    // date window at 3 o'clock (right side)
    ctx.save();
    ctx.translate(cx + rad(0.098), cx);
    ctx.fillStyle = '#e9ece8';
    ctx.strokeStyle = '#cfd8d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -15, 32, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0d0f';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24', 0, 1);
    ctx.restore();

    // crown logo & dial text
    ctx.fillStyle = '#dfe9e4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // simple crown
    ctx.save();
    ctx.translate(cx, cx - rad(0.058));
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(-16, -7);
    ctx.lineTo(-7, -1);
    ctx.lineTo(0, -11);
    ctx.lineTo(7, -1);
    ctx.lineTo(16, -7);
    ctx.lineTo(13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16, -10, 2.6, 0, TAU);
    ctx.arc(0, -14, 2.6, 0, TAU);
    ctx.arc(16, -10, 2.6, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 20px Georgia, "Times New Roman", serif';
    ctx.fillText('ROLEX', cx, cx - rad(0.03));
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText('SUBMARINER', cx, cx + rad(0.002));
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = '#bfe9d2';
    ctx.fillText('1000 ft = 300 m', cx, cx + rad(0.026));
    ctx.fillText('SUPERLATIVE CHRONOMETER', cx, cx + rad(0.044));
    ctx.fillText('SWISS MADE', cx, cx + rad(0.126));
  });
  const face = mk(new THREE.CircleGeometry(0.222, 64), std({ map: faceTex, metalness: 0.35, roughness: 0.28, envMapIntensity: 0.9 }), { z: 0.038, cast: false });
  head.add(face);

  // --- hands (pivoting groups at dial center)
  const handSteel = std({ color: 0xeef2f4, metalness: 1, roughness: 0.14, envMapIntensity: 1.5 });
  const lume = std({ color: 0xe6fff2, metalness: 0.1, roughness: 0.5, emissive: new THREE.Color(0x9fffd0), emissiveIntensity: 0.28 });
  const handPivot = (z, build) => {
    const p = new THREE.Group();
    p.position.set(0, 0, z);
    build(p);
    head.add(p);
    return p;
  };
  const hourP = handPivot(0.045, (p) => {
    p.add(mk(rbox(0.022, 0.085, 0.006, 0.005, 1), handSteel, { y: 0.045 }));
    p.add(mk(rbox(0.012, 0.05, 0.008, 0.003, 1), lume, { y: 0.052, cast: false }));
    p.add(mk(torus(0.026, 0.008, 6, 20), handSteel, { y: 0.098 }));
    p.add(mk(cyl(0.02, 0.02, 0.012, 16), handSteel, { rx: Math.PI / 2 }));
  });
  const minP = handPivot(0.052, (p) => {
    p.add(mk(rbox(0.017, 0.135, 0.006, 0.004, 1), handSteel, { y: 0.066 }));
    p.add(mk(rbox(0.009, 0.085, 0.008, 0.003, 1), lume, { y: 0.078, cast: false }));
    p.add(mk(cyl(0.018, 0.018, 0.014, 16), handSteel, { rx: Math.PI / 2 }));
  });
  const secP = handPivot(0.058, (p) => {
    const secMat = std({ color: 0xd9ffe9, metalness: 0.6, roughness: 0.25, emissive: new THREE.Color(0x62ff9f), emissiveIntensity: 0.5 });
    p.add(mk(rbox(0.006, 0.17, 0.004, 0.002, 1), secMat, { y: 0.072 }));
    p.add(mk(rbox(0.006, 0.045, 0.004, 0.002, 1), secMat, { y: -0.018 }));
    p.add(mk(cyl(0.014, 0.014, 0.006, 16), secMat, { y: 0.118, rx: Math.PI / 2, z: 0.001 }));
    p.add(mk(cyl(0.02, 0.02, 0.01, 18), handSteel, { rx: Math.PI / 2 }));
  });

  // --- domed sapphire crystal + cyclops
  const crystal = mk(sph(0.222, 48, 14, TAU, 0.3), phys({ color: 0xeaf6ff, metalness: 0, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.14, envMapIntensity: 2.6, depthWrite: false }), {
    z: 0.058,
    sz: 0.3,
  });
  head.add(crystal);
  head.add(mk(torus(0.221, 0.006, 8, 64), phys({ color: 0xffffff, metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.2, depthWrite: false }), { z: 0.059, cast: false }));
  // cyclops magnifier over the date
  head.add(mk(sph(0.034, 18, 10), phys({ color: 0xdff2ff, metalness: 0, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.1, envMapIntensity: 1.3, depthWrite: false }), { x: 0.118, y: 0, z: 0.062, sz: 0.55 }));

  const lumeGlow = glowSprite('#8fffc8', 0.85, 0.1);
  lumeGlow.position.set(0, 0.08, 0.16);
  watch.add(lumeGlow);

  group.add(halo('#ffd76a', 1.3, 0.24));
  group.rotation.y = -0.32;
  group.rotation.x = 0.03;
  group.position.y = 0.02;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    // real-time hands
    const d = new Date();
    const ms = d.getMilliseconds() / 1000;
    const sec = d.getSeconds() + ms;
    const min = d.getMinutes() + sec / 60;
    const hr = (d.getHours() % 12) + min / 60;
    hourP.rotation.z = -(hr / 12) * TAU;
    minP.rotation.z = -(min / 60) * TAU;
    secP.rotation.z = -(sec / 60) * TAU;
    lumeGlow.material.opacity = 0.08 + 0.05 * Math.sin(t * 2.4);

    // rising golden particles
    if (env && env.sparkles) {
      emitAcc += dt;
      const step = 0.075;
      while (emitAcc > step) {
        emitAcc -= step;
        const a = Math.random() * TAU;
        const rr = 0.24 + Math.random() * 0.2;
        emitLocal(env, group, Math.cos(a) * rr, -0.35 + Math.random() * 0.55, Math.sin(a) * rr * 0.6 + 0.05, {
          count: 1,
          colors: ['#ffd76a', '#fff0b8', '#ffc24d', '#ffffff'],
          speed: 0.2,
          up: 0.5,
          spread: 0.08,
          life: 1.25,
          size: 0.13,
          gravity: -0.28,
          drag: 0.35,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- 特斯拉 Cybertruck */

export function buildCybertruck() {
  const group = new THREE.Group();

  const stainlessTex = brushedTex(0.78, 5);
  stainlessTex.repeat.set(3, 1);
  stainlessTex.rotation = Math.PI / 2;
  const stainless = std({ color: 0xdfe3e6, metalness: 0.88, roughness: 0.3, roughnessMap: stainlessTex, envMapIntensity: 2.3 });
  const darkGlass = phys({ color: 0x1a2632, metalness: 0.35, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.4 });
  const blackTrim = std({ color: 0x1a1c20, metalness: 0.2, roughness: 0.72, envMapIntensity: 0.8 });
  const tire = std({ color: 0x1e2126, metalness: 0.05, roughness: 0.86, envMapIntensity: 0.6 });
  const rimMat = std({ color: 0x7d848d, metalness: 0.8, roughness: 0.3, envMapIntensity: 1.3 });

  const W = 0.36; // total width
  const body = new THREE.Group();
  group.add(body);

  // --- stainless prism body (side profile in XY, extruded along Z)
  const pts = [
    [-0.46, -0.155],
    [0.44, -0.155],
    [0.468, -0.095],
    [0.468, 0.012],
    [-0.06, 0.208],
    [-0.46, 0.1],
    [-0.46, -0.1],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const depth = W - 0.03;
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 1,
  });
  bodyGeo.translate(0, 0, -depth / 2);
  bodyGeo.computeVertexNormals();
  body.add(mk(bodyGeo, stainless, {}));

  // --- glass canopy on the front slope
  {
    const ax = -0.06;
    const ay = 0.208;
    const bx = 0.468;
    const by = 0.012;
    const len = Math.hypot(bx - ax, by - ay);
    const ang = Math.atan2(by - ay, bx - ax);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    // windshield (front slope)
    const ws = mk(rbox(0.46, 0.008, 0.29, 0.004, 2), darkGlass, {
      x: (ax + bx) / 2 - 0.03 + nx * 0.004,
      y: (ay + by) / 2 + 0.02 + ny * 0.004,
      z: 0,
      rz: ang,
      cast: false,
    });
    body.add(ws);
    // roof glass sliver at apex
    const rl = Math.hypot(ax - -0.46, ay - 0.1);
    const rang = Math.atan2(0.1 - ay, -0.46 - ax);
    const roof = mk(rbox(0.24, 0.008, 0.29, 0.004, 2), darkGlass, {
      x: -0.3,
      y: 0.163,
      z: 0,
      rz: rang - Math.PI,
      cast: false,
    });
    // place roof glass slightly proud along its normal
    roof.position.y += Math.cos(rang) * 0.003;
    body.add(roof);
    // (unused var guard)
    void rl;
  }

  // --- side glass panels (proud of the flanks)
  const glassShape = new THREE.Shape();
  const gp = [
    [0.31, 0.055],
    [-0.055, 0.2],
    [-0.37, 0.115],
    [-0.355, 0.085],
    [0.29, 0.036],
  ];
  glassShape.moveTo(gp[0][0], gp[0][1]);
  for (let i = 1; i < gp.length; i++) glassShape.lineTo(gp[i][0], gp[i][1]);
  glassShape.closePath();
  for (const sz of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(glassShape, { depth: 0.016, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, sz > 0 ? W / 2 - 0.008 : -W / 2 - 0.008);
    body.add(mk(g, darkGlass, { cast: false }));
    // pillar divider (B-pillar)
    body.add(mk(rbox(0.018, 0.1, 0.012, 0.003, 1), stainless, { x: -0.09, y: 0.115, z: sz * (W / 2 + 0.009), rz: -0.62, cast: false }));
  }

  // --- black lower cladding & wheel arches (proud slabs)
  body.add(mk(rbox(0.94, 0.045, W + 0.006, 0.012, 2), blackTrim, { y: -0.158, z: 0 }));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // arch cladding: trapezoid plate around the wheel
      body.add(mk(rbox(0.27, 0.05, 0.014, 0.012, 2), blackTrim, { x: sx * 0.29, y: -0.115, z: sz * (W / 2 + 0.002) }));
      body.add(mk(rbox(0.04, 0.1, 0.014, 0.008, 2), blackTrim, { x: sx * 0.29 - 0.1, y: -0.14, z: sz * (W / 2 + 0.002), rz: -sx * 0.35 }));
      body.add(mk(rbox(0.04, 0.1, 0.014, 0.008, 2), blackTrim, { x: sx * 0.29 + 0.1, y: -0.14, z: sz * (W / 2 + 0.002), rz: sx * 0.35 }));
    }
  }
  // front & rear bumper strips
  body.add(mk(rbox(0.03, 0.06, W + 0.01, 0.012, 2), blackTrim, { x: 0.462, y: -0.13 }));
  body.add(mk(rbox(0.03, 0.05, W + 0.01, 0.012, 2), blackTrim, { x: -0.462, y: -0.135 }));

  // --- wheels
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wx = sx * 0.295;
      const wy = -0.155 + 0.104;
      const wz = sz * (W / 2 - 0.008);
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.add(mk(cyl(0.104, 0.104, 0.068, 32), tire, { rx: Math.PI / 2 }));
      wg.add(mk(cyl(0.106, 0.106, 0.05, 32), blackTrim, { rx: Math.PI / 2, z: -sz * 0.004, cast: false }));
      // aero wheel cover facing outward
      wg.add(mk(cyl(0.068, 0.072, 0.076, 28), rimMat, { rx: Math.PI / 2, z: sz * 0.002 }));
      wg.add(mk(cyl(0.05, 0.05, 0.08, 6), std({ color: 0x1c1e22, metalness: 0.6, roughness: 0.4 }), { rx: Math.PI / 2, z: sz * 0.004 }));
      wg.add(mk(cyl(0.018, 0.018, 0.084, 16), rimMat, { rx: Math.PI / 2 }));
      body.add(wg);
    }
  }

  // --- side mirrors
  for (const sz of [-1, 1]) {
    body.add(mk(rbox(0.05, 0.03, 0.05, 0.01, 2), blackTrim, { x: 0.25, y: 0.07, z: sz * (W / 2 + 0.03), ry: sz * 0.2 }));
  }

  // --- full-width LED light bars
  const frontBarMat = basic({ color: 0xf2fbff, toneMapped: false });
  const rearBarMat = basic({ color: 0xff2a2a, toneMapped: false });
  const fg = new THREE.Group();
  fg.position.set(0.471, 0.008, 0);
  fg.add(mk(rbox(0.008, 0.012, 0.3, 0.004, 1), frontBarMat, { cast: false }));
  body.add(fg);
  const rg = new THREE.Group();
  rg.position.set(-0.463, 0.088, 0);
  rg.add(mk(rbox(0.008, 0.014, 0.3, 0.004, 1), rearBarMat, { cast: false }));
  body.add(rg);

  const frontGlows = [];
  for (const z of [-0.1, 0, 0.1]) {
    const g = glowSprite('#cfeaff', 0.17, 0.3);
    g.position.set(0.5, 0.008, z);
    body.add(g);
    frontGlows.push(g);
  }
  const rearGlows = [];
  for (const z of [-0.1, 0, 0.1]) {
    const g = glowSprite('#ff3030', 0.17, 0.26);
    g.position.set(-0.49, 0.088, z);
    body.add(g);
    rearGlows.push(g);
  }

  group.add(halo('#bcd6ff', 1.35, 0.2));
  group.rotation.y = -0.62;
  group.position.y = 0.025;

  group.userData.tick = (dt, t) => {
    const k = 0.88 + 0.12 * Math.sin(t * 2.6);
    frontBarMat.color.setRGB(0.9 * k + 0.1, 0.96 * k + 0.04, k);
    for (let i = 0; i < frontGlows.length; i++) frontGlows[i].material.opacity = 0.24 + 0.08 * Math.sin(t * 3.1 + i * 0.8);
    for (let i = 0; i < rearGlows.length; i++) rearGlows[i].material.opacity = 0.2 + 0.06 * Math.sin(t * 2.3 + i);
  };
  return group;
}

/* -------------------------------------------------- 1 公斤 999.9 足金金条 */

export function buildGoldBar() {
  const group = new THREE.Group();
  const bar = new THREE.Group();
  group.add(bar);

  const mirrorGold = std({
    color: 0xffd24a,
    metalness: 0.92,
    roughness: 0.1,
    envMapIntensity: 2.6,
    emissive: new THREE.Color(0x8a4a00),
    emissiveIntensity: 0.55,
  });
  const goldTrim = std({ color: 0xffe07a, metalness: 1, roughness: 0.2, envMapIntensity: 2.2, emissive: new THREE.Color(0x6a3c00), emissiveIntensity: 0.4 });

  // tapered rounded brick
  const geo = rbox(0.64, 0.32, 0.32, 0.032, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, (y + 0.16) / 0.32));
    const fx = 1 - 0.22 * t;
    const fz = 1 - 0.36 * t;
    pos.setX(i, pos.getX(i) * fx);
    pos.setZ(i, pos.getZ(i) * fz);
  }
  geo.computeVertexNormals();
  bar.add(mk(geo, mirrorGold, {}));

  // top face engraved plate
  const engTex = tex(640, 300, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stamp = (txt, x, y, font, col, blur = 0) => {
      ctx.font = font;
      ctx.fillStyle = 'rgba(255,235,170,0.35)';
      ctx.fillText(txt, x + 2, y + 3);
      ctx.fillStyle = col;
      ctx.fillText(txt, x, y);
    };
    // outer stamped frame
    ctx.strokeStyle = 'rgba(110,66,4,0.7)';
    ctx.lineWidth = 7;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(255,235,170,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    stamp('999.9', w / 2, 108, '900 64px "Arial Black", Arial, sans-serif', 'rgba(104,62,4,0.88)');
    stamp('FINE GOLD · 足金', w / 2, 178, 'bold 31px "PingFang SC", "Microsoft YaHei", Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('1000 g', 150, 240, 'bold 36px Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('Au 999.9', w - 160, 240, 'bold 32px Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('No. 000026', w / 2, 244, 'bold 22px "Courier New", monospace', 'rgba(104,62,4,0.72)');
  });
  const plate = mk(
    new THREE.PlaneGeometry(0.44, 0.205),
    std({ map: engTex, transparent: true, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.9, depthWrite: false }),
    { y: 0.1608, rx: -Math.PI / 2, cast: false },
  );
  bar.add(plate);

  // front face engraving "999.9 1000g"
  const frontTex = tex(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '900 76px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,235,170,0.3)';
    ctx.fillText('999.9', 34, h / 2 + 6);
    ctx.fillStyle = 'rgba(104,62,4,0.8)';
    ctx.fillText('999.9', 30, h / 2 + 2);
    ctx.textAlign = 'right';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,235,170,0.3)';
    ctx.fillText('FINE GOLD 1000g', w - 28, h / 2 + 6);
    ctx.fillStyle = 'rgba(104,62,4,0.78)';
    ctx.fillText('FINE GOLD 1000g', w - 32, h / 2 + 2);
  });
  bar.add(
    mk(new THREE.PlaneGeometry(0.4, 0.125), std({ map: frontTex, transparent: true, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.9, depthWrite: false }), {
      y: -0.012,
      z: 0.1608,
      cast: false,
    }),
  );

  // four static twinkle stars circling (sprites)
  const twinkles = [];
  for (let i = 0; i < 4; i++) {
    const s = glowSprite('#fff0b8', 0.16, 0.6);
    twinkles.push(s);
    group.add(s);
  }

  const haloGlow = halo('#ffd24a', 1.3, 0.28);
  group.add(haloGlow);

  bar.rotation.set(0.42, -0.38, -0.1);

  group.position.y = 0.02;
  group.rotation.y = 0.0;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    // twinkles orbit and shimmer
    for (let i = 0; i < twinkles.length; i++) {
      const a = t * 0.9 + (i / twinkles.length) * TAU;
      twinkles[i].position.set(Math.cos(a) * 0.4, 0.1 + Math.sin(a * 1.4 + i) * 0.22, Math.sin(a) * 0.22 + 0.1);
      const k = 0.5 + 0.5 * Math.sin(t * 4.2 + i * 1.7);
      twinkles[i].material.opacity = 0.25 + 0.6 * k;
      twinkles[i].scale.setScalar(0.1 + 0.12 * k);
    }
    if (env && env.sparkles) {
      emitAcc += dt;
      const step = 0.05;
      while (emitAcc > step) {
        emitAcc -= step;
        const a = Math.random() * TAU;
        const rr = 0.16 + Math.random() * 0.24;
        emitLocal(env, group, Math.cos(a) * rr, -0.08 + Math.random() * 0.16, Math.sin(a) * rr, {
          count: 1,
          colors: ['#ffd76a', '#fff3c4', '#ffb838', '#ffffff'],
          speed: 0.16,
          up: 0.75,
          spread: 0.05,
          life: 1.35,
          size: 0.11,
          gravity: -0.55,
          drag: 0.35,
        });
      }
    }
  };
  return group;
}
