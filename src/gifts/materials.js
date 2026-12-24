// Shared helpers for procedural surprise gifts: canvas textures, geometry shortcuts,
// cached PBR materials and small animated FX helpers (steam, bubbles, screens).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeRadialTexture } from '../effects.js';

export const TAU = Math.PI * 2;

let _softTex = null;
export function softTex() {
  if (!_softTex) _softTex = makeRadialTexture(128);
  return _softTex;
}

/** CanvasTexture helper. `draw(ctx, w, h)` paints the texture. */
export function tex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Deterministic pseudo-random generator for repeatable decorative noise. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Subtle value-noise roughness map so procedural metals/plastics don't look CG-flat. */
export function noiseTex(size, base, amp, seed = 7, { srgb = false, repeat = [1, 1] } = {}) {
  return tex(
    size,
    size,
    (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const rnd = seeded(seed);
      const d = img.data;
      for (let i = 0; i < w * h; i++) {
        const v = Math.max(0, Math.min(255, Math.round((base + (rnd() - 0.5) * amp) * 255)));
        d[i * 4] = v;
        d[i * 4 + 1] = v;
        d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    { srgb, repeat, aniso: 4 },
  );
}

/** Brushed-metal look: horizontal streak noise (use as roughnessMap + bumpMap). */
export function brushedTex(brightness = 0.7, seed = 3) {
  return tex(
    256,
    256,
    (ctx, w, h) => {
      const rnd = seeded(seed);
      ctx.fillStyle = '#888';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const y = rnd() * h;
        const x = rnd() * w;
        const len = 30 + rnd() * 160;
        const a = 0.05 + rnd() * 0.13;
        const v = rnd() > 0.5 ? 255 : 0;
        ctx.strokeStyle = `rgba(${v},${v},${v},${a})`;
        ctx.lineWidth = 0.6 + rnd() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
      // fold brightness into output roughly around `brightness`
      ctx.fillStyle = `rgba(18,18,18,${0.55})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(255,255,255,${(brightness - 0.3) * 0.6})`;
      ctx.fillRect(0, 0, w, h);
    },
    { srgb: false, repeat: [2, 2], aniso: 4 },
  );
}

/* ------------------------------------------------------------------ geometry */

export const rbox = (w, h, d, r = 0.03, seg = 4) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.max(0.001, Math.min(r, Math.min(w, h, d) * 0.49)));

export const cyl = (rTop, rBot, h, seg = 32, open = false) =>
  new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);

export const sph = (r, ws = 32, hs = 20, phiLen = TAU, thetaLen = Math.PI) =>
  new THREE.SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen);

export const torus = (R, tube, rs = 10, ts = 40, arc = TAU) =>
  new THREE.TorusGeometry(R, tube, rs, ts, arc);

/** Lathe from [[radius, y], ...] pairs. */
export function lathe(points, seg = 48, phiStart = 0, phiLength = TAU) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
    phiStart,
    phiLength,
  );
}

/** Smooth tube through a list of [x,y,z] points. */
export function tube(points, radius, { tubular = 64, radial = 8, closed = false, tension = 0.5, arc = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]))),
    closed,
    'catmullrom',
    tension,
  );
  return new THREE.TubeGeometry(curve, tubular, radius, radial, closed);
}

/** Tube with a varying radius along a Catmull-Rom curve. radiusFn(t) → radius (0..1 along). */
export function sweep(points, radiusFn, { tubular = 96, radial = 12, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]))),
    false,
    'catmullrom',
    tension,
  );
  const frames = curve.computeFrenetFrames(tubular, false);
  const pos = [];
  const uv = [];
  const idx = [];
  const P = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    curve.getPointAt(t, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.0004, radiusFn(t));
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU;
      const cx = Math.cos(a);
      const sy = Math.sin(a);
      pos.push(P.x + r * (cx * N.x + sy * B.x), P.y + r * (cx * N.y + sy * B.y), P.z + r * (cx * N.z + sy * B.z));
      uv.push(t, j / radial);
    }
  }
  const row = radial + 1;
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * row + j;
      const b = a + row;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Create a mesh and place it. */
