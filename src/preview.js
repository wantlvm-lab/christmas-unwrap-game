// Live 3D look at an owned gift, opened from the showcase (展柜).
//
// A small second WebGLRenderer on its own canvas (alpha, transparent clear) so the main
// stage keeps running untouched behind the overlay. The gift is built with the same
// buildGift() + ORN_SCALE as the reveal, lit by the reveal's light rig and HDRI, then
// wrapped in a holder centered on its bounding sphere so every model (and every tick that
// bobs or spins the root) stays in frame while the pivot turntable-spins.
//
// Materials / geometries are shared with the main renderer and intentionally NOT disposed —
// same policy as the per-reveal builds in game.js (disposing would free buffers the main
// stage still draws with).
import * as THREE from 'three';
import { buildGift } from './gifts/index.js';
import { Sparkles } from './effects.js';
import { ORN_LIGHT, ORN_SCALE } from './game.js';

const FOV = 30;
const START_T = 1.5; // preview clock starts past any intro animation (see show())
const AUTO_SPIN = 0.5; // rad/s gentle turntable
const DRAG_SPIN = 0.012; // rad per px dragged
const CAM_DIR = new THREE.Vector3(0, 0.26, 1).normalize();
const KEY_DIR = new THREE.Vector3(-4.2, 7.6, 5.2).normalize();
const RIM_DIR = new THREE.Vector3(4.6, 4.4, -5.2).normalize();
const FRONT_DIR = new THREE.Vector3(2.5, 2.2, 6.0).normalize();

// Bounding box of the model geometry (meshes only, including engine flames): halo / glow /
// steam sprites are skipped — they can be far bigger than the object itself (the Starship's
// halo sprite is wider than the ship is tall) and would shrink the model to a dot in the
// frame. Thin decorative orbit meshes can opt out the same way with `userData.previewIgnore`
// (e.g. Neon 2's halo ring, which spins around its icon). Falls back to the full box if a
// gift ever has no mesh.
function solidBox(root) {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isSprite || o.visible === false || o.userData?.previewIgnore) return;
    tmp.setFromObject(o);
    if (!tmp.isEmpty()) box.union(tmp);
  });
  if (box.isEmpty()) box.setFromObject(root);
  return box;
}

