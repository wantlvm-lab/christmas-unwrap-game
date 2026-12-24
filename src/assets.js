// Asset loading: HDRI, PBR textures, wrapping paper, ornament materials.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { WRAP_DESIGNS, ORNAMENTS } from './data.js';

const ORNAMENT_TEX_IDS = ['o001', 'o002', 'o006', 'o007', 'o013', 'o014'];

export function loadAssets(renderer, onProgress) {
  const manager = new THREE.LoadingManager();
  const texLoader = new THREE.TextureLoader(manager);
  const rgbeLoader = new RGBELoader(manager);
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

  const jobs = {};

  jobs.hdri = loadHdr('assets/hdri/christmas_studio_01_2k.hdr');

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

  // Ornament PBR sets
  jobs.ornaments = Promise.all(
    ORNAMENT_TEX_IDS.map((id) =>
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

  return Promise.all(Object.values(jobs)).then(([hdri, wrap, materials, ornaments]) => ({
    hdri,
    wrap,
    materials,
    ornaments,
    ornamentList: ORNAMENTS,
  }));
}
