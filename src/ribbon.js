// Procedural satin ribbon geometry: bow loops, ribbon rings & swallowtail tails.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const _cross = new THREE.Vector3();
const _p = new THREE.Vector3();

/** Build a ribbon strip mesh geometry along evenly-spaced 3D samples. */
export function createRibbonGeometry(samples, opts = {}) {
  const {
    width = 0.2,
    widthFn = null,
    twistFn = null,
    uScale = 2.3,
    swallowtail = 0,
    cols = 3,
  } = opts;

  const n = samples.length - 1;
  const cum = new Float32Array(n + 1);
  for (let i = 1; i <= n; i++) {
    cum[i] = cum[i - 1] + samples[i].distanceTo(samples[i - 1]);
  }

  // Tangents
  const tangents = [];
  for (let i = 0; i <= n; i++) {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(n, i + 1)];
    tangents.push(new THREE.Vector3().subVectors(b, a).normalize());
  }

  // Initial normal, perpendicular to first tangent (parallel transport after)
  const normal = new THREE.Vector3(0, 1, 0);
  if (Math.abs(normal.dot(tangents[0])) > 0.92) normal.set(0, 0, 1);
  normal.addScaledVector(tangents[0], -normal.dot(tangents[0])).normalize();

  const positions = new Float32Array((n + 1) * cols * 3);
  const uvs = new Float32Array((n + 1) * cols * 2);
  const indices = [];
  const vCols = cols === 3 ? [0, 0.5, 1] : cols === 2 ? [0, 1] : [0.5];

  const T = new THREE.Vector3();
  const Nt = new THREE.Vector3();
  const B = new THREE.Vector3();
  const P = new THREE.Vector3();

  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const tan = tangents[i];
    if (i > 0) {
      // parallel transport: remove any tangential component
      normal.addScaledVector(tan, -normal.dot(tan)).normalize();
    }
    const tw = twistFn ? twistFn(t) : 0;
    const c = Math.cos(tw);
    const s = Math.sin(tw);
    _cross.crossVectors(tan, normal);
    const nd = normal.dot(tan);
    Nt.copy(normal)
      .multiplyScalar(c)
      .addScaledVector(_cross, s)
      .addScaledVector(tan, nd * (1 - c))
      .normalize();
    T.copy(tan);
    B.crossVectors(T, Nt).normalize();

    const w = width * (widthFn ? widthFn(t) : 1);
    for (let j = 0; j < cols; j++) {
      const off = (vCols[j] - 0.5) * w;
      P.copy(samples[i]).addScaledVector(B, off);
      if (i === n && swallowtail > 0 && cols === 3 && j !== 1) {
        P.addScaledVector(T, swallowtail);
      }
      const vi = (i * cols + j) * 3;
      positions[vi] = P.x;
      positions[vi + 1] = P.y;
      positions[vi + 2] = P.z;
      const ui = (i * cols + j) * 2;
      uvs[ui] = cum[i] * uScale;
      uvs[ui + 1] = vCols[j];
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const d = (i + 1) * cols + j;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function sampleCurve(control, count, closed, tension = 0.5) {
  const curve = new THREE.CatmullRomCurve3(control, closed, 'catmullrom', tension);
  return curve.getSpacedPoints(count);
}

/* -------------------------------------------------------------------------- */
/*  Bow                                                                       */
/* -------------------------------------------------------------------------- */

const LOOP_CTRL = [
  [0.0, 0.012, 0.03],
  [0.17, 0.105, 0.06],
  [0.4, 0.185, 0.05],
  [0.63, 0.16, 0.0],
  [0.7, 0.075, -0.07],
  [0.58, 0.022, -0.11],
  [0.36, 0.002, -0.07],
  [0.16, 0.006, -0.025],
];

const LOOP_DEFS = [
  { yaw: 0.33, scale: [1.03, 1.0, 1.03], lift: 0.036, zOff: 0.0, twist: 0.66, width: 0.205 },
  { yaw: -0.36, scale: [0.97, 0.9, 0.97], lift: 0.072, zOff: -0.012, twist: -0.5, width: 0.205 },
  { yaw: 0.02, scale: [0.77, 0.84, 0.8], lift: 0.076, zOff: 0.035, twist: 0.45, width: 0.19 },
];

const LOOP_WIDTH_FN = (t) => 0.44 + 0.56 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.72);

