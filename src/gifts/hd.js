// HD scanned gifts (Poly Haven CC0 models) finished with hand-built extras.
import * as THREE from 'three';
import {
  TAU,
  add,
  createSteam,
  cyl,
  emitLocal,
  glowSprite,
  mk,
  rbox,
  setShadows,
  sph,
  std,
  tex,
  torus,
  tube,
} from './materials.js';

const _box = new THREE.Box3();
const _tmpBox = new THREE.Box3();

function boxOf(root, skip) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (skip && skip(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    box.union(_tmpBox);
  });
  return box;
}

/** Center + scale a loaded model so its largest dimension equals targetMax. */
function fitModel(src, targetMax, { skip = null, cast = true, receive = false } = {}) {
  const box = boxOf(src, skip);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const s = targetMax / Math.max(size.x, size.y, size.z, 1e-5);
  const inner = new THREE.Group();
  src.position.sub(center);
  inner.add(src);
  inner.scale.setScalar(s);
  inner.updateMatrixWorld(true);
  setShadows(inner, cast, receive);
  return { inner, size: size.multiplyScalar(s), scale: s };
}

/* ------------------------------------------------------------------ apple */

export function buildApple(assets) {
  const group = new THREE.Group();
  const { inner } = fitModel(assets.gifts.apple.clone(true), 0.45);
  inner.position.set(0, -0.045, 0);
  group.add(inner);

  // 白色网格泡沫套：交叉螺旋的细管
  const netMat = std({ color: 0xf7f5ef, roughness: 0.97, metalness: 0, envMapIntensity: 0.3 });
  const strands = 7;
  for (let k = 0; k < strands * 2; k++) {
    const dir = k % 2 === 0 ? 1 : -1;
    const phase = (Math.floor(k / 2) / strands) * TAU;
    const pts = [];
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const v = -1 + (2 * i) / N;
      const r = 0.252 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2.1)), 0.52) + 0.004;
      const a = phase + dir * v * 2.45;
      pts.push([Math.cos(a) * r, v * 0.24 - 0.045, Math.sin(a) * r]);
    }
    group.add(mk(tube(pts, 0.008, { tubular: 30, radial: 5 }), netMat, { cast: false }));
  }
  group.add(mk(sph(0.052, 16, 10), netMat, { y: 0.196, sy: 0.5, cast: false }));
  group.add(mk(sph(0.046, 16, 10), netMat, { y: -0.288, sy: 0.5, cast: false }));

  // 小绿叶 + 果柄
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.07, 0.06, 0.17, 0.0);
  leafShape.quadraticCurveTo(0.07, -0.06, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.006, bevelEnabled: false, curveSegments: 10 });
  const leafMat = std({ color: 0x3f9c3c, roughness: 0.55, metalness: 0.02, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  const leaf = mk(leafGeo, leafMat, { x: 0.02, y: 0.185, z: 0.025, rx: -1.05, ry: -0.35, rz: 0.65 });
  group.add(leaf);
  const stemMat = std({ color: 0x5a3a1e, roughness: 0.85 });
  group.add(mk(cyl(0.012, 0.016, 0.09, 8), stemMat, { x: -0.004, y: 0.16, z: 0.01, rz: 0.22 }));

  return group;
}

/* ------------------------------------------------------------ sweet potato */

export function buildSweetPotato(assets) {
  const group = new THREE.Group();
  const { inner } = fitModel(assets.gifts.sweetpotato.clone(true), 0.7);
  const diag = new THREE.Group();
  diag.rotation.z = 0.3;
  group.add(diag);
  inner.rotation.z = -Math.PI / 2; // 长轴放平
  diag.add(inner);

  // 裂开的紫红皮
  const skinMat = std({ color: 0x5d1b34, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.5 });
  diag.add(mk(sph(1, 36, 20), skinMat, { y: 0.135, z: 0.012, sx: 0.305, sy: 0.075, sz: 0.135 }));

  // 金黄薯肉
  const fleshTex = tex(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd257');
    g.addColorStop(0.55, '#ffb233');
    g.addColorStop(1, '#e8861a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * w;
      ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? '255,240,180' : '190,90,10'},${0.12 + Math.random() * 0.2})`;
      ctx.lineWidth = 1 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, Math.random() * h);
      ctx.bezierCurveTo(x + 12, h * 0.3 + Math.random() * 20, x - 12, h * 0.6, x + (Math.random() - 0.5) * 30, h);
      ctx.stroke();
    }
  });
  const fleshMat = std({
    map: fleshTex,
    roughness: 0.58,
    metalness: 0.02,
    emissive: new THREE.Color(0xff7a1a),
    emissiveIntensity: 0.22,
    envMapIntensity: 0.55,
  });
  diag.add(mk(sph(1, 36, 20), fleshMat, { y: 0.168, z: 0.02, sx: 0.275, sy: 0.062, sz: 0.108 }));
  // 一小块凸起的薯肉
  diag.add(mk(sph(1, 20, 14), fleshMat, { x: 0.06, y: 0.2, z: 0.035, sx: 0.085, sy: 0.045, sz: 0.06, rz: 0.2 }));

  // 牛皮纸袋
  const kraftTex = tex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98a58';
    ctx.fillRect(0, 0, w, h);
    const rnd = (() => {
      let s = 7;
      return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    })();
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${rnd() > 0.5 ? '255,230,190' : '90,60,30'},${rnd() * 0.12})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2);
    }
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = `rgba(70,45,20,${0.1 + rnd() * 0.12})`;
      ctx.lineWidth = 2 + rnd() * 3;
      ctx.beginPath();
      ctx.moveTo(rnd() * w, 0);
      ctx.lineTo(rnd() * w, h);
      ctx.stroke();
    }
  });
  kraftTex.wrapS = THREE.RepeatWrapping;
  kraftTex.repeat.set(3, 1);
  const kraftMat = std({ map: kraftTex, roughness: 0.94, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.35 });
  const paper = mk(
    new THREE.LatheGeometry(
      [
        [0.0, -0.44],
        [0.21, -0.44],
        [0.245, -0.3],
        [0.275, -0.1],
        [0.3, 0.08],
        [0.305, 0.14],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      40,
    ),
    kraftMat,
    { y: -0.03, z: 0.01 },
  );
  group.add(paper);
  group.add(mk(torus(0.303, 0.013, 8, 40), kraftMat, { y: 0.105, z: 0.01, rx: Math.PI / 2 }));

  // 热气
  const steam = createSteam({
    count: 8,
    color: '#fff8ee',
    x: 0.0,
    y: 0.24,
    z: 0.03,
    spread: 0.18,
    rise: 0.56,
    size: 0.24,
    grow: 1.7,
    opacity: 0.34,
    duration: 2.6,
    sway: 0.06,
  });
  group.add(steam.group);

  group.userData.tick = (dt, t) => {
    steam.update(dt, t);
    fleshMat.emissiveIntensity = 0.22 + 0.08 * Math.sin(t * 2.3);
  };
  return group;
}

/* -------------------------------------------------------------------- coal */

export function buildCoal(assets) {
  const group = new THREE.Group();
  const { inner } = fitModel(assets.gifts.coal.clone(true), 0.68);
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    const m = o.material;
    m.color.set(0x1a1b1e);
    m.roughness = 0.8;
    m.metalness = 0.18;
    m.roughnessMap = null;
    m.metalnessMap = null;
    m.envMapIntensity = 0.8;
    if (m.normalScale) m.normalScale.set(1.25, 1.25);
  });
  group.add(inner);
  group.updateMatrixWorld(true);

  // 藏在裂隙里的暗红余烬
  const rc = new THREE.Raycaster();
  const dirs = [
    [0.35, 0.55, 0.55],
    [-0.7, 0.3, 0.35],
    [0.3, 0.2, 0.95],
    [-0.45, -0.3, 0.8],
    [0.15, 0.9, -0.25],
    [0.8, -0.15, -0.45],
  ];
  const embers = [];
  const coreGeo = sph(0.022, 12, 10);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a, toneMapped: false });
  for (const d of dirs) {
    const dir = new THREE.Vector3(...d).normalize();
    rc.set(dir.clone().multiplyScalar(3), dir.clone().negate());
    const hits = rc.intersectObject(inner, true);
    if (!hits.length) continue;
    const p = hits[0].point.clone();
    const sprite = glowSprite('#ff4a14', 0.17, 0.8);
    sprite.position.copy(p);
    group.add(sprite);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(p);
    core.castShadow = false;
    group.add(core);
    embers.push({ p, sprite, phase: Math.random() * TAU });
  }

  // 差评小纸条
  const noteTex = tex(160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f3ead6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.16);
    ctx.strokeStyle = '#c41e2f';
    ctx.lineWidth = 5;
    ctx.strokeRect(-58, -26, 116, 52);
    ctx.fillStyle = '#c41e2f';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NAUGHTY', 0, 2);
    ctx.restore();
  });
  const note = new THREE.Group();
  const paperMat = std({ map: noteTex, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  note.add(mk(new THREE.PlaneGeometry(0.26, 0.26), paperMat, { cast: false }));
  note.position.set(0.24, 0.24, 0.16);
  note.rotation.set(0.15, 0.55, -0.28);
  group.add(note);
  group.add(mk(cyl(0.008, 0.008, 0.09, 6), std({ color: 0xd9c9a8, roughness: 0.9 }), { x: 0.245, y: 0.09, z: 0.2, rz: 0.12 }));

  let sparkAcc = 0;
  let nextSpark = 0.45;
  group.userData.tick = (dt, t, env) => {
    for (const e of embers) {
      const k = 0.55 + 0.45 * Math.sin(t * 3.1 + e.phase);
      e.sprite.material.opacity = 0.35 + 0.6 * k;
      e.sprite.scale.setScalar(0.15 + 0.07 * k);
    }
    sparkAcc += dt;
    if (sparkAcc > nextSpark && embers.length) {
      sparkAcc = 0;
      nextSpark = 0.28 + Math.random() * 0.4;
      const e = embers[Math.floor(Math.random() * embers.length)];
      emitLocal(env, group, e.p.x, e.p.y, e.p.z, {
        count: 2,
        colors: ['#ff3d12', '#ff6a1f', '#ffb347'],
        speed: 0.55,
        up: 0.75,
        spread: 0.03,
        life: 0.75,
        size: 0.12,
        gravity: -0.25,
        drag: 0.6,
      });
    }
  };
  return group;
}

/* ------------------------------------------------------------------ camera */

export function buildLeica(assets) {
  const group = new THREE.Group();
  const src = assets.gifts.camera.clone(true);
  const isStrap = (o) => /strap/i.test(o.name) || /strap/i.test(o.material?.name || '');
  const { inner } = fitModel(src, 0.64, {
    skip: (o) => /strap/i.test(o.name) || /strap/i.test(o.material?.name || ''),
  });
  inner.rotation.y = 0.42;
  inner.rotation.x = 0.06;
  group.add(inner);
  group.updateMatrixWorld(true);

  // Materials finishing
  let lensMesh = null;
  let bodyMesh = null;
  inner.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material?.name || '';
    if (/lens_body/i.test(n)) lensMesh = o;
    else if (/body/i.test(n) && !/lens/i.test(n)) bodyMesh = bodyMesh || o;
    if (o.material) {
      o.material = o.material.clone();
      const m = o.material;
      m.envMapIntensity = /lens/i.test(n) ? 2.0 : 1.25;
      if (/lens$/i.test(n)) {
        m.transparent = true;
        m.opacity = 0.42;
        m.roughness = 0.03;
        m.depthWrite = false;
        m.envMapIntensity = 2.4;
      }
      if (/strap/i.test(n)) {
        m.roughness = 0.86;
        m.envMapIntensity = 0.5;
      }
    }
  });

  // red dot + lens glow, positioned by raycasting the front of the model
  const rc = new THREE.Raycaster();
  const targets = [lensMesh, bodyMesh].filter(Boolean);
  const probe = (dir, from) => {
    rc.set(dir.clone().multiplyScalar(3).add(from), dir.clone().negate());
    const hits = rc.intersectObjects(targets, false);
    return hits.length ? hits[0] : null;
  };
  const front = new THREE.Vector3(0, 0, 1).transformDirection(inner.matrixWorld).normalize();

  // lens centre in world/local group space
  let lensPrev = null;
  if (lensMesh) {
    const lb = boxOf(lensMesh, null);
    lensPrev = lb.getCenter(new THREE.Vector3());
  }
  if (lensPrev) {
    const hit = probe(front, lensPrev.clone());
    const lp = hit ? hit.point.clone() : lensPrev;
    const glassGlow = glowSprite('#cfe8ff', 0.2, 0.55);
    glassGlow.position.copy(lp).addScaledVector(front, 0.035);
    group.add(glassGlow);
    const flash = glowSprite('#ffffff', 1.3, 0);
    flash.position.copy(lp).addScaledVector(front, 0.12);
    group.add(flash);
    group.userData.flashSprite = flash;
    group.userData.lensPos = lp.clone();
  }

  if (bodyMesh) {
    const bb = boxOf(bodyMesh, null);
    const size = bb.getSize(new THREE.Vector3());
    const right = new THREE.Vector3(1, 0, 0).transformDirection(inner.matrixWorld).normalize();
    const up = new THREE.Vector3(0, 1, 0).transformDirection(inner.matrixWorld).normalize();
    const center = bb.getCenter(new THREE.Vector3());
    // red dot sits on the upper-front face, to the viewer's left of the lens
    const base = center
      .clone()
      .addScaledVector(up, size.y * 0.22)
      .addScaledVector(right, -size.x * 0.3);
    const hit = probe(front, base.clone());
    if (hit) {
      const dotG = new THREE.Group();
      const n = hit.face ? hit.face.normal.clone().transformDirection(bodyMesh.matrixWorld).normalize() : front;
      dotG.position.copy(hit.point).addScaledVector(n, 0.004);
      dotG.lookAt(dotG.position.clone().add(n));
      const ringMat = std({ color: 0xf2f2f2, roughness: 0.3, metalness: 0.6 });
      const redMat = new THREE.MeshStandardMaterial({
        color: 0xe2001a,
        roughness: 0.28,
        metalness: 0.15,
        emissive: new THREE.Color(0xc0000f),
        emissiveIntensity: 0.45,
      });
      dotG.add(mk(cyl(0.03, 0.03, 0.008, 24), ringMat, { rx: Math.PI / 2 }));
      dotG.add(mk(cyl(0.024, 0.024, 0.012, 24), redMat, { rx: Math.PI / 2, z: 0.002 }));
      group.add(dotG);
    }
  }

  return group;
}
