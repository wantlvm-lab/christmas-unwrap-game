// SSR 传说 — 10 克拉无瑕钻石.
// Gem mesh: Grab3D "Fantasy Diamond" (CC0 1.0), bundled at
// public/assets/gifts/diamond/diamond.glb. We keep only the procedural
// round-brilliant gem (dropping the gold edge decoration) and swap in our own
// colorless ice material; a procedural brilliant is the offline fallback.
import * as THREE from 'three';
import {
  TAU,
  basic,
  cyl,
  emitLocal,
  glowSprite,
  halo,
  lathe,
  mk,
  phys,
  rbox,
  sph,
  std,
  tex,
  torus,
} from './materials.js';

const GEM_SIZE = 0.36; // gem diameter in gift units
const HOVER_Y = 0.09; // gem centre height once the pedestal sits at y = -0.22
const PED_Y = -0.22;

export function buildDiamond(assets) {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  /* ---------------------------------------------- materials */
  const blackGloss = phys({ color: 0x0c0d10, roughness: 0.12, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 });
  const gold = std({ color: 0xf2c765, metalness: 1, roughness: 0.2, envMapIntensity: 1.7, emissive: 0x3a2400, emissiveIntensity: 0.25 });
  const velvet = phys({ color: 0x8e1222, roughness: 0.92, metalness: 0, sheen: 1, sheenColor: 0xff6a7a, sheenRoughness: 0.48, envMapIntensity: 0.35 });
  const gemMat = phys({
    color: 0xe9f7ff,
    metalness: 0,
    roughness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 0.52,
    flatShading: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    specularIntensity: 1,
    ior: 2.42,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [140, 520],
    emissive: 0x4f9ad8,
    emissiveIntensity: 0.08,
  });

  /* ---------------------------------------------- pedestal + velvet cushion */
  const ped = new THREE.Group();
  ped.position.y = PED_Y;
  root.add(ped);

  ped.add(mk(cyl(0.27, 0.28, 0.035, 48), blackGloss, { y: 0.0175 }));
  ped.add(mk(torus(0.278, 0.008, 8, 56), gold, { y: 0.036, rx: Math.PI / 2 }));
  ped.add(mk(cyl(0.21, 0.23, 0.05, 48), blackGloss, { y: 0.06 }));
  ped.add(mk(cyl(0.24, 0.24, 0.02, 48), blackGloss, { y: 0.095 }));
  ped.add(mk(torus(0.243, 0.006, 8, 56), gold, { y: 0.106, rx: Math.PI / 2 }));
  // cushion
  ped.add(mk(sph(0.2, 36, 20), velvet, { y: 0.115, sy: 0.28 }));
  ped.add(mk(torus(0.196, 0.012, 8, 44), velvet, { y: 0.117, rx: Math.PI / 2 }));
  // gold plaque on the front of the column
  const plqTex = tex(256, 72, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#3a2400';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px Georgia, "Times New Roman", serif';
    ctx.fillText('10.00 CT · D FLAWLESS', w / 2, h / 2 + 1);
  });
  const plqMat = std({ map: plqTex, transparent: true, metalness: 0.9, roughness: 0.24, envMapIntensity: 1.4, emissive: 0x3a2400, emissiveIntensity: 0.3 });
  ped.add(mk(new THREE.PlaneGeometry(0.13, 0.036), plqMat, { y: 0.06, z: 0.2325, cast: false }));
  // tiny gold feet around the base
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16;
    ped.add(mk(sph(0.012, 10, 8), gold, { x: Math.cos(a) * 0.262, y: 0.03, z: Math.sin(a) * 0.262 }));
  }

  /* ---------------------------------------------- gem */
  const gemPivot = new THREE.Group();
  gemPivot.position.set(0, HOVER_Y, 0);
  root.add(gemPivot);

  let built = false;
  const src = assets && assets.gifts && assets.gifts.diamond;
  if (src) {
    const model = src.clone(true);
    model.updateMatrixWorld(true);
    const meshes = [];
    model.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    // keep the gem mesh only; drop the gold edge decoration
    let gem = meshes.find((o) => /gem/i.test(o.name) && !/edge|gold/i.test(o.name));
    if (!gem && meshes.length) {
      let bestSpan = 0;
      for (const o of meshes) {
        if (/edge|gold/i.test(o.name)) continue;
        const b = new THREE.Box3().setFromObject(o);
        const span = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
        if (span > bestSpan) {
          bestSpan = span;
          gem = o;
        }
      }
    }
    for (const o of meshes) {
      if (o !== gem) o.removeFromParent();
    }
    if (gem) {
      gem.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gem);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const span = Math.max(size.x, size.z);
      const s = GEM_SIZE / Math.max(1e-4, span);
      // centre the gem on the pivot, then scale to GEM_SIZE
      model.position.sub(center);
      gem.material = gemMat;
      gem.castShadow = false;
      gem.receiveShadow = false;

      const gemHolder = new THREE.Group();
      gemHolder.scale.setScalar(s);
      gemHolder.add(model);
      gemPivot.add(gemHolder);
      built = true;
    }
  }

  if (!built) {
    // procedural round brilliant fallback (16-sided lathe, flat shaded)
    const prof = [
      [0.0, -0.3085],
      [0.5, 0.1485],
      [0.5, 0.1785],
      [0.31, 0.3085],
      [0.0, 0.3085],
    ];
    const holder = new THREE.Group();
    holder.add(mk(lathe(prof, 16), gemMat, { cast: false }));
    holder.scale.setScalar(GEM_SIZE);
    gemPivot.add(holder);
  }

  // inner fire: additive core + soft bloom over the gem centre
  const coreMat = basic({ color: 0xdff4ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
  gemPivot.add(mk(new THREE.IcosahedronGeometry(0.05, 1), coreMat, { y: 0.015, cast: false }));
  const bloom = glowSprite('#bfe8ff', 0.5, 0.16);
  bloom.position.set(0, 0.02, 0.03);
  gemPivot.add(bloom);

  /* ---------------------------------------------- twinkles + halo */
  const twDefs = [
    [0.21, 0.19, 0.1, 0.16, '#ffffff'],
    [-0.22, 0.13, 0.06, 0.13, '#cfe9ff'],
    [0.05, 0.29, 0.04, 0.11, '#fff4c8'],
    [-0.14, -0.03, 0.12, 0.09, '#cfe9ff'],
    [0.24, -0.04, 0.02, 0.08, '#ffffff'],
  ];
  const twinkles = [];
  for (const [x, y, z, size, col] of twDefs) {
    const s = glowSprite(col, size, 0.8);
    s.position.set(x, y, z);
    root.add(s);
    twinkles.push({ s, size, ph: x * 17 + y * 11 });
  }

  group.rotation.y = -0.32;
  group.add(halo('#bfe8ff', 1.5, 0.2));

  let acc = 0;
  group.userData.tick = (dt, t, env) => {
    const bob = Math.sin(t * 1.9) * 0.014;
    gemPivot.position.y = HOVER_Y + bob;
    gemPivot.rotation.y = t * 0.55;
    gemPivot.rotation.z = Math.sin(t * 1.1) * 0.05;
    gemMat.emissiveIntensity = 0.07 + 0.08 * (0.5 + 0.5 * Math.sin(t * 2.6));
    bloom.material.opacity = 0.11 + 0.09 * (0.5 + 0.5 * Math.sin(t * 2.6 + 0.8));
    coreMat.opacity = 0.09 + 0.08 * (0.5 + 0.5 * Math.sin(t * 3.1));
    for (const w of twinkles) {
      const k = 0.5 + 0.5 * Math.sin(t * 2.9 + w.ph);
      w.s.material.opacity = 0.3 + 0.65 * k;
      w.s.scale.setScalar(w.size * (0.65 + 0.65 * k));
    }
    acc += dt;
    if (acc > 0.18) {
      acc = 0;
      const a = Math.random() * TAU;
      const rr = 0.12 + Math.random() * 0.16;
      emitLocal(env, group, Math.cos(a) * rr, HOVER_Y - 0.08 + Math.random() * 0.24, Math.sin(a) * rr, {
        count: 1, colors: ['#ffffff', '#cfe9ff', '#bfe8ff', '#fff4c8'], speed: 0.12, up: 0.5, spread: 0.05, life: 1.25, size: 0.075, gravity: -0.16, drag: 0.5,
      });
    }
  };
  return group;
}
