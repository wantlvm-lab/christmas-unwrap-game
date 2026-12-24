// Collectible Christmas ornaments built from PBR texture sets.
import * as THREE from 'three';

export const ORNAMENT_RADIUS = 0.36;

let partsCache = null;
let goldMat = null;
const matCache = new Map();

export function getGoldMaterial() {
  if (!goldMat) {
    goldMat = new THREE.MeshStandardMaterial({
      color: 0xe3ae58,
      metalness: 1.0,
      roughness: 0.22,
      envMapIntensity: 1.55,
    });
  }
  return goldMat;
}

function getParts() {
  if (partsCache) return partsCache;
  const R = ORNAMENT_RADIUS;
  const sphere = new THREE.SphereGeometry(R, 72, 48);

  // Crown cap (lathe profile: radius, y)
  const profile = [
    new THREE.Vector2(0.193, 0.292),
    new THREE.Vector2(0.2, 0.312),
    new THREE.Vector2(0.176, 0.345),
    new THREE.Vector2(0.124, 0.39),
    new THREE.Vector2(0.088, 0.43),
    new THREE.Vector2(0.072, 0.466),
    new THREE.Vector2(0.082, 0.486),
    new THREE.Vector2(0.062, 0.502),
    new THREE.Vector2(0.0, 0.506),
  ];
  const cap = new THREE.LatheGeometry(profile, 48);
  const neck = new THREE.CylinderGeometry(0.019, 0.026, 0.06, 16);
  neck.translate(0, 0.53, 0);
  const loop = new THREE.TorusGeometry(0.052, 0.0145, 12, 32);
  loop.translate(0, 0.596, 0);
  partsCache = { sphere, cap, neck, loop, radius: R };
  return partsCache;
}

export function getOrnamentMaterial(texId, assets) {
  if (matCache.has(texId)) return matCache.get(texId);
  const maps = assets.ornaments[texId];
  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.color,
    normalMap: maps.normal,
    roughnessMap: maps.roughness,
    metalnessMap: maps.metalness,
    roughness: 1.0,
    metalness: 1.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.25,
  });
  matCache.set(texId, mat);
  return mat;
}

/**
 * Build an ornament group. Origin = sphere centre; +Y points to the cap.
 * Total height from centre to top of the loop ≈ 0.66.
 */
export function buildOrnament(def, assets, { rotY = null } = {}) {
  const parts = getParts();
  const gold = getGoldMaterial();
  const group = new THREE.Group();

  const ball = new THREE.Mesh(parts.sphere, getOrnamentMaterial(def.tex, assets));
  ball.rotation.y = rotY ?? def.rotY ?? 0;
  ball.castShadow = true;
  ball.receiveShadow = false;
  group.add(ball);

  const capGroup = new THREE.Group();
  const cap = new THREE.Mesh(parts.cap, gold);
  cap.castShadow = true;
  const neck = new THREE.Mesh(parts.neck, gold);
  neck.castShadow = true;
  const loop = new THREE.Mesh(parts.loop, gold);
  loop.castShadow = true;
  capGroup.add(cap, neck, loop);
  group.add(capGroup);

  return group;
}