// Tail drapes smoothly from the bow knot across the top face (y = -0.026 in bow local),
// curves cleanly over the sharp top-front edge (y = -0.026, z = 0.98), and hangs in front
// of the front face with generous clearance so it never clips into the wrapping paper.
const TAIL_CTRL = [
  [0.018, 0.032, 0.06],
  [0.14, 0.05, 0.28],
  [0.255, 0.036, 0.56],
  [0.34, 0.018, 0.84],
  [0.382, 0.012, 0.996],
  [0.408, -0.064, 1.038],
  [0.432, -0.26, 1.044],
  [0.46, -0.58, 1.05],
  [0.49, -0.88, 1.056],
  [0.515, -1.11, 1.07],
];

function buildLoopGeometry(def, side) {
  const control = LOOP_CTRL.map(([x, y, z]) => {
    const sx = x * def.scale[0] * side;
    const sy = y * def.scale[1] + def.lift;
    const sz = z * def.scale[2];
    const yaw = def.yaw * side;
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    // rotate around Y: x' = x cos + z sin ; z' = -x sin + z cos
    return new THREE.Vector3(sx * cs + sz * sn, sy, -sx * sn + sz * cs + def.zOff);
  });
  const samples = sampleCurve(control, 72, true, 0.5);
  return createRibbonGeometry(samples, {
    width: def.width,
    widthFn: LOOP_WIDTH_FN,
    twistFn: (t) => def.twist * side * Math.sin(t * Math.PI * 2),
    uScale: 2.3,
  });
}

function buildTailGeometry(side) {
  const control = TAIL_CTRL.map(([x, y, z]) => new THREE.Vector3(x * side, y, z));
  const samples = sampleCurve(control, 80, false, 0.5);
  return createRibbonGeometry(samples, {
    width: 0.205,
    widthFn: (t) => 0.78 + 0.34 * Math.pow(t, 0.85),
    // Keep twist gentle around the top-front corner drape (t ~ 0.35..0.55) so neither edge dips into the box.
    twistFn: (t) => side * (0.14 * Math.sin(t * Math.PI * 1.1) - 0.025),
    uScale: 2.3,
    swallowtail: 0.17,
  });
}

/**
 * Build the bow in local coordinates where (0, 0, 0) is the top-centre of
 * the lid and +Z faces the camera. Returns meshes ready for detaching.
 */
export function createBow(material) {
  const group = new THREE.Group();
  const loops = [];

  for (const side of [1, -1]) {
    for (const def of LOOP_DEFS) {
      const geo = buildLoopGeometry(def, side);
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.kind = 'loop';
      mesh.userData.side = side;
      mesh.userData.index = loops.length;
      group.add(mesh);
      loops.push(mesh);
    }
  }

  // Knot rests snugly on the ribbon ring intersection without poking into the box
  const knotGeo = new RoundedBoxGeometry(0.265, 0.175, 0.235, 5, 0.072);
  const knot = new THREE.Mesh(knotGeo, material);
  knot.position.set(0, 0.072, 0.035);
  knot.castShadow = true;
  knot.receiveShadow = true;
  knot.userData.kind = 'knot';
  group.add(knot);

  // Tails
  const tailGeoR = buildTailGeometry(1);
  const tailGeoL = buildTailGeometry(-1);
  const tailR = new THREE.Mesh(tailGeoR, material);
  tailR.castShadow = true;
  tailR.receiveShadow = true;
  tailR.userData.kind = 'tail';
  tailR.userData.side = 1;
  const tailL = new THREE.Mesh(tailGeoL, material);
  tailL.castShadow = true;
  tailL.receiveShadow = true;
  tailL.userData.kind = 'tail';
  tailL.userData.side = -1;
  group.add(tailR, tailL);

  const parts = [...loops, knot, tailR, tailL];

  return { group, loops, knot, tails: [tailR, tailL], parts };
}

/* -------------------------------------------------------------------------- */
/*  Ribbon rings around the box                                               */
/* -------------------------------------------------------------------------- */

