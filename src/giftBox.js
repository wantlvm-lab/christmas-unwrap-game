// The hero gift box: wrapping-paper tearing (real-time mask shader), satin
// ribbon bow + rings, lid pop and paper scraps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createBow, createRings } from './ribbon.js';
import { GAME_CONFIG, RIBBON_STYLES, WRAP_DESIGNS } from './data.js';
import { MAT_TOP } from './scene.js';
import { clamp, easeOutCubic, smoothstep } from './utils.js';

export const PW = 1.96;
export const PD = 1.96;
export const PH = 1.56;
export const BASE_Y = 0.037;

const MASK_SIZE = 512;
const GRID = 24;
const MAX_SCRAPS = 84;
const BRUSH = GAME_CONFIG.BRUSH_RADIUS;
const THRESHOLD = GAME_CONFIG.BURST_THRESHOLD;

const TILE_H = 2.3;
const TILE_W = TILE_H * 0.7;
const U_REP = PW / TILE_W;
const V_SIDE = PH / TILE_H;
const V_TOP = PD / TILE_H;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e1 = new THREE.Euler();
const _m1 = new THREE.Matrix4();
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const NOISE_GLSL = /* glsl */ `
float unp_hash( vec2 p ) {
  p = fract( p * vec2( 123.34, 456.21 ) );
  p += dot( p, p + 45.32 );
  return fract( p.x * p.y );
}
float unp_noise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = unp_hash( i );
  float b = unp_hash( i + vec2( 1.0, 0.0 ) );
  float c = unp_hash( i + vec2( 0.0, 1.0 ) );
  float d = unp_hash( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}
float unp_fbm( vec2 p ) {
  return 0.58 * unp_noise( p ) + 0.29 * unp_noise( p * 2.3 + 11.7 ) + 0.13 * unp_noise( p * 5.1 + 3.3 );
}
`;

const MAP_FRAGMENT_GLSL = /* glsl */ `
  float unpMask = texture2D( uMask, vMaskUv ).a;
  vec2 unpNuv = vMaskUv * uNoiseScale;
  float unpN1 = unp_fbm( unpNuv );
  float unpN2 = unp_fbm( unpNuv * 2.35 + 13.7 );
  float unpField = unpMask + ( unpN1 - 0.5 ) * 0.46 + ( unpN2 - 0.5 ) * 0.24;
  if ( unpField < 0.5 ) discard;
  vec4 sampledDiffuseColor = texture2D( map, vMaskUv * uMapRepeat );
  diffuseColor *= sampledDiffuseColor;
  float unpRim = ( 1.0 - smoothstep( 0.5, 0.9, unpField ) ) * ( 1.0 - smoothstep( 0.62, 0.9, unpMask ) );
  float unpFiber = 0.62 + 0.38 * unp_noise( unpNuv * 3.7 );
  float unpWhite = clamp( unpRim * unpFiber * 1.22, 0.0, 0.95 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uEdgeColor * 1.04, unpWhite );
`;

function roundedRectPath(w, h, r) {
  const p = new THREE.Path();
  const x = -w / 2;
  const y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x + w, y + h - r);
  p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + h);
  p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x, y + r);
  p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  p.closePath();
  return p;
}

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
  s.closePath();
  return s;
}

function ringShape(outerW, outerR, thickness) {
  const s = roundedRectShape(outerW, outerW, outerR);
  const iw = outerW - thickness * 2;
  const ir = Math.max(0.01, outerR - thickness * 0.7);
  s.holes.push(roundedRectPath(iw, iw, ir));
  return s;
}