export function mk(geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function add(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

export function setShadows(obj, cast = true, receive = false) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

/* ----------------------------------------------------------------- materials */

export const std = (o) => new THREE.MeshStandardMaterial(o);
export const phys = (o) => new THREE.MeshPhysicalMaterial(o);
export const basic = (o) => new THREE.MeshBasicMaterial(o);

const cache = new Map();
/** Cached static PBR material (never mutate the returned material!). */
export function shared(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

export const MAT = {
  steel: () => shared('steel', () => std({ color: 0xd9dee3, metalness: 1, roughness: 0.16, envMapIntensity: 1.3 })),
  steelSoft: () => shared('steelSoft', () => std({ color: 0xbfc6cc, metalness: 1, roughness: 0.3, envMapIntensity: 1.15 })),
  steelDark: () => shared('steelDark', () => std({ color: 0x6a7078, metalness: 1, roughness: 0.34, envMapIntensity: 1.1 })),
  gold: () => shared('gold', () => std({ color: 0xffc24d, metalness: 1, roughness: 0.13, envMapIntensity: 1.5 })),
  goldSoft: () => shared('goldSoft', () => std({ color: 0xe9ad4b, metalness: 1, roughness: 0.3, envMapIntensity: 1.25 })),
  chrome: () => shared('chrome', () => std({ color: 0xf2f4f6, metalness: 1, roughness: 0.05, envMapIntensity: 1.6 })),
  blackMatte: () => shared('blackMatte', () => std({ color: 0x121316, metalness: 0.25, roughness: 0.78, envMapIntensity: 0.7 })),
  blackGloss: () => shared('blackGloss', () => phys({ color: 0x08090b, metalness: 0.2, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.1 })),
  darkMetal: () => shared('darkMetal', () => std({ color: 0x2a2d32, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.9 })),
  titanium: () => shared('titanium', () => std({ color: 0xb9b4aa, metalness: 1, roughness: 0.3, envMapIntensity: 1.2, roughnessMap: brushedTex(0.7, 11) })),
  whitePlastic: () => shared('whitePlastic', () => std({ color: 0xf1f0ea, metalness: 0.0, roughness: 0.42, envMapIntensity: 0.6 })),
  whiteMatte: () => shared('whiteMatte', () => std({ color: 0xe8e9ea, metalness: 0.0, roughness: 0.8, envMapIntensity: 0.4 })),
  cream: () => shared('cream', () => std({ color: 0xf3e6cf, metalness: 0.0, roughness: 0.68, envMapIntensity: 0.45 })),
  rubber: () => shared('rubber', () => std({ color: 0x17181b, metalness: 0.0, roughness: 0.92, envMapIntensity: 0.35 })),
  glass: () => shared('glass', () => phys({ color: 0xdff0ff, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.34, envMapIntensity: 1.7, depthWrite: false })),
  clear: () => shared('clear', () => phys({ color: 0xffffff, metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 1.9, depthWrite: false })),
  red: () => shared('red', () => std({ color: 0xc41e2f, metalness: 0.05, roughness: 0.45, envMapIntensity: 0.6 })),
  redGloss: () => shared('redGloss', () => phys({ color: 0xd01f2e, metalness: 0.05, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.9 })),
  brass: () => shared('brass', () => std({ color: 0xc99a4a, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 })),
};

/** Soft additive glow sprite (for local halos around gems, screens, flames...). */
export function glowSprite(color, size = 0.5, opacity = 0.5) {
  const m = new THREE.SpriteMaterial({
    map: softTex(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.renderOrder = 5;
  return s;
}

/**
 * Rising steam / mist wisps made of soft sprites.
 * Returns { group, update(dt, t) } — call update every frame while revealed.
 */
export function createSteam({
  count = 6,
  color = '#fff6ea',
  x = 0,
  y = 0.28,
  z = 0,
  spread = 0.14,
  rise = 0.85,
  size = 0.3,
  grow = 1.5,
  opacity = 0.3,
  duration = 2.5,
  sway = 0.07,
  additive = false,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const map = softTex();
  const items = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const s = new THREE.Sprite(mat);
    s.renderOrder = 7;
    group.add(s);
    items.push({
      s,
      phase: (i + 0.35) / count,
      ox: (Math.random() - 0.5) * spread,
      oz: (Math.random() - 0.5) * spread * 0.6,
      speed: 0.82 + Math.random() * 0.36,
      swayPhase: Math.random() * TAU,
    });
  }
  const update = (_dt, t) => {
    for (const it of items) {
      const p = ((t / duration) * it.speed + it.phase) % 1;
      it.s.position.set(
        it.ox + Math.sin(t * 1.25 + it.swayPhase + p * 3.2) * sway * (0.35 + p * 0.9),
        p * rise,
        it.oz + Math.cos(t * 1.05 + it.swayPhase + p * 2.2) * sway * 0.45,
      );
      it.s.material.opacity = Math.sin(Math.PI * Math.min(1, p * 1.06)) * opacity * (0.75 + 0.25 * Math.sin(t * 2 + it.swayPhase));
      const sc = size * (0.42 + p * grow);
      it.s.scale.set(sc * 0.82, sc, 1);
    }
  };
  update(0, 0);
  return { group, update };
}

/**
 * Soft rising bubbles inside a cylindrical region.
 * Returns { group, update(dt, t) }.
 */
export function createBubbles({
  count = 12,
  color = 0xcfe8ff,
  radius = 0.34,
  radiusJitter = 0.1,
  yMin = -0.45,
  yMax = 0.55,
  size = 0.03,
  opacity = 0.4,
} = {}) {
  const group = new THREE.Group();
  const geo = sph(1, 12, 10);
  const mat = phys({
    color,
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity,
    envMapIntensity: 2.0,
    depthWrite: false,
  });
  const items = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    group.add(m);
    items.push({
      m,
      ang: Math.random() * TAU,
      r: radius + (Math.random() - 0.5) * radiusJitter * 2,
      phase: Math.random(),
      speed: 0.16 + Math.random() * 0.2,
      wobble: Math.random() * TAU,
      sc: size * (0.55 + Math.random() * 0.9),
    });
  }
  const update = (_dt, t) => {
    for (const it of items) {
      const p = (it.phase + t * it.speed) % 1;
      const a = it.ang + t * 0.35 + Math.sin(t * 1.7 + it.wobble) * 0.15;
      it.m.position.set(
        Math.cos(a) * it.r,
        yMin + p * (yMax - yMin),
        Math.sin(a) * it.r * 0.72 + 0.08,
      );
      const fade = Math.sin(Math.PI * p);
      it.m.scale.setScalar(it.sc * (0.5 + 0.6 * fade));
    }
  };
  update(0, 0);
  return { group, update };
}

/** Billboarding radial glow that sits behind a model. */
export function halo(color, size = 1.1, opacity = 0.22) {
  const s = glowSprite(color, size, opacity);
  s.position.set(0, 0, -0.35);
  return s;
}

const _emitP = new THREE.Vector3();
/** Emit 3D sparkles at a local-space point of a gift group (goes through the world transform). */
export function emitLocal(env, group, x, y, z, opts) {
  if (!env || !env.sparkles) return;
  group.updateMatrixWorld(true);
  _emitP.set(x, y, z);
  group.localToWorld(_emitP);
  env.sparkles.emit({ position: _emitP, ...opts });
}