function roundedRectLoop2D(halfA, halfB, r, arcSegs = 8, flatSegs = 6) {
  const pts = [];
  const push = (a, b) => pts.push(new THREE.Vector2(a, b));
  const pushSegment = (a0, b0, a1, b1) => {
    for (let k = 1; k <= flatSegs; k++) {
      const t = k / flatSegs;
      push(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t);
    }
  };
  push(halfA, -halfB + r);
  pushSegment(halfA, -halfB + r, halfA, halfB - r);
  for (let k = 1; k <= arcSegs; k++) {
    const ang = (k / arcSegs) * (Math.PI / 2);
    push(halfA - r + Math.cos(ang) * r, halfB - r + Math.sin(ang) * r);
  }
  pushSegment(halfA - r, halfB, -halfA + r, halfB);
  for (let k = 1; k <= arcSegs; k++) {
    const ang = Math.PI / 2 + (k / arcSegs) * (Math.PI / 2);
    push(-halfA + r + Math.cos(ang) * r, halfB - r + Math.sin(ang) * r);
  }
  pushSegment(-halfA, halfB - r, -halfA, -halfB + r);
  for (let k = 1; k <= arcSegs; k++) {
    const ang = Math.PI + (k / arcSegs) * (Math.PI / 2);
    push(-halfA + r + Math.cos(ang) * r, -halfB + r + Math.sin(ang) * r);
  }
  pushSegment(-halfA + r, -halfB, halfA - r, -halfB);
  for (let k = 1; k <= arcSegs; k++) {
    const ang = (3 * Math.PI) / 2 + (k / arcSegs) * (Math.PI / 2);
    push(halfA - r + Math.cos(ang) * r, -halfB + r + Math.sin(ang) * r);
  }
  return pts;
}

/**
 * Build one rectangular ribbon ring (flat strip wrapping tightly around a sharp box).
 * Setting radius <= offset ensures corner arcs wrap outside the box edges with zero clipping.
 * plane: 'zy' wraps front/back faces at z=±A; 'xy' wraps left/right faces at x=±A.
 */
function createRingGeometry({ halfA, halfB, radius, width, plane, center, uScale = 2.0 }) {
  const pts2 = roundedRectLoop2D(halfA, halfB, radius, 8, 8);
  const positions = [];
  const uvs = [];
  const indices = [];
  let cum = 0;
  let prev = null;
  for (let i = 0; i < pts2.length; i++) {
    const p = pts2[i];
    if (prev) cum += p.distanceTo(prev);
    prev = p;
    let lx;
    let lz;
    let lx2;
    let lz2;
    if (plane === 'zy') {
      // a -> z, b -> y, width along x
      lx = center.x - width / 2;
      lz = center.z + p.x;
      lx2 = center.x + width / 2;
      lz2 = lz;
    } else {
      // a -> x, b -> y, width along z
      lx = center.x + p.x;
      lz = center.z - width / 2;
      lx2 = lx;
      lz2 = center.z + width / 2;
    }
    const y = center.y + p.y;
    positions.push(lx, y, lz, lx2, y, lz2);
    uvs.push(cum * uScale, 0, cum * uScale, 1);
  }
  for (let i = 0; i < pts2.length - 1; i++) {
    const a = i * 2;
    if (plane === 'zy') {
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    } else {
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createRings(material, { PW, PD, PH, offset = 0.016, width = 0.2 }) {
  const center = { x: 0, y: PH / 2, z: 0 };
  // Wrap each ring around the exact sharp corners of the wrapping paper (radius === offset)
  // so the band never dips inside the box. Slight 4mm offset difference avoids top-crossing Z-fighting.
  const offZ = offset;
  const offX = offset + 0.004;
  const geoZ = createRingGeometry({
    halfA: PD / 2 + offZ,
    halfB: PH / 2 + offZ,
    radius: offZ,
    width,
    plane: 'zy',
    center,
  });
  const geoX = createRingGeometry({
    halfA: PW / 2 + offX,
    halfB: PH / 2 + offX,
    radius: offX,
    width,
    plane: 'xy',
    center,
  });
  const ringZ = new THREE.Mesh(geoZ, material);
  const ringX = new THREE.Mesh(geoX, material);
  for (const m of [ringZ, ringX]) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.kind = 'ring';
  }
  return [ringZ, ringX];
}