export class GiftPreview {
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.assets = assets;
    this.ok = false;
    this.visible = false;
    this.gift = null;
    this.orn = null;
    this.holder = null;
    this.radius = 1;
    this.t = 0;
    this.rot = 0;
    this.vel = AUTO_SPIN;
    this.dragging = false;
    this._dragId = -1;
    this._lastX = 0;
    this._raf = 0;
    this._last = 0;
    this._w = 0;
    this._h = 0;
    try {
      this._init();
      this.ok = true;
    } catch (err) {
      console.warn('[preview] WebGL unavailable for showcase preview', err);
    }
  }

  _init() {
    const canvas = this.canvas;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(this.pr);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.environment = this.assets.hdri;
    scene.environmentIntensity = 0.8;
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80);

    // Same light recipe as the reveal stage so a model reads the same in both places.
    scene.add(new THREE.HemisphereLight(0xcfdcff, 0x3a2317, 0.38));
    const key = new THREE.DirectionalLight(0xffe2b8, 1.62);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 3.5;
    scene.add(key, key.target);
    this.key = key;
    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.05);
    scene.add(rim, rim.target);
    this.rim = rim;
    const front = new THREE.DirectionalLight(0xffc38a, 0.3);
    scene.add(front, front.target);
    this.front = front;
    this.glow = new THREE.PointLight(0xffd49a, 0, 8, 2);
    scene.add(this.glow);

    this.pivot = new THREE.Group();
    scene.add(this.pivot);

    this.sparkles = new Sparkles(scene, { max: 240 });
    this.env = { sparkles: this.sparkles };

    this._resizeObs = new ResizeObserver(() => {
      this._resize();
      this._draw();
    });
    this._resizeObs.observe(canvas.parentElement || canvas);
    this._resize();

    canvas.addEventListener('pointerdown', (e) => this._down(e));
    canvas.addEventListener('pointermove', (e) => this._move(e));
    const up = (e) => this._up(e);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
  }

  /* ------------------------------------------------------------ public API */

  show(gift) {
    if (!this.ok || !gift) return false;
    this._drop();
    this._resize();

    this.gift = gift;
    const orn = buildGift(gift, this.assets);
    orn.scale.setScalar(ORN_SCALE);
    orn.userData.baseRy = orn.rotation.y || 0;
    // Settle intro animations before measuring (the 24K poop, for one, is hidden for the
    // first 0.6 s and then springs up from below — measuring at t=0 would frame empty space
    // and clip the poop). The preview clock starts at START_T so the model is shown at rest
    // immediately.
    orn.userData.tick?.(0.016, START_T, {});
    const box = solidBox(orn);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    // Sphere that still contains the box at any turntable angle.
    this.radius = Math.max(0.25, 0.5 * Math.hypot(size.x, size.y, size.z) * 1.02);
    const r = this.radius;

    // Holder sits at the pivot origin and shifts the model by −box center, so the model
    // spins around its own center even when ticks move/rotate the root.
    const holder = new THREE.Group();
    holder.position.copy(center).negate();
    holder.add(orn);
    this.pivot.add(holder);
    this.holder = holder;
    this.orn = orn;

    const key = this.key;
    key.position.copy(KEY_DIR).multiplyScalar(r * 5.5);
    key.target.position.set(0, 0, 0);
    key.target.updateMatrixWorld();
    const sc = key.shadow.camera;
    sc.left = -r * 1.85;
    sc.right = r * 1.85;
    sc.top = r * 1.85;
    sc.bottom = -r * 1.85;
    sc.near = r * 2.5;
    sc.far = r * 9.0;
    sc.updateProjectionMatrix();
    key.shadow.bias = -0.0006 * r;
    key.shadow.normalBias = 0.022 * r;
    this.rim.position.copy(RIM_DIR).multiplyScalar(r * 6);
    this.front.position.copy(FRONT_DIR).multiplyScalar(r * 6);

    this.glow.color.set(gift.glow || 0xffd49a);
    this.glow.position.set(0, r * 0.45, r * 1.9);
    this.glow.distance = r * 9;
    this.glow.intensity = ORN_LIGHT * (1 + ((gift.rarity || 1) - 1) * 0.1);

    this.t = START_T;
    this.rot = 0;
    this.vel = AUTO_SPIN;
    this.dragging = false;
    this._dragId = -1;
    this.canvas.classList.remove('is-grabbing');
    this.pivot.rotation.y = 0;

    this._frameCamera();
    this.visible = true;
    this._draw();
    this._last = performance.now();
    if (!this._raf) this._raf = requestAnimationFrame((now) => this._loop(now));
    return true;
  }

  hide() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this.visible = false;
    this.dragging = false;
    this._dragId = -1;
    this.canvas?.classList.remove('is-grabbing');
    this._drop();
  }

  /* --------------------------------------------------------------- internals */

  _drop() {
    if (this.holder) this.pivot.remove(this.holder);
    this.holder = null;
    this.orn = null;
    this.gift = null;
  }

  _resize() {
    if (!this.renderer) return;
    const host = this.canvas.parentElement || this.canvas;
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || (w === this._w && h === this._h)) return;
    this._w = w;
    this._h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.sparkles.setProjection(h * this.pr, FOV);
    this._frameCamera();
  }

  /** Fit the whole bounding sphere inside the narrower of vertical / horizontal fov. */
  _frameCamera() {
    if (!this.camera || !this.camera.aspect) return;
    const r = this.radius;
    const vfov = THREE.MathUtils.degToRad(FOV);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const half = Math.min(vfov, hfov) / 2;
    const dist = (r / Math.sin(half)) * 1.06;
    this.camera.position.copy(CAM_DIR).multiplyScalar(dist);
    this.camera.near = Math.max(0.02, dist - r * 3);
    this.camera.far = dist + r * 6;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 0, 0);
  }

  _down(e) {
    if (!this.visible || !this.orn) return;
    this.dragging = true;
    this._dragId = e.pointerId;
    this._lastX = e.clientX;
    this.vel = 0;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
    this.canvas.classList.add('is-grabbing');
  }

  _move(e) {
    if (!this.dragging || e.pointerId !== this._dragId) return;
    const dx = e.clientX - this._lastX;
    this._lastX = e.clientX;
    const d = dx * DRAG_SPIN;
    this.rot += d;
    // Flick inertia: blend pointer speed, clamped so a fling stays readable.
    this.vel = Math.max(-9, Math.min(9, this.vel * 0.55 + d * 60 * 0.45));
  }

  _up(e) {
    if (!this.dragging) return;
    if (e && e.pointerId !== undefined && e.pointerId !== this._dragId) return;
    this.dragging = false;
    this._dragId = -1;
    this.canvas.classList.remove('is-grabbing');
  }

  _step(dt) {
    if (!this.dragging) {
      this.rot += this.vel * dt;
      // Ease the spin back to the gentle turntable speed after a drag / flick.
      this.vel += (AUTO_SPIN - this.vel) * Math.min(1, dt * 1.8);
    }
    this.t += dt;
    this.orn?.userData.tick?.(dt, this.t, this.env);
    this.sparkles.update(dt);
  }

  _draw() {
    if (!this.ok || !this.visible || !this.orn) return;
    this.pivot.rotation.y = this.rot;
    this.renderer.render(this.scene, this.camera);
  }

  _loop(now) {
    this._raf = 0;
    if (!this.visible) return;
    const dt = Math.min(0.05, Math.max(0, (now - this._last) / 1000));
    this._last = now;
    if (!document.hidden) {
      this._step(dt);
      this._draw();
    }
    this._raf = requestAnimationFrame((n) => this._loop(n));
  }
}
