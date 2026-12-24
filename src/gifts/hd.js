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
// 烤红薯裂口贴片缓存：几何只取决于扫描网格，暖机 / 揭晓 / 展柜预览共用一份
let fleshPatchCache = null;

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

  // 牛皮纸袋：比之前矮一点，袋口稍宽，红薯从袋口探出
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
        [0.275, -0.12],
        [0.297, 0.04],
        [0.302, 0.08],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      44,
    ),
    kraftMat,
  );
  group.add(paper);
  // 卷边盖住纸袋上沿
  group.add(mk(torus(0.3, 0.013, 8, 44), kraftMat, { y: 0.075, rx: Math.PI / 2 }));

  // 烤红薯：扫描模型竖着坐进袋里，顶部约 1/3 探出袋口；
  // 横向最大半径始终小于纸袋内壁半径（袋口处留 >3 cm 余量），不会穿出纸壁。
  const plant = new THREE.Group();
  plant.position.set(0.01, -0.02, 0);
  plant.rotation.z = -0.21; // 顶端略靠右
  const leanX = new THREE.Group();
  leanX.rotation.x = 0.105; // 并略朝向镜头
  const spin = new THREE.Group();
  spin.rotation.y = 0.18;
  group.add(plant);
  plant.add(leanX);
  leanX.add(spin);
  const { inner } = fitModel(assets.gifts.sweetpotato.clone(true), 0.72);
  spin.add(inner);

  // 烤到裂开的金黄薯肉：顺着扫描模型表面参数化生成的杏仁形裂口贴片——
  // 边界埋在薯皮内侧 6 mm（不悬空、不露缝），中部鼓出约 3.5 cm；
  // 逐点射线实测扫描表面半径，保证贴片贴合真实三角面。纤维纹沿裂口长轴，边缘焦糖色。
  const fleshTex = tex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.47, 8, w * 0.5, h * 0.5, w * 0.62);
    g.addColorStop(0, '#f9c24c');
    g.addColorStop(0.35, '#f0a22c');
    g.addColorStop(0.62, '#db8220');
    g.addColorStop(0.85, '#b65a14');
    g.addColorStop(1, '#8a3c0c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rnd = (() => {
      let s = 11;
      return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    })();
    // 边缘焦糖斑块
    for (let i = 0; i < 30; i++) {
      const ex = rnd() > 0.5 ? 1 : -1;
      ctx.fillStyle = `rgba(140,60,10,${0.08 + rnd() * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(w * (0.5 + ex * (0.18 + rnd() * 0.3)), h * rnd(), 6 + rnd() * 16, 5 + rnd() * 14, rnd() * 3, 0, TAU);
      ctx.fill();
    }
    // 顺纹纤维：沿裂口长轴方向的细丝
    for (let i = 0; i < 110; i++) {
      const x = w * (0.1 + rnd() * 0.8);
      const y0 = rnd() * h * 0.8;
      const len = 28 + rnd() * 90;
      ctx.strokeStyle = `rgba(${rnd() > 0.45 ? '255,228,150' : '176,84,16'},${0.1 + rnd() * 0.22})`;
      ctx.lineWidth = 1 + rnd() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.bezierCurveTo(x + (rnd() - 0.5) * 10, y0 + len * 0.33, x + (rnd() - 0.5) * 10, y0 + len * 0.66, x + (rnd() - 0.5) * 8, y0 + len);
      ctx.stroke();
    }
    // 蜜汁高光小点
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(255,238,186,${0.12 + rnd() * 0.2})`;
      ctx.beginPath();
      ctx.ellipse(w * (0.35 + rnd() * 0.3), h * (0.2 + rnd() * 0.6), 1.5 + rnd() * 2, 5 + rnd() * 9, 0, 0, TAU);
      ctx.fill();
    }
    // 裂口边缘的焦黑糖壳：四周压暗一圈，和薯皮衔接处有阴影感
    const edge = (x0, y0, x1, y1) => {
      const lg = ctx.createLinearGradient(x0, y0, x1, y1);
      lg.addColorStop(0, 'rgba(72,28,6,0.72)');
      lg.addColorStop(0.5, 'rgba(96,40,10,0.3)');
      lg.addColorStop(1, 'rgba(96,40,10,0)');
      return lg;
    };
    ctx.fillStyle = edge(0, 0, w * 0.16, 0);
    ctx.fillRect(0, 0, w * 0.16, h);
    ctx.fillStyle = edge(w, 0, w * 0.84, 0);
    ctx.fillRect(w * 0.84, 0, w * 0.16, h);
    ctx.fillStyle = edge(0, 0, 0, h * 0.16);
    ctx.fillRect(0, 0, w, h * 0.16);
    ctx.fillStyle = edge(0, h, 0, h * 0.84);
    ctx.fillRect(0, h * 0.84, w, h * 0.16);
  });
  const fleshMat = std({
    map: fleshTex,
    roughness: 0.8,
    metalness: 0,
    emissive: new THREE.Color(0xff7a1a),
    emissiveIntensity: 0.08,
    envMapIntensity: 0.35,
  });
  {
    const scanMeshes = [];
    inner.traverse((o) => {
      if (o.isMesh) scanMeshes.push(o);
    });
    group.updateMatrixWorld(true);
    const srcGeo = scanMeshes[0] ? scanMeshes[0].geometry : null;
    let geo = fleshPatchCache && fleshPatchCache.src === srcGeo ? fleshPatchCache.geo : null;
    if (!geo) {
      // 一次性把扫描三角面变换到 spin 局部坐标，之后逐采样点用 Möller–Trumbore 手算交点
      // （按 y 分桶剪枝）。与原来的 Raycaster 语义一致（从 0.5 处朝轴心打、远平面 1、取最近命中），
      // 但快约两个数量级，揭晓首帧不再因 375 次射线求交卡顿。
      const invSpin = new THREE.Matrix4().copy(spin.matrixWorld).invert();
      const m4 = new THREE.Matrix4();
      const v = new THREE.Vector3();
      const tris = [];
      let doubleSided = false;
      for (const mesh of scanMeshes) {
        const g = mesh.geometry;
        const pa = g.attributes.position;
        const ia = g.index;
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat && mat.side === THREE.DoubleSide) doubleSided = true;
        m4.multiplyMatrices(invSpin, mesh.matrixWorld);
        const flip = m4.determinant() < 0;
        const local = new Float32Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(m4);
          local[i * 3] = v.x;
          local[i * 3 + 1] = v.y;
          local[i * 3 + 2] = v.z;
        }
        const count = ia ? ia.count : pa.count;
        for (let i = 0; i < count; i += 3) {
          let a = ia ? ia.getX(i) : i;
          let b = ia ? ia.getX(i + 1) : i + 1;
          const c = ia ? ia.getX(i + 2) : i + 2;
          if (flip) {
            const sw = a;
            a = b;
            b = sw;
          }
          tris.push(
            local[a * 3], local[a * 3 + 1], local[a * 3 + 2],
            local[b * 3], local[b * 3 + 1], local[b * 3 + 2],
            local[c * 3], local[c * 3 + 1], local[c * 3 + 2],
          );
        }
      }
      const T = new Float32Array(tris);
      const nTri = T.length / 9;
      // 按 y 分桶：射线始终在水平面 y=const 内，只有 y 跨度覆盖该高度的三角面才可能被击中
      const Y0 = 0.05;
      const Y1 = 0.36;
      const NB = 24;
      const buckets = Array.from({ length: NB }, () => []);
      for (let i = 0; i < nTri; i++) {
        const o = i * 9;
        const lo = Math.min(T[o + 1], T[o + 4], T[o + 7]);
        const hi = Math.max(T[o + 1], T[o + 4], T[o + 7]);
        const b0 = Math.max(0, Math.floor(((lo - Y0) / (Y1 - Y0)) * NB));
        const b1 = Math.min(NB - 1, Math.floor(((hi - Y0) / (Y1 - Y0)) * NB));
        for (let b = b0; b <= b1; b++) buckets[b].push(i);
      }
      // 从外侧沿 -径向 打一条射线，量出 (y, φ) 处扫描模型的表面半径
      const surfR = (y, phi) => {
        if (y < Y0 || y > Y1) return 0.19;
        const list = buckets[Math.min(NB - 1, Math.floor(((y - Y0) / (Y1 - Y0)) * NB))];
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        const ox = c * 0.5;
        const oz = s * 0.5;
        const dx = -c;
        const dz = -s;
        let best = 2;
        for (let k = 0; k < list.length; k++) {
          const i = list[k];
          const o = i * 9;
          const y0 = T[o + 1];
          const y1 = T[o + 4];
          const y2 = T[o + 7];
          if ((y0 < y && y1 < y && y2 < y) || (y0 > y && y1 > y && y2 > y)) continue;
          const x0 = T[o];
          const z0 = T[o + 2];
          const e1x = T[o + 3] - x0;
          const e1y = y1 - y0;
          const e1z = T[o + 5] - z0;
          const e2x = T[o + 6] - x0;
          const e2y = y2 - y0;
          const e2z = T[o + 8] - z0;
          // Möller–Trumbore，D = (dx, 0, dz)
          const px = -dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y;
          const det = e1x * px + e1y * py + e1z * pz;
          if (doubleSided ? Math.abs(det) < 1e-12 : det < 1e-12) continue;
          const inv = 1 / det;
          const tx = ox - x0;
          const ty = y - y0;
          const tz = oz - z0;
          const u = (tx * px + ty * py + tz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y;
          const qy = tz * e1x - tx * e1z;
          const qz = tx * e1y - ty * e1x;
          const vv = (dx * qx + dz * qz) * inv;
          if (vv < 0 || u + vv > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t > 1e-5 && t < 1 && t < best) best = t;
        }
        return best < 2 ? 0.5 - best : 0.19;
      };
      const PHI0 = 1.75; // 裂口朝向：本地方位角 ≈100°，配合 spin 正好朝前
      const yMid = 0.2;
      const yHalf = 0.095;
      const phiHalf = 0.42;
      const nS = 14;
      const nV = 24;
      const pos = [];
      const uv = [];
      const idx = [];
      for (let iv = 0; iv <= nV; iv++) {
        const t = -1 + (2 * iv) / nV;
        const y = yMid + t * yHalf;
        const taper = Math.max(0.04, Math.pow(Math.max(0, 1 - t * t), 0.5));
        for (let is = 0; is <= nS; is++) {
          const s = -1 + (2 * is) / nS;
          const phi = PHI0 + s * phiHalf * taper;
          // 边缘波动让裂口轮廓不那么规整，更像烤裂的薯皮；边界处 bump→0 仍埋进皮里
          const wob = 1 + 0.2 * Math.sin(phi * 10 + y * 36) + 0.12 * Math.sin(phi * 5 - y * 22);
          const bump = Math.pow(Math.max(0, 1 - s * s), 0.6) * Math.pow(Math.max(0, 1 - t * t), 0.5) * wob;
          const r = surfR(y, phi) + 0.04 * bump - 0.006;
          pos.push(Math.cos(phi) * r, y, Math.sin(phi) * r);
          uv.push(is / nS, iv / nV);
        }
      }
      for (let iv = 0; iv < nV; iv++) {
        for (let is = 0; is < nS; is++) {
          const a = iv * (nS + 1) + is;
          const b = a + nS + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      fleshPatchCache = { src: srcGeo, geo };
    }
    spin.add(mk(geo, fleshMat));
  }

  // 热气
  const steam = createSteam({
    count: 8,
    color: '#fff8ee',
    x: 0.07,
    y: 0.28,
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
    fleshMat.emissiveIntensity = 0.08 + 0.04 * Math.sin(t * 2.3);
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