function starSealShape(points = 8, outerR = 0.17, innerR = 0.068) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export class GiftBox {
  constructor(stage, assets, fx) {
    this.stage = stage;
    this.assets = assets;
    this.fx = fx;
    this.scene = stage.scene;
    this.matMaps = assets.materials;

    // Callbacks assigned by the game
    this.onTearProgress = null;
    this.onPaperCleared = null;
    this.onLidOpened = null;
    this.onBurst = null;
    this.onUntieReady = null;
    this.onEntered = null;

    this.root = new THREE.Group();
    this.root.position.set(0, BASE_Y, 0);
    this.scene.add(this.root);

    this.phase = 'idle';
    this.hoverK = 0;
    this.bowHover = false;
    this.ribbonPull = 0;
    this.ribbonPullVis = 0;
    this.ribbonPullDir = new THREE.Vector2(1, 0);
    this.ribbonTug = 0;

    this.lidHover = false;
    this.lidHoverK = 0;
    this.lidLift = 0;
    this.lidLiftVis = 0;
    this.lidTiltX = 0;
    this.lidTiltVis = 0;
    this.lidRevealPulse = 0;

    this.design = WRAP_DESIGNS[0];
    this.ribbonKey = 'red';

    // Shared materials
    this.satinMats = {};
    for (const key of Object.keys(RIBBON_STYLES)) {
      const st = RIBBON_STYLES[key];
      this.satinMats[key] = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(st.color),
        roughness: st.roughness,
        metalness: st.metalness,
        roughnessMap: this.matMaps.satinRough,
        normalMap: this.matMaps.satinNormal,
        normalScale: new THREE.Vector2(0.5, 0.5),
        sheen: 1.0,
        sheenRoughness: 0.32,
        sheenColor: new THREE.Color(st.sheenColor),
        clearcoat: 0.32,
        clearcoatRoughness: 0.32,
        envMapIntensity: 1.05,
        side: THREE.DoubleSide,
      });
    }
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xdfa94f,
      metalness: 1.0,
      roughness: 0.24,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });

    this._buildInner();
    this._buildLid();
    this._buildPaper();
    this._buildBow();
    this._buildScraps();

    this._flyingParts = [];
    this._scrapCursor = 0;
    this.stroke = { active: false, last: null, travel: 0, scrapAcc: 0 };
    this.lidAnim = null;
    this.untieTimer = 0;
    this.untieReady = false;
    this.entranceT = 0;

    this.setDesign(WRAP_DESIGNS[0].id, WRAP_DESIGNS[0].ribbon);
    this.reset(WRAP_DESIGNS[0].id, WRAP_DESIGNS[0].ribbon);
    this.phase = 'idle';
  }

  /* ------------------------------------------------------------------ build */

  _buildInner() {
    const m = this.matMaps;
    const linerMat = new THREE.MeshStandardMaterial({
      map: m.linerColor,
      normalMap: m.linerNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: m.linerRough,
      roughness: 1.0,
      metalness: 0.0,
      color: 0xe0d0b2,
      envMapIntensity: 0.5,
    });
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.22, 1.8, 5, 0.03), linerMat);
    body.position.set(0, 0.61, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.root.add(body);
    this.body = body;

    const velvetMat = new THREE.MeshPhysicalMaterial({
      map: m.velvetColor,
      normalMap: m.velvetNormal,
      roughness: 0.92,
      metalness: 0.0,
      color: 0x2a070e,
      sheen: 0.55,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0x6e1822),
      envMapIntensity: 0.18,
    });
    const opening = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.74), velvetMat);
    opening.rotation.x = -Math.PI / 2;
    opening.position.set(0, 1.226, 0);
    opening.receiveShadow = true;
    this.root.add(opening);
    this.opening = opening;

    const rimGeo = new THREE.ExtrudeGeometry(ringShape(1.8, 0.07, 0.1), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 5,
    });
    rimGeo.rotateX(-Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, this.goldMat);
    rim.position.y = 1.185;
    rim.castShadow = true;
    rim.receiveShadow = true;
    this.root.add(rim);
    this.rim = rim;

    // Warm golden mystery glow inside the box opening, revealed as the lid opens
    const innerGlowMat = new THREE.MeshBasicMaterial({
      map: this.stage.glowTex || null,
      color: new THREE.Color(0xffbd59),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.68), innerGlowMat);
    innerGlow.rotation.x = -Math.PI / 2;
    innerGlow.position.set(0, 1.238, 0);
    innerGlow.visible = false;
    innerGlow.renderOrder = 2;
    this.root.add(innerGlow);
    this.innerGlow = innerGlow;
  }

  _buildLid() {
    const m = this.matMaps;
    const lidMat = new THREE.MeshStandardMaterial({
      map: m.linerColor,
      normalMap: m.linerNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: m.linerRough,
      roughness: 1.0,
      metalness: 0.0,
      color: 0xe4d3b3,
      envMapIntensity: 0.55,
    });

    const lid = new THREE.Group();
    lid.position.set(0, 1.36, 0);

    const slab = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.08, 1.9, 5, 0.032), lidMat);
    slab.position.y = 0.14;
    slab.castShadow = true;
    slab.receiveShadow = true;
    lid.add(slab);

    const skirtGeo = new THREE.ExtrudeGeometry(ringShape(1.9, 0.085, 0.068), {
      depth: 0.27,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 5,
    });
    skirtGeo.rotateX(-Math.PI / 2);
    const skirt = new THREE.Mesh(skirtGeo, lidMat);
    skirt.position.y = -0.17;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    lid.add(skirt);

    const trimGeo = new THREE.ExtrudeGeometry(ringShape(1.918, 0.09, 0.045), {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 5,
    });
    trimGeo.rotateX(-Math.PI / 2);
    const trim = new THREE.Mesh(trimGeo, this.goldMat);
    trim.position.y = -0.183;
    trim.castShadow = true;
    trim.receiveShadow = true;
    lid.add(trim);

    // Subtle luxury gold inlay border + Christmas star seal flush on top of the lid
    // (box-space max y = 1.36 + 0.179 + 0.005 = 1.544, safely beneath PH = 1.56 paper).
    const inlayGeo = new THREE.ExtrudeGeometry(ringShape(1.56, 0.055, 0.026), {
      depth: 0.005,
      bevelEnabled: false,
      curveSegments: 5,
    });
    inlayGeo.rotateX(-Math.PI / 2);
    const inlay = new THREE.Mesh(inlayGeo, this.goldMat);
    inlay.position.y = 0.178;
    inlay.receiveShadow = true;
    lid.add(inlay);

    const sealGeo = new THREE.ExtrudeGeometry(starSealShape(8, 0.18, 0.072), {
      depth: 0.005,
      bevelEnabled: false,
    });
    sealGeo.rotateX(-Math.PI / 2);
    const seal = new THREE.Mesh(sealGeo, this.goldMat);
    seal.position.y = 0.179;
    seal.receiveShadow = true;
    lid.add(seal);

    this.root.add(lid);
    this.lid = lid;
    this._lidHitTargets = [this.lid, this.body];
    this.lidHome = { pos: new THREE.Vector3(0, 1.36, 0), quat: new THREE.Quaternion() };
    this.lidRest = {
      pos: new THREE.Vector3(1.9, 0.192, -0.72),
      quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.56, 0)),
    };
  }

  _buildPaper() {
    this.faces = [];
    const defs = [
      { id: 'front', w: PW, h: PH, pos: [0, PH / 2, PD / 2], rot: [0, 0, 0], repeat: [U_REP, V_SIDE] },
      { id: 'right', w: PD, h: PH, pos: [PW / 2, PH / 2, 0], rot: [0, Math.PI / 2, 0], repeat: [U_REP, V_SIDE] },
      { id: 'back', w: PW, h: PH, pos: [0, PH / 2, -PD / 2], rot: [0, Math.PI, 0], repeat: [U_REP, V_SIDE] },
      { id: 'left', w: PD, h: PH, pos: [-PW / 2, PH / 2, 0], rot: [0, -Math.PI / 2, 0], repeat: [U_REP, V_SIDE] },
      { id: 'top', w: PW, h: PD, pos: [0, PH, 0], rot: [-Math.PI / 2, 0, 0], repeat: [U_REP, V_TOP] },
    ];

    let totalArea = 0;
    for (const d of defs) {
      totalArea += d.w * d.h;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = MASK_SIZE;
      const ctx = canvas.getContext('2d');
      // Mask = paper still covering the box: opaque white everywhere, torn
      // away with 'destination-out' brush stamps.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
      const maskTex = new THREE.CanvasTexture(canvas);
      maskTex.colorSpace = THREE.NoColorSpace;
      maskTex.wrapS = maskTex.wrapT = THREE.ClampToEdgeWrapping;
      maskTex.minFilter = THREE.LinearFilter;
      maskTex.magFilter = THREE.LinearFilter;
      maskTex.generateMipmaps = false;

      const uniforms = {
        uMask: { value: maskTex },
        uMapRepeat: { value: new THREE.Vector2(d.repeat[0], d.repeat[1]) },
        uEdgeColor: { value: new THREE.Color('#f1e8d4') },
        uNoiseScale: { value: new THREE.Vector2(d.id === 'top' ? 46 : 44, d.id === 'top' ? 46 : 36) },
      };

      const mat = new THREE.MeshPhysicalMaterial({
        map: this.assets.wrap[this.design.id],
        normalMap: this.matMaps.paperCreaseNormal,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: this.matMaps.paperCreaseRough,
        roughness: 1.0,
        metalness: 0.0,
        clearcoat: 0.12,
        clearcoatRoughness: 0.5,
        sheen: 0.12,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color(0xffffff),
        envMapIntensity: 0.5,
      });
      mat.userData.uniforms = uniforms;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uMask = uniforms.uMask;
        shader.uniforms.uMapRepeat = uniforms.uMapRepeat;
        shader.uniforms.uEdgeColor = uniforms.uEdgeColor;
        shader.uniforms.uNoiseScale = uniforms.uNoiseScale;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vMaskUv;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvMaskUv = uv;');
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>\nuniform sampler2D uMask;\nuniform vec2 uMapRepeat;\nuniform vec2 uNoiseScale;\nuniform vec3 uEdgeColor;\nvarying vec2 vMaskUv;\n${NOISE_GLSL}`,
          )
          .replace('#include <map_fragment>', MAP_FRAGMENT_GLSL);
      };
      mat.customProgramCacheKey = () => 'gift-tear-paper-v1';

      const geo = new THREE.PlaneGeometry(d.w, d.h, 1, 1);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(d.pos[0], d.pos[1], d.pos[2]);
      mesh.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mesh.updateMatrixWorld(true);
      this.root.add(mesh);

      this.faces.push({
        id: d.id,
        w: d.w,
        h: d.h,
        repeat: d.repeat,
        mesh,
        mat,
        canvas,
        ctx,
        tex: maskTex,
        uniforms,
        grid: new Uint8Array(GRID * GRID),
        covered: 0,
      });
    }
    this.totalArea = totalArea;
    this.faceById = Object.fromEntries(this.faces.map((f) => [f.id, f]));
    this._lastNotified = -1;
  }

  _buildBow() {
    this.bowGroup = new THREE.Group();
    this.bowGroup.position.set(0, PH + 0.026, 0);
    this.root.add(this.bowGroup);

    this.bow = createBow(this.satinMats.red);
    this.bowGroup.add(this.bow.group);

    this.rings = createRings(this.satinMats.red, { PW, PD, PH, offset: 0.016, width: 0.2 });
    for (const r of this.rings) this.root.add(r);

    // Remember home transforms so untied/pulled parts can be put back cleanly
    this.partHomes = [...this.bow.parts, ...this.rings].map((obj) => ({
      obj,
      parent: obj.parent,
      position: obj.position.clone(),
      quaternion: obj.quaternion.clone(),
      scale: obj.scale.clone(),
    }));
    this._partHomeMap = new Map(this.partHomes.map((h) => [h.obj, h]));
    this._ribbonHitTargets = [...this.bow.parts, ...this.rings];
  }

  _buildScraps() {
    const baseGeo = new THREE.PlaneGeometry(1, 1, 4, 3);
    const bp = baseGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i);
      const y = bp.getY(i);
      bp.setZ(i, 0.14 * (x * x * 2.3 + y * y * 0.9 - 0.55) + 0.07 * x * y);
    }
    baseGeo.computeVertexNormals();

    this.scrapMat = new THREE.MeshStandardMaterial({
      map: this.assets.wrap[this.design.id],
      normalMap: this.matMaps.paperCreaseNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.6,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.8,
    });

    this.scraps = [];
    for (let i = 0; i < MAX_SCRAPS; i++) {
      const geo = baseGeo.clone();
      const mesh = new THREE.Mesh(geo, this.scrapMat);
      mesh.visible = false;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.scraps.push({
        mesh,
        geo,
        uvAttr: geo.attributes.uv,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        quat: new THREE.Quaternion(),
        axis: new THREE.Vector3(1, 0, 0),
        flatQuat: new THREE.Quaternion(),
        spin: 0,
        age: 0,
        life: 0,
        sx: 1,
        sy: 1,
        settled: false,
        settleT: 0,
        phase: 0,
        flutter: 0,
        floorY: MAT_TOP + 0.008,
      });
    }
  }

  /* ---------------------------------------------------------------- design */

  setDesign(designId, ribbonKey) {
    const design = WRAP_DESIGNS.find((d) => d.id === designId) || WRAP_DESIGNS[0];
    this.design = design;
    this.ribbonKey = ribbonKey || design.ribbon;
    const tex = this.assets.wrap[design.id];
    const edge = new THREE.Color(design.edge);

    for (const f of this.faces) {
      f.mat.map = tex;
      f.mat.needsUpdate = true;
      f.uniforms.uEdgeColor.value.copy(edge);
      f.uniforms.uMapRepeat.value.set(f.repeat[0], f.repeat[1]);
    }
    if (this.scrapMat) {
      this.scrapMat.map = tex;
      this.scrapMat.needsUpdate = true;
      this.scrapMat.normalMap = this.matMaps.paperCreaseNormal;
    }
    const mat = this.satinMats[this.ribbonKey] || this.satinMats.red;
    for (const part of this.bow.parts) part.material = mat;
    for (const ring of this.rings) ring.material = mat;
  }

  _restoreParts() {
    for (const h of this.partHomes) {
      if (h.obj.parent !== h.parent) h.parent.add(h.obj);
      h.obj.position.copy(h.position);
      h.obj.quaternion.copy(h.quaternion);
      h.obj.scale.copy(h.scale);
      h.obj.visible = true;
    }
    this._flyingParts = [];
    this.bowGroup.position.set(0, PH + 0.026, 0);
    this.bowGroup.rotation.set(0, 0, 0);
    this.bowGroup.scale.setScalar(1);
  }

  reset(designId, ribbonKey) {
    this.setDesign(designId, ribbonKey || this.design.ribbon);

    // Restore masks to fully intact paper
    for (const f of this.faces) {
      f.ctx.globalCompositeOperation = 'source-over';
      f.ctx.fillStyle = '#ffffff';
      f.ctx.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
      f.tex.needsUpdate = true;
      f.grid.fill(0);
      f.covered = 0;
      f.mesh.visible = true;
    }
    this._lastNotified = -1;
    this.stroke.active = false;
    this.stroke.last = null;
    this.stroke.travel = 0;
    this.stroke.scrapAcc = 0;

    // Reset bow & rings
    this._restoreParts();
    this.bowHover = false;
    this.hoverK = 0;
    this.ribbonPull = 0;
    this.ribbonPullVis = 0;
    this.ribbonPullDir.set(1, 0);
    this.ribbonTug = 0;

    // Reset lid & inner glow
    this.lidAnim = null;
    this.lidHover = false;
    this.lidHoverK = 0;
    this.lidLift = 0;
    this.lidLiftVis = 0;
    this.lidTiltX = 0;
    this.lidTiltVis = 0;
    this.lidRevealPulse = 0;
    this.lid.visible = true;
    this.lid.position.copy(this.lidHome.pos);
    this.lid.quaternion.copy(this.lidHome.quat);
    this.lid.scale.setScalar(1);
    if (this.innerGlow) {
      this.innerGlow.visible = false;
      this.innerGlow.material.opacity = 0;
    }

    // Reset root transform & entrance
    this.root.position.set(0, BASE_Y, 0);
    this.root.rotation.set(0, 0, 0);
    this.root.scale.setScalar(1);
    this.entranceT = 0;

    // Hide scraps
    for (const s of this.scraps) {
      s.active = false;
      s.mesh.visible = false;
    }
    this._scrapCursor = 0;

    this.untieTimer = 0;
    this.untieReady = false;
    this.phase = 'idle';
    this.progress = 0;
  }

  /* --------------------------------------------------------------- entrance */

  appear() {
    this.phase = 'entering';
    this.entranceT = 0;
    this.root.position.set(0, BASE_Y + 0.26, 0);
    this.root.scale.setScalar(0.72);
  }

  /* ------------------------------------------------------------- bow / hover */

  getBowCenter(out) {
    // World-space centre of the bow (ellipsoid hit volume)
    this.bowGroup.updateWorldMatrix(true, false);
    return out.set(0, 0.075, 0.03).applyMatrix4(this.bowGroup.matrixWorld);
  }

  hitBow(raycaster) {
    if (this.phase !== 'ready') return false;
    this.getBowCenter(_v1);
    const ray = raycaster.ray;
    _v2.subVectors(_v1, ray.origin);
    const t = _v2.dot(ray.direction);
    if (t >= 0) {
      ray.at(t, _v3).sub(_v1);
      const ax = _v3.x / 0.95;
      const ay = _v3.y / 0.42;
      const az = _v3.z / 0.56;
      if (ax * ax + ay * ay + az * az <= 1.0) return true;
    }
    return raycaster.intersectObjects(this._ribbonHitTargets, false).length > 0;
  }

  /** Generous hit test for starting a swipe to pull open the ribbon. */
  hitRibbon(raycaster) {
    if (this.phase !== 'ready') return false;
    if (this.hitBow(raycaster)) return true;
    return this.pickPaper(raycaster) !== null;
  }

  setBowHover(h) {
    this.bowHover = !!h;
  }

  setRibbonPull(progress, dirX = 1, dirY = 0) {
    this.ribbonPull = clamp(progress, 0, 1);
    const len = Math.hypot(dirX, dirY);
    if (len > 0.001) {
      const nx = dirX / len;
      const ny = dirY / len;
      this.ribbonPullDir.x += (nx - this.ribbonPullDir.x) * 0.35;
      this.ribbonPullDir.y += (ny - this.ribbonPullDir.y) * 0.35;
      if (this.ribbonPullDir.lengthSq() > 1e-4) this.ribbonPullDir.normalize();
    }
  }

  nudgeRibbon() {
    this.ribbonTug = 1.0;
  }

  /** Returns the world position of the bow knot for cues/FX. */
  getBowKnotWorld(out = new THREE.Vector3()) {
    this.bowGroup.updateWorldMatrix(true, false);
    return out.set(0, 0.09, 0.035).applyMatrix4(this.bowGroup.matrixWorld);
  }

  /** Returns the world position at the top centre of the box lid. */
  getLidTopWorld(out = new THREE.Vector3()) {
    this.lid.updateWorldMatrix(true, false);
    return out.set(0, 0.2, 0.1).applyMatrix4(this.lid.matrixWorld);
  }

  hitLid(raycaster) {
    if (this.phase !== 'lid') return false;
    return raycaster.intersectObjects(this._lidHitTargets, true).length > 0;
  }

  setLidHover(h) {
    this.lidHover = !!h;
  }

  setLidLift(progress, tiltX = 0) {
    this.lidLift = clamp(progress, 0, 1);
    this.lidTiltX = clamp(tiltX, -1, 1);
  }

  /* ------------------------------------------------------------------ untie */

  untie(pullDir = null) {
    if (this.phase !== 'ready') return;
    this.phase = 'untying';
    this.untieTimer = 0;
    this.untieReady = false;
    this.bowHover = false;

    const bx = pullDir ? clamp(pullDir.x, -1, 1) : this.ribbonPullDir.x;
    const by = pullDir ? clamp(-pullDir.y, -1, 1) : -this.ribbonPullDir.y;

    this.bowGroup.updateMatrixWorld(true);

    for (const part of this.bow.parts) {
      this.root.attach(part);
      const kind = part.userData.kind;
      const side = part.userData.side || 1;
      let vel;
      let spin;
      let axis;
      if (kind === 'loop') {
        vel = new THREE.Vector3(
          side * (2.1 + Math.random() * 1.2) + bx * 2.4,
          2.4 + Math.random() * 1.8 + Math.max(0, by) * 1.1 + (part.userData.index % 3) * 0.15,
          (Math.random() - 0.5) * 1.6 + 0.65,
        );
        spin = 5.5 + Math.random() * 4.5;
        axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      } else if (kind === 'knot') {
        vel = new THREE.Vector3(
          (Math.random() - 0.5) * 0.6 + bx * 2.2,
          3.4 + Math.random() * 0.7 + Math.max(0, by) * 0.9,
          1.45 + Math.random() * 0.55,
        );
        spin = 9;
        axis = new THREE.Vector3(0.6, 0.3, 0.8).normalize();
      } else {
        vel = new THREE.Vector3(
          side * (1.25 + Math.random() * 0.5) + bx * 2.8,
          2.1 + Math.random() * 0.8 + by * 0.8,
          2.4 + Math.random() * 0.7,
        );
        spin = 4.4 + Math.random() * 2.2;
        axis = new THREE.Vector3(side * 0.9, 0.2, 0.35).normalize();
      }
      this._addFlyingPart(part, vel, axis, spin, 0.92 + Math.random() * 0.24);
    }

    // Rings unroll outwards biased toward the swipe direction
    const ringDefs = [
      { vel: new THREE.Vector3(-4.8 + bx * 3.0, 2.9, 1.0), axis: new THREE.Vector3(0.15, 0.25, 1).normalize(), spin: 4.6 },
      { vel: new THREE.Vector3(1.2 + bx * 3.0, 3.3, 5.4), axis: new THREE.Vector3(1, 0.2, 0.1).normalize(), spin: 4.9 },
    ];
    this.rings.forEach((ring, i) => {
      this._addFlyingPart(ring, ringDefs[i].vel, ringDefs[i].axis, ringDefs[i].spin, 1.0);
    });
  }

  _addFlyingPart(obj, vel, axis, spin, life) {
    this._flyingParts.push({
      obj,
      vel,
      axis,
      spin,
      age: 0,
      life,
      baseScale: obj.scale.clone(),
    });
  }

  _updateFlyingParts(dt) {
    if (!this._flyingParts.length) return;
    const remaining = [];
    for (const p of this._flyingParts) {
      p.age += dt;
      if (p.age >= p.life) {
        p.obj.visible = false;
        continue;
      }
      p.vel.y -= 8.5 * dt;
      p.vel.multiplyScalar(Math.max(0, 1 - 0.45 * dt));
      p.obj.position.addScaledVector(p.vel, dt);
      _q1.setFromAxisAngle(p.axis, p.spin * dt);
      p.obj.quaternion.premultiply(_q1);
      const fade = 1 - smoothstep(p.life * 0.55, p.life, p.age);
      p.obj.scale.copy(p.baseScale).multiplyScalar(Math.max(0.001, fade));
      remaining.push(p);
    }
    this._flyingParts = remaining;
  }

  /* ------------------------------------------------------------- paper tear */

  pickPaper(raycaster) {
    const meshes = this.faces.map((f) => f.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    const h = hits[0];
    const face = this.faces.find((f) => f.mesh === h.object);
    if (!face) return null;
    return {
      face,
      u: clamp(h.uv.x, 0.012, 0.988),
      v: clamp(h.uv.y, 0.012, 0.988),
      point: h.point,
    };
  }

  get progressValue() {
    let covered = 0;
    for (const f of this.faces) covered += f.covered;
    return covered / this.totalArea;
  }

  _markGrid(face, xW, yW, r) {
    const cw = face.w / GRID;
    const ch = face.h / GRID;
    const off = GRID / 2 - 0.5;
    const i0 = Math.max(0, Math.floor((xW - r) / cw + off));
    const i1 = Math.min(GRID - 1, Math.ceil((xW + r) / cw + off));
    const j0 = Math.max(0, Math.floor((yW - r) / ch + off));
    const j1 = Math.min(GRID - 1, Math.ceil((yW + r) / ch + off));
    const r2 = r * r;
    const cellArea = cw * ch;
    let added = 0;
    for (let j = j0; j <= j1; j++) {
      const cy = ((j + 0.5) / GRID - 0.5) * face.h;
      for (let i = i0; i <= i1; i++) {
        const idx = j * GRID + i;
        if (face.grid[idx]) continue;
        const cx = ((i + 0.5) / GRID - 0.5) * face.w;
        const dx = cx - xW;
        const dy = cy - yW;
        if (dx * dx + dy * dy <= r2) {
          face.grid[idx] = 1;
          added++;
        }
      }
    }
    if (added) {
      face.covered += added * cellArea;
      return true;
    }
    return false;
  }

  _paint(face, u, v, { radius = BRUSH, jitter = true } = {}) {
    const canvas = face.canvas;
    const ctx = face.ctx;
    const px = u * MASK_SIZE;
    const py = (1 - v) * MASK_SIZE;
    const rx = (radius / face.w) * MASK_SIZE;
    const ry = (radius / face.h) * MASK_SIZE;

    ctx.globalCompositeOperation = 'destination-out';
    const blobs = jitter ? 3 + Math.floor(Math.random() * 2) : 2;
    for (let i = 0; i < blobs; i++) {
      const ox = jitter ? (Math.random() - 0.5) * rx * 0.55 : 0;
      const oy = jitter ? (Math.random() - 0.5) * ry * 0.55 : 0;
      const sc = 0.82 + Math.random() * 0.3;
      ctx.save();
      ctx.translate(px + ox, py + oy);
      ctx.rotate(jitter ? (Math.random() - 0.5) * 0.5 : 0);
      ctx.scale(rx * sc, ry * sc);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.62, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.82, 'rgba(0,0,0,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    face.tex.needsUpdate = true;

    // Progress tracking
    const xW = (u - 0.5) * face.w;
    const yW = (v - 0.5) * face.h;
    this._markGrid(face, xW, yW, radius * 0.88);

    const prog = this.progressValue;
    this.progress = prog;
    if (prog !== this._lastNotified) {
      this._lastNotified = prog;
      if (typeof this.onTearProgress === 'function') this.onTearProgress(prog);
    }
  }

  _checkBurst() {
    if (this.phase === 'tearing' && this.progressValue >= THRESHOLD) {
      this._shedPaper();
      return true;
    }
    return false;
  }

  beginStroke(raycaster) {
    if (this.phase !== 'tearing') return null;
    const hit = this.pickPaper(raycaster);
    if (!hit) {
      this.stroke.active = false;
      this.stroke.last = null;
      return null;
    }
    this.stroke.active = true;
    this.stroke.travel = 0;
    this.stroke.scrapAcc = 0;
    this._paint(hit.face, hit.u, hit.v, { radius: BRUSH * 0.97, jitter: true });
    this.stroke.last = {
      face: hit.face,
      u: hit.u,
      v: hit.v,
      xW: (hit.u - 0.5) * hit.face.w,
      yW: (hit.v - 0.5) * hit.face.h,
    };
    if (!this._checkBurst()) {
      // occasional scrap when the stroke starts on a fresh area
      this._maybeStrokeScrap(hit.face, hit.u, hit.v, 0.02);
    }
    return { ...hit, progress: this.progressValue };
  }

  strokeTo(raycaster) {
    if (this.phase !== 'tearing' || !this.stroke.active) return null;
    const hit = this.pickPaper(raycaster);
    if (!hit) {
      this.stroke.last = null;
      return null;
    }
    const last = this.stroke.last;
    let travel = 0;
    if (last && last.face === hit.face) {
      const x2 = (hit.u - 0.5) * hit.face.w;
      const y2 = (hit.v - 0.5) * hit.face.h;
      const dx = x2 - last.xW;
      const dy = y2 - last.yW;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0015) {
        const stepWorld = BRUSH * 0.3;
        const steps = Math.min(36, Math.max(1, Math.ceil(dist / stepWorld)));
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          const u = clamp(last.u + (hit.u - last.u) * k, 0.012, 0.988);
          const v = clamp(last.v + (hit.v - last.v) * k, 0.012, 0.988);
          this._paint(hit.face, u, v, { radius: BRUSH * 0.93, jitter: true });
          if (this.progressValue >= THRESHOLD) break;
        }
        travel = dist;
        this.stroke.travel += dist;
      }
      last.u = hit.u;
      last.v = hit.v;
      last.xW = x2;
      last.yW = y2;
    } else {
      this._paint(hit.face, hit.u, hit.v, { radius: BRUSH * 0.97, jitter: true });
      this.stroke.last = {
        face: hit.face,
        u: hit.u,
        v: hit.v,
        xW: (hit.u - 0.5) * hit.face.w,
        yW: (hit.v - 0.5) * hit.face.h,
      };
    }

    if (this._checkBurst()) {
      return { ...hit, progress: this.progressValue, burst: true };
    }

    if (travel > 0) {
      this._maybeStrokeScrap(hit.face, hit.u, hit.v, travel);
    }
    return { ...hit, progress: this.progressValue };
  }

  endStroke() {
    this.stroke.active = false;
    this.stroke.last = null;
  }

  _maybeStrokeScrap(face, u, v, travel) {
    this.stroke.scrapAcc += travel;
    if (this.stroke.scrapAcc < 0.62) return;
    this.stroke.scrapAcc = 0;
    // limit live tearing scraps
    let live = 0;
    for (const s of this.scraps) {
      if (s.active && s.age < 1.2) live++;
    }
    if (live > 26) return;
    this._spawnScrapFromFace(face, u, v, {
      size: 0.2 + Math.random() * 0.15,
      burst: false,
    });
  }

  /* ---------------------------------------------------------- paper shed & lid */

  _spawnBurstScraps() {
    for (const f of this.faces) f.mesh.visible = false;
    for (const f of this.faces) {
      const n = 5 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const u = 0.1 + Math.random() * 0.8;
        const v = 0.1 + Math.random() * 0.8;
        this._spawnScrapFromFace(f, u, v, {
          size: 0.3 + Math.random() * 0.32,
          burst: true,
        });
      }
    }
  }

  _shedPaper() {
    if (this.phase !== 'tearing') return;
    this.phase = 'lid';
    this.stroke.active = false;
    this.stroke.last = null;

    this._spawnBurstScraps();

    this.lidHover = false;
    this.lidHoverK = 0;
    this.lidLift = 0;
    this.lidLiftVis = 0;
    this.lidTiltX = 0;
    this.lidTiltVis = 0;
    this.lidRevealPulse = 1.0;
    if (this.innerGlow) {
      this.innerGlow.visible = true;
      this.innerGlow.material.opacity = 0.2;
    }

    if (typeof this.onPaperCleared === 'function') this.onPaperCleared();
  }

  openLid(velBias = null) {
    if (this.phase !== 'lid') return false;
    this.phase = 'burst';
    this.lidHover = false;
    this._startLidPop(velBias);
    if (typeof this.onLidOpened === 'function') this.onLidOpened();
    else if (typeof this.onBurst === 'function') this.onBurst();
    return true;
  }

  _allocScrap() {
    for (let i = 0; i < MAX_SCRAPS; i++) {
      const idx = (this._scrapCursor + i) % MAX_SCRAPS;
      if (!this.scraps[idx].active) {
        this._scrapCursor = (idx + 1) % MAX_SCRAPS;
        return this.scraps[idx];
      }
    }
    const idx = this._scrapCursor;
    this._scrapCursor = (idx + 1) % MAX_SCRAPS;
    return this.scraps[idx];
  }

  _spawnScrapFromFace(face, u, v, { size = 0.28, burst = false } = {}) {
    const s = this._allocScrap();
    const mesh = s.mesh;

    face.mesh.updateWorldMatrix(true, false);
    const faceQ = face.mesh.getWorldQuaternion(_q1);
    const aspect = 0.6 + Math.random() * 0.7;
    const sx = size;
    const sy = Math.min(0.52, size * aspect);
    const du = sx / face.w;
    const dv = sy / face.h;

    // Remap scraps UVs into the region of the wrapping texture under the tear
    const uv = s.uvAttr.array;
    for (let i = 0; i < s.geo.attributes.position.count; i++) {
      const lx = s.geo.attributes.position.getX(i);
      const ly = s.geo.attributes.position.getY(i);
      uv[i * 2] = (u + lx * du) * face.repeat[0];
      uv[i * 2 + 1] = (v + ly * dv) * face.repeat[1];
    }
    s.uvAttr.needsUpdate = true;

    // World position on the face
    _v1.set((u - 0.5) * face.w, (v - 0.5) * face.h, 0.008);
    face.mesh.localToWorld(_v1);
    s.pos.copy(_v1);

    // Orientation roughly aligned with the face plane + random roll
    _q2.setFromAxisAngle(AXIS_Z, (Math.random() - 0.5) * 1.6);
    s.quat.copy(faceQ).multiply(_q2);

    // Outward normal & radial directions
    const nx = 0;
    const ny = 0;
    const nz = 1;
    _v2.set(nx, ny, nz).applyQuaternion(faceQ);
    const boxCx = 0;
    const boxCy = BASE_Y + 0.82;
    const boxCz = 0;
    _v3.set(s.pos.x - boxCx, (s.pos.y - boxCy) * 0.45, s.pos.z - boxCz);
    if (_v3.lengthSq() < 1e-5) _v3.set(0, 0, 1);
    _v3.normalize();

    if (burst) {
      const pn = 1.25 + Math.random() * 1.7;
      const pr = 0.85 + Math.random() * 1.5;
      const pu = 2.9 + Math.random() * 2.4;
      s.vel
        .copy(_v2)
        .multiplyScalar(pn)
        .addScaledVector(_v3, pr);
      s.vel.x += (Math.random() - 0.5) * 1.2;
      s.vel.y += pu;
      s.vel.z += (Math.random() - 0.5) * 1.0 + 0.35;
      s.spin = 5 + Math.random() * 7;
    } else {
      s.vel.copy(_v2).multiplyScalar(0.5 + Math.random() * 0.65).addScaledVector(_v3, 0.35);
      s.vel.x += (Math.random() - 0.5) * 0.7;
      s.vel.y += 0.9 + Math.random() * 1.0;
      s.vel.z += (Math.random() - 0.5) * 0.5;
      s.spin = 3.5 + Math.random() * 5;
    }
    s.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    s.age = 0;
    s.life = 3.4 + Math.random() * 0.8;
    s.sx = sx;
    s.sy = sy;
    s.settled = false;
    s.settleT = 0;
    s.phase = Math.random() * Math.PI * 2;
    s.flutter = 0.6 + Math.random() * 1.1;
    const onMat = Math.abs(s.pos.x) < 3.1 && s.pos.z > -2.92 && s.pos.z < 1.82;
    s.floorY = (onMat ? MAT_TOP : 0.006) + 0.004 + Math.random() * 0.006;
    s.active = true;
    s.mesh.visible = true;
    s.mesh.position.copy(s.pos);
    s.mesh.quaternion.copy(s.quat);
    s.mesh.scale.set(sx, sy, 1);
  }

  _updateScraps(dt, t) {
    for (const s of this.scraps) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age > s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      if (!s.settled) {
        s.vel.y -= 7.4 * dt;
        s.vel.x *= Math.max(0, 1 - 0.5 * dt);
        s.vel.z *= Math.max(0, 1 - 0.5 * dt);
        s.vel.x += Math.sin(t * 6.5 + s.phase) * 0.8 * s.flutter * dt;
        s.pos.addScaledVector(s.vel, dt);
        _q1.setFromAxisAngle(s.axis, s.spin * dt);
        s.quat.premultiply(_q1);
        if (s.pos.y < s.floorY && s.vel.y < 0) {
          s.pos.y = s.floorY;
          if (Math.abs(s.vel.y) < 0.6) {
            s.settled = true;
            s.settleT = 0;
            s.vel.set(0, 0, 0);
            _e1.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.14, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.2, 'YXZ');
            s.flatQuat.setFromEuler(_e1);
            s.life = Math.max(s.life, s.age + 6.5);
          } else {
            s.vel.y *= -0.26;
            s.vel.x *= 0.52;
            s.vel.z *= 0.52;
            s.spin *= 0.5;
          }
        }
        // keep scraps from sliding off the table area
        s.pos.x = clamp(s.pos.x, -9, 9);
        s.pos.z = clamp(s.pos.z, -9, 8);
      } else {
        s.settleT += dt;
        const k = 1 - Math.exp(-dt * 9);
        s.pos.y += (s.floorY - s.pos.y) * k;
        s.quat.slerp(s.flatQuat, k);
      }
      s.mesh.position.copy(s.pos);
      s.mesh.quaternion.copy(s.quat);
    }
  }

  /* -------------------------------------------------------------------- lid */

  _startLidPop(velBias = null) {
    this.lidAnim = {
      phase: 1,
      t: 0,
      t2: 0,
      p0: this.lid.position.clone(),
      q0: this.lid.quaternion.clone(),
      p1: new THREE.Vector3(),
      q1: new THREE.Quaternion(),
    };
    const bx = velBias ? clamp(velBias.x, -1, 1) * 1.1 : 0;
    this.lidVel = new THREE.Vector3(2.85 + bx, 5.4, -1.0);
    this.lidAxis = new THREE.Vector3(-0.22, 0.32, 0.72).normalize();
    this.lidSpin = 4.2;
  }

  forceOpen() {
    if (this.phase === 'tearing') {
      this.stroke.active = false;
      this.stroke.last = null;
      this._spawnBurstScraps();
      this.phase = 'lid';
      return this.openLid();
    }
    if (this.phase === 'lid') {
      return this.openLid();
    }
    return false;
  }

  forceBurst() {
    return this.forceOpen();
  }

  _updateLid(dt) {
    const a = this.lidAnim;
    if (!a) return;
    if (a.phase === 1) {
      a.t += dt;
      const t = a.t;
      const g = -12.5;
      this.lid.position.set(
        a.p0.x + this.lidVel.x * t,
        a.p0.y + this.lidVel.y * t + 0.5 * g * t * t,
        a.p0.z + this.lidVel.z * t,
      );
      _q1.setFromAxisAngle(this.lidAxis, this.lidSpin * dt);
      this.lid.quaternion.premultiply(_q1);
      if (t >= 0.44) {
        a.phase = 2;
        a.t2 = 0;
        a.p1.copy(this.lid.position);
        a.q1.copy(this.lid.quaternion);
      }
    } else if (a.phase === 2) {
      a.t2 += dt;
      const k = easeOutCubic(Math.min(1, a.t2 / 0.55));
      this.lid.position.lerpVectors(a.p1, this.lidRest.pos, k);
      this.lid.position.y += Math.sin(k * Math.PI) * 0.12;
      this.lid.quaternion.slerpQuaternions(a.q1, this.lidRest.quat, k);
      if (k >= 1) {
        this.lid.position.copy(this.lidRest.pos);
        this.lid.quaternion.copy(this.lidRest.quat);
        this.lidAnim = null;
      }
    }
  }

  /* ----------------------------------------------------------------- update */

  update(dt, t) {
    if (this.phase === 'entering') {
      this.entranceT += dt;
      const k = clamp(this.entranceT / 0.55, 0, 1);
      const e = easeOutCubic(k);
      this.root.position.y = BASE_Y + (1 - e) * 0.24;
      const s = 0.72 + 0.28 * e;
      this.root.scale.setScalar(s);
      this.bowGroup.position.y = PH + 0.026 + Math.sin(t * 2.3) * 0.006;
      if (k >= 1) {
        this.root.position.y = BASE_Y;
        this.root.scale.setScalar(1);
        this.phase = 'ready';
        if (typeof this.onEntered === 'function') this.onEntered();
      }
    }

    // Bow hover / bob / live swipe-to-pull deformation
    const targetHover = this.phase === 'ready' && this.bowHover ? 0.045 : 0;
    this.hoverK += (targetHover - this.hoverK) * Math.min(1, dt * 10);
    if (this.ribbonTug > 0) this.ribbonTug = Math.max(0, this.ribbonTug - dt * 2.8);

    if (this.phase === 'ready') {
      const pullRate = this.ribbonPull > this.ribbonPullVis ? 18 : 10;
      this.ribbonPullVis += (this.ribbonPull - this.ribbonPullVis) * Math.min(1, dt * pullRate);
      const p = this.ribbonPullVis;
      const px = this.ribbonPullDir.x;
      const py = -this.ribbonPullDir.y;
      const tug = Math.sin(this.ribbonTug * Math.PI * 3) * this.ribbonTug * 0.045;
      const bob = Math.sin(t * 2.1) * 0.006 * (1 - p * 0.7);

      this.bowGroup.position.set(
        px * p * 0.22 + tug * 0.5,
        PH + 0.026 + bob + this.hoverK * 0.16 + p * 0.15 + Math.abs(tug) * 0.5,
        p * 0.07 + Math.max(0, -py) * p * 0.1,
      );
      this.bowGroup.rotation.set(-py * p * 0.16, px * p * 0.16, -px * p * 0.22 + tug * 1.4);
      this.bowGroup.scale.setScalar(1 + this.hoverK * (1 - p * 0.8));

      // Deform loops, knot, tails, and rings smoothly as the ribbon loosens
      for (const loop of this.bow.loops) {
        const h = this._partHomeMap.get(loop);
        const side = loop.userData.side || 1;
        loop.position.set(
          h.position.x + px * p * 0.08 - side * p * 0.05,
          h.position.y + p * 0.03,
          h.position.z + p * 0.02,
        );
        loop.scale.set(
          h.scale.x * (1 - p * 0.34),
          h.scale.y * (1 - p * 0.22),
          h.scale.z * (1 + p * 0.1),
        );
      }
      const kh = this._partHomeMap.get(this.bow.knot);
      this.bow.knot.position.set(kh.position.x, kh.position.y + p * 0.02, kh.position.z + p * 0.02);
      this.bow.knot.scale.set(kh.scale.x * (1 + p * 0.12), kh.scale.y * (1 - p * 0.14), kh.scale.z * (1 + p * 0.12));

      for (const tail of this.bow.tails) {
        const h = this._partHomeMap.get(tail);
        const side = tail.userData.side || 1;
        tail.position.set(
          h.position.x + px * p * 0.2 + side * p * 0.08,
          h.position.y - p * 0.14,
          h.position.z + p * 0.14,
        );
        tail.scale.set(h.scale.x, h.scale.y * (1 + p * 0.12), h.scale.z);
      }

      for (const ring of this.rings) {
        const h = this._partHomeMap.get(ring);
        const sc = 1 + p * 0.044;
        ring.scale.set(h.scale.x * sc, h.scale.y * (1 + p * 0.03), h.scale.z * sc);
        ring.position.set(
          h.position.x + px * p * 0.075,
          h.position.y + p * 0.045,
          h.position.z + p * 0.03,
        );
      }
    }

    if (this.phase === 'untying') {
      this.untieTimer += dt;
      if (!this.untieReady && this.untieTimer >= 0.44) {
        this.untieReady = true;
        this.phase = 'tearing';
        if (typeof this.onUntieReady === 'function') this.onUntieReady();
      }
    }

    // Interactive lid lift stage (between paper shedding and full open)
    if (this.phase === 'lid') {
      const targetLidHover = this.lidHover ? 1 : 0;
      this.lidHoverK += (targetLidHover - this.lidHoverK) * Math.min(1, dt * 11);
      if (this.lidRevealPulse > 0) this.lidRevealPulse = Math.max(0, this.lidRevealPulse - dt * 2.2);

      const liftRate = this.lidLift > this.lidLiftVis ? 18 : 10;
      this.lidLiftVis += (this.lidLift - this.lidLiftVis) * Math.min(1, dt * liftRate);
      this.lidTiltVis += (this.lidTiltX - this.lidTiltVis) * Math.min(1, dt * 12);

      const lp = this.lidLiftVis;
      const pulse = Math.sin(this.lidRevealPulse * Math.PI) * 0.045;
      const breathe = (0.012 + Math.sin(t * 3.0) * 0.01) * (1 - lp);
      const liftY = lp * 0.54 + this.lidHoverK * 0.042 * (1 - lp * 0.6) + breathe + pulse;

      this.lid.position.set(
        this.lidTiltVis * lp * 0.16,
        this.lidHome.pos.y + liftY,
        -lp * 0.12,
      );
      this.lid.rotation.set(
        -lp * 0.34 - this.lidHoverK * 0.035 * (1 - lp) - pulse * 0.5,
        this.lidTiltVis * lp * 0.12,
        -this.lidTiltVis * lp * 0.2,
      );

      if (this.innerGlow) {
        this.innerGlow.visible = true;
        this.innerGlow.material.opacity = clamp(0.16 + lp * 0.56 + this.lidHoverK * 0.1 + Math.sin(t * 3.2) * 0.04, 0, 0.78);
      }
    } else if (this.phase === 'burst' && this.innerGlow && this.innerGlow.visible) {
      this.innerGlow.material.opacity = Math.max(0, this.innerGlow.material.opacity - dt * 1.45);
      if (this.innerGlow.material.opacity <= 0.01) this.innerGlow.visible = false;
    }

    this._updateFlyingParts(dt);
    this._updateLid(dt);
    this._updateScraps(dt, t);
  }
}
