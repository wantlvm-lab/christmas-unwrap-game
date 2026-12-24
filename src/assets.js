// Asset loading: HDRI, PBR textures, wrapping paper, ornament materials, HD gift models.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DECOR_ORNAMENT_TEX, WRAP_DESIGNS } from './data.js';

// Gift models bundled in public/assets/gifts/...
//   Poly Haven CC0 scans: apple, sweetpotato, camera, coal
//   CC BY 4.0 third-party GLBs (meshopt-compressed): starshipShip, cybertruck — see CREDITS.md
const GIFT_MODELS = {
  apple: 'assets/gifts/apple/food_apple_01_1k.gltf',
  sweetpotato: 'assets/gifts/sweetpotato/sweet_potato_1k.gltf',
  camera: 'assets/gifts/camera/Camera_01_1k.gltf',
  coal: 'assets/gifts/coal/rock_07_1k.gltf',
  starshipShip: 'assets/gifts/starship/starship-v3-ship.glb',
  cybertruck: 'assets/gifts/cybertruck/cybertruck.glb',
  diamond: 'assets/gifts/diamond/diamond.glb',
};

export function loadAssets(renderer, onProgress) {
  const manager = new THREE.LoadingManager();
  const texLoader = new THREE.TextureLoader(manager);
  const rgbeLoader = new RGBELoader(manager);
  const gltfLoader = new GLTFLoader(manager);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder); // starship / cybertruck GLBs use EXT_meshopt_compression
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  let progressCb = onProgress || (() => {});
  manager.onProgress = (_url, loaded, total) => {
    progressCb(total > 0 ? loaded / total : 0);
  };

  const loadTex = (url, { srgb = false, repeat = null, aniso = maxAniso } = {}) =>
    new Promise((resolve, reject) => {
      texLoader.load(
        url,
        (tex) => {
          if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
          if (repeat) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(repeat[0], repeat[1]);
          }
          tex.anisotropy = aniso;
          resolve(tex);
        },
        undefined,
        () => reject(new Error(`纹理加载失败: ${url}`)),
      );
    });

  const loadHdr = (url) =>
    new Promise((resolve, reject) => {
      rgbeLoader.load(
        url,
        (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          resolve(tex);
        },
        undefined,
        () => reject(new Error(`HDRI 加载失败: ${url}`)),
      );
    });

  const loadGltf = (url) =>
    new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => reject(new Error(`模型加载失败: ${url}`)),
      );
    });

  const jobs = {};

  jobs.hdri = loadHdr('assets/hdri/christmas_studio_01_1k.hdr');

  jobs.wrap = Promise.all(
    WRAP_DESIGNS.map((d) =>
      loadTex(d.file, { srgb: true, repeat: [1, 1] }).then((t) => [d.id, t]),
    ),
  ).then((entries) => Object.fromEntries(entries));

  // Paper / liner / satin / velvet / wood materials
  const materialJobs = {
    paperCreaseNormal: loadTex('assets/paper/crease_normal.jpg', { repeat: [1.6, 1.5] }),
    paperCreaseRough: loadTex('assets/paper/crease_rough.jpg', { repeat: [1.6, 1.5] }),
    linerColor: loadTex('assets/paper/liner_color.jpg', { srgb: true, repeat: [2, 1.4] }),
    linerNormal: loadTex('assets/paper/liner_normal.jpg', { repeat: [2, 1.4] }),
    linerRough: loadTex('assets/paper/liner_rough.jpg', { repeat: [2, 1.4] }),
    satinNormal: loadTex('assets/satin/normal.jpg', { repeat: [2.4, 2.4] }),
    satinRough: loadTex('assets/satin/rough.jpg', { repeat: [2.4, 2.4] }),
    velvetColor: loadTex('assets/velvet/color.jpg', { srgb: true, repeat: [0.62, 0.62] }),
    velvetNormal: loadTex('assets/velvet/normal.jpg', { repeat: [0.62, 0.62] }),
    velvetRough: loadTex('assets/velvet/rough.jpg', { repeat: [0.62, 0.62] }),
    woodColor: loadTex('assets/wood/color.jpg', { srgb: true, repeat: [5, 2.6] }),
    woodNormal: loadTex('assets/wood/normal.jpg', { repeat: [5, 2.6] }),
    woodRough: loadTex('assets/wood/rough.jpg', { repeat: [5, 2.6] }),
  };
  jobs.materials = Promise.all(
    Object.entries(materialJobs).map(([key, p]) => p.then((t) => [key, t])),
  ).then((entries) => Object.fromEntries(entries));

  // Ornament PBR sets (used by the static table decorations)
  jobs.ornaments = Promise.all(
    DECOR_ORNAMENT_TEX.map((id) =>
      Promise.all([
        loadTex(`assets/ornaments/${id}/color.jpg`, { srgb: true, aniso: 8 }),
        loadTex(`assets/ornaments/${id}/normal.jpg`, { aniso: 4 }),
        loadTex(`assets/ornaments/${id}/roughness.jpg`, { aniso: 4 }),
        loadTex(`assets/ornaments/${id}/metalness.jpg`, { aniso: 4 }),
      ]).then(([color, normal, roughness, metalness]) => [
        id,
        { color, normal, roughness, metalness },
      ]),
    ),
  ).then((entries) => Object.fromEntries(entries));

  // gift models (Poly Haven scans, Cyberpunk-style free assets, Grab3D CC0 gem)
  jobs.gifts = Promise.all(
    Object.entries(GIFT_MODELS).map(([key, url]) => loadGltf(url).then((scene) => [key, scene])),
  ).then((entries) => Object.fromEntries(entries));

  return Promise.all(Object.values(jobs)).then(([hdri, wrap, materials, ornaments, gifts]) => ({
    hdri,
    wrap,
    materials,
    ornaments,
    gifts,
  }));
}
