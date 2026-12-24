// Stage: renderer, post-processing, camera rig, room lighting & table set.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SnowField, BokehField, Sparkles, Confetti, makeRadialTexture } from './effects.js';
import { buildOrnament, getGoldMaterial } from './ornaments.js';
import { DECOR_ORNAMENT_TEX } from './data.js';

export const MAT_TOP = 0.035;
const CAMERA_DIR = new THREE.Vector3(0, 0.34, 1).normalize();
const _v = new THREE.Vector3();
const _target = new THREE.Vector3();

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function starShape(points = 5, inner = 0.46) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 1 : inner;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export class Stage {
  constructor(canvas, assets, opts = {}) {
    this.canvas = canvas;
    this.assets = assets;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isCoarse = window.matchMedia('(pointer: coarse)').matches;
    this.fov = 30;

    // Renderer (may be created earlier by the bootstrap so it can be reused)
    const renderer =
      opts.renderer ||
      new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
      });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.isCoarse ? 1.75 : 2);
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(this.width, this.height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    // Scene & camera
    this.scene = new THREE.Scene();
    this.scene.environment = assets.hdri;
    this.scene.environmentIntensity = 0.8;
    this.scene.background = assets.hdri;
    this.scene.backgroundBlurriness = 0.42;
    this.scene.backgroundIntensity = 0.5;

    this.camera = new THREE.PerspectiveCamera(this.fov, this.width / this.height, 0.1, 60);
    this.camera.position.set(0, 4, 8);

    // Post-processing
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: this.isCoarse ? 2 : 4,
    });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.26, 0.62, 0.92);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Camera rig state
    this.mode = 'title';
    this.cam = { tx: 0, ty: 1.15, dist: 8.5, inited: false };
    this.pointer = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.time = 0;
    this.shakeAmp = 0;

    // Lights
    this._buildLights();
    // Set
    this._buildTable();
    this._buildMat();
    this._buildDecor();
    this.glowTex = makeRadialTexture(128);
    this._buildFairyLights();
    // Effects
    this.snow = new SnowField(this.scene, { count: 220 });
    this.bokeh = new BokehField(this.scene, { count: 11 });
    this.sparkles = new Sparkles(this.scene, { max: 420 });
    this.confetti = new Confetti(this.scene, { max: 260 });
    this.sparkles.setProjection(this.height * this.pixelRatio, this.fov);

    this._computeView('title');
    this._applyCamera(0.0001, true);

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 180));
  }

  /* ------------------------------------------------------------------ lights */

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xcfdcff, 0x3a2317, 0.38);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe2b8, 1.62);
    key.position.set(-4.2, 7.6, 5.2);
    key.target.position.set(0, 0.7, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4.6;
    key.shadow.camera.right = 4.6;
    key.shadow.camera.top = 5.0;
    key.shadow.camera.bottom = -3.2;
    key.shadow.camera.near = 1.5;
    key.shadow.camera.far = 22;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.022;
    key.shadow.radius = 3.5;
    this.scene.add(key, key.target);
    this.keyLight = key;

    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.05);
    rim.position.set(4.6, 4.4, -5.2);
    rim.target.position.set(0, 1.0, 0);
    this.scene.add(rim, rim.target);
    this.rimLight = rim;

    const front = new THREE.DirectionalLight(0xffc38a, 0.3);
    front.position.set(2.5, 2.2, 6.0);
    front.target.position.set(0, 1.0, 0);
    this.scene.add(front, front.target);
    this.frontLight = front;

    // Warm decorative pool light (used when an ornament is revealed)
    this.ornamentLight = new THREE.PointLight(0xffd49a, 0, 7.0, 2);
    this.ornamentLight.position.set(0, 2.6, 0.9);
    this.scene.add(this.ornamentLight);
  }

  /* ------------------------------------------------------------------- table */

  _buildTable() {
    const m = this.assets.materials;
    const woodMat = new THREE.MeshStandardMaterial({
      map: m.woodColor,
      normalMap: m.woodNormal,
      roughnessMap: m.woodRough,
      roughness: 1.0,
      metalness: 0.0,
      color: 0xcdbfb2,
      envMapIntensity: 0.6,
    });
    const table = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 10.5), woodMat);
    table.position.set(0, -0.2, -1.35); // top surface at y = 0
    table.receiveShadow = true;
    this.scene.add(table);
    this.table = table;
  }

  _buildMat() {
    const m = this.assets.materials;
    const velvetMat = new THREE.MeshPhysicalMaterial({
      map: m.velvetColor,
      normalMap: m.velvetNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: m.velvetRough,
      roughness: 1.0,
      metalness: 0.0,
      color: 0xcfa8ae,
      sheen: 0.6,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xa62a3a),
      envMapIntensity: 0.35,
    });
    const shape = roundedRectShape(6.6, 4.7, 0.42);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 6,
    });
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.Mesh(geo, velvetMat);
    mat.position.set(0, 0.006, -0.55);
    mat.receiveShadow = true;
    mat.castShadow = false;
    this.scene.add(mat);
    this.matMesh = mat;

    // A few gold star sequins scattered like confetti on the velvet
    const gold = getGoldMaterial();
    const starGeo = new THREE.ShapeGeometry(starShape(5, 0.46));
    const spots = [
      [-1.55, 0.55, 0.34, 0.075],
      [1.52, 0.72, 1.2, 0.09],
      [-1.25, -0.42, -0.4, 0.06],
      [2.62, 0.42, 0.7, 0.07],
      [-2.78, 0.12, 1.9, 0.065],
      [0.98, 1.36, 2.2, 0.07],
      [-0.42, 1.48, -0.9, 0.055],
      [2.1, -1.75, 0.2, 0.06],
      [-2.15, 1.42, 2.8, 0.055],
    ];
    const starMat = gold.clone();
    starMat.side = THREE.DoubleSide;
    starMat.roughness = 0.28;
    for (const [x, z, rot, sc] of spots) {
      const star = new THREE.Mesh(starGeo, starMat);
      star.rotation.x = -Math.PI / 2;
      star.rotation.z = rot;
      star.position.set(x, MAT_TOP + 0.003, z - 0.55 + 0.55);
      star.scale.setScalar(sc);
      star.castShadow = false;
      star.receiveShadow = true;
      this.scene.add(star);
    }
  }

  _buildDecor() {
    const defs = [
      { tex: DECOR_ORNAMENT_TEX[0], x: -1.95, z: -0.62, scale: 0.64, rotY: 1.4 },
      { tex: DECOR_ORNAMENT_TEX[1], x: 1.88, z: -0.28, scale: 0.76, rotY: 2.3 },
      { tex: DECOR_ORNAMENT_TEX[2], x: 2.5, z: -1.22, scale: 0.5, rotY: 0.9 },
      { tex: DECOR_ORNAMENT_TEX[0], x: -2.62, z: -1.28, scale: 0.46, rotY: 2.9 },
    ];
    this.decor = [];
    for (const d of defs) {
      const g = buildOrnament({ tex: d.tex, rotY: d.rotY }, this.assets);
      const r = 0.36 * d.scale;
      g.position.set(d.x, MAT_TOP + r + 0.002, d.z);
      g.scale.setScalar(d.scale);
      g.rotation.y = (d.rotY % 1) * 0.6 - 0.3;
      this.scene.add(g);
      this.decor.push(g);
    }
  }

  _buildFairyLights() {
    const pts = [
      [-3.08, MAT_TOP + 0.02, -1.55],
      [-2.45, MAT_TOP + 0.014, -2.0],
      [-1.65, MAT_TOP + 0.02, -1.62],
      [-0.78, MAT_TOP + 0.014, -2.06],
      [0.12, MAT_TOP + 0.02, -1.66],
      [1.02, MAT_TOP + 0.014, -2.08],
      [1.92, MAT_TOP + 0.02, -1.64],
      [2.62, MAT_TOP + 0.014, -2.0],
      [3.08, MAT_TOP + 0.02, -1.48],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z - 0.55));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.55);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x1f3a2a, roughness: 0.55, metalness: 0.25 });
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.011, 6, false), wireMat);
    wire.castShadow = false;
    this.scene.add(wire);

    const bulbGeo = new THREE.SphereGeometry(0.046, 16, 12);
    bulbGeo.scale(1, 1.12, 1);
    const palette = [
      [3.5, 2.25, 1.05], // warm white
      [3.4, 1.55, 0.52], // amber
      [3.2, 0.55, 0.5], // berry red
      [0.65, 2.2, 0.92], // pine green
    ];
    const spriteColors = ['#ffd593', '#ffb266', '#ff7a6a', '#8fe3a6'];
    const count = 19;
    this.bulbs = [];
    const capTips = new THREE.MeshStandardMaterial({ color: 0x2a4a36, roughness: 0.5, metalness: 0.4 });
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      const ci = i % 5 === 2 ? 2 : i % 5 === 4 ? 3 : i % 2;
      const hdr = palette[ci];
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(hdr[0], hdr[1], hdr[2]) });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(p.x, p.y + 0.03 + (i % 2) * 0.008, p.z + 0.015);
      bulb.castShadow = false;
      this.scene.add(bulb);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.035, 8), capTips);
      cap.position.set(p.x, bulb.position.y + 0.055, p.z + 0.01);
      this.scene.add(cap);

      const smat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: spriteColors[ci],
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glow = new THREE.Sprite(smat);
      glow.position.copy(bulb.position);
      glow.scale.setScalar(0.52 + (i % 3) * 0.06);
      glow.renderOrder = 3;
      this.scene.add(glow);
      this.bulbs.push({
        glow,
        phase: Math.random() * Math.PI * 2,
        baseOpacity: 0.42 + Math.random() * 0.18,
        baseScale: glow.scale.x,
      });
    }
  }

  /* -------------------------------------------------------------- camera rig */

  _computeView(mode) {
    const aspect = this.width / this.height;
    const portrait = aspect < 0.85;
    const wide = aspect > 1.15;
    const short = this.height < 520 && aspect > 1.4;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(this.fov / 2));
    let fitW;
    let fitH;
    let tx = 0;
    let ty = 1.2;
    switch (mode) {
      case 'title':
        fitW = portrait ? 1.42 : 2.0;
        fitH = portrait ? 1.92 : 2.05;
        tx = wide ? -1.02 : 0;
        ty = portrait ? 1.16 : 1.16;
        break;
      case 'reveal':
        fitW = portrait ? 1.5 : 2.02;
        fitH = portrait ? 1.98 : 2.12;
        tx = 0;
        ty = portrait ? 1.7 : 1.74;
        break;
      case 'summary':
        fitW = portrait ? 1.5 : 2.02;
        fitH = portrait ? 1.98 : 2.12;
        tx = 0;
        ty = portrait ? 1.5 : 1.52;
        break;
      case 'play':
      default:
        fitW = short ? 2.2 : portrait ? 1.42 : 1.95;
        fitH = short ? 2.55 : portrait ? 1.9 : 2.06;
        tx = 0;
        ty = short ? 1.5 : portrait ? 1.24 : 1.22;
        break;
    }
    const dist = Math.max(fitH / tanHalf, fitW / (tanHalf * aspect));
    this.mode = mode;
    this.viewTarget = { tx, ty, dist };
    if (!this.cam.inited) {
      this.cam.tx = tx;
      this.cam.ty = ty;
      this.cam.dist = dist;
      this.cam.inited = true;
    }
  }

  setViewMode(mode) {
    if (mode === this.mode) return;
    this._computeView(mode);
  }

  setPointer(nx, ny) {
    this.pointer.x = nx;
    this.pointer.y = ny;
  }

  shake(strength = 1) {
    this.shakeAmp = Math.max(this.shakeAmp, 0.16 * strength);
  }

  _applyCamera(dt, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.3);
    this.cam.tx += (this.viewTarget.tx - this.cam.tx) * k;
    this.cam.ty += (this.viewTarget.ty - this.cam.ty) * k;
    this.cam.dist += (this.viewTarget.dist - this.cam.dist) * k;

    const pk = snap ? 1 : 1 - Math.exp(-dt * 3.0);
    this.pointerSmooth.x += (this.pointer.x - this.pointerSmooth.x) * pk;
    this.pointerSmooth.y += (this.pointer.y - this.pointerSmooth.y) * pk;

    const t = this.time;
    const px = this.pointerSmooth.x;
    const py = this.pointerSmooth.y;
    _target.set(this.cam.tx, this.cam.ty, 0);
    _v.copy(_target).addScaledVector(CAMERA_DIR, this.cam.dist);
    _v.x += px * 0.42 + Math.sin(t * 0.23) * 0.045;
    _v.y += py * 0.22 + Math.sin(t * 0.37) * 0.03;
    _v.z += Math.cos(t * 0.23) * 0.035;

    if (this.shakeAmp > 0.0005) {
      _v.x += (Math.random() - 0.5) * this.shakeAmp;
      _v.y += (Math.random() - 0.5) * this.shakeAmp;
      _v.z += (Math.random() - 0.5) * this.shakeAmp * 0.5;
    }
    this.camera.position.copy(_v);
    this.camera.lookAt(_target.x - px * 0.035, _target.y - py * 0.02, _target.z);
    if (this.shakeAmp > 0.0005) {
      this.camera.rotation.z += (Math.random() - 0.5) * this.shakeAmp * 0.09;
    }
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.isCoarse ? 1.75 : 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.sparkles.setProjection(this.height * this.pixelRatio, this.fov);
    this._computeView(this.mode);
  }

  project(v3) {
    _v.copy(v3).project(this.camera);
    return {
      x: (_v.x * 0.5 + 0.5) * this.width,
      y: (-_v.y * 0.5 + 0.5) * this.height,
      visible: _v.z > -1 && _v.z < 1,
    };
  }

  /* ------------------------------------------------------------------ update */

  update(dt, t) {
    this.time = t;
    this.shakeAmp *= Math.exp(-dt * 6.5);
    this._applyCamera(dt);

    this.snow.update(dt, t);
    this.bokeh.update(dt, t);
    this.sparkles.update(dt);
    this.confetti.update(dt, t);

    for (const b of this.bulbs) {
      const flick = 0.74 + 0.2 * Math.sin(t * 2.1 + b.phase) + 0.06 * Math.sin(t * 6.7 + b.phase * 3.1);
      b.glow.material.opacity = b.baseOpacity * flick;
      b.glow.scale.setScalar(b.baseScale * (0.92 + 0.12 * flick));
    }

    // gentle breathing of the ornament point light
    if (this.ornamentLight.intensity > 0.01) {
      this.ornamentLight.intensity *= 1; // controlled by game; just keep
    }
  }

  render() {
    this.composer.render();
  }
}
