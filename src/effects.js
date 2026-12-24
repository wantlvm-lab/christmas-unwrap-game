// Ambient & celebratory effects: snow, bokeh glows, sparkles, confetti.
import * as THREE from 'three';

const TMP_V = new THREE.Vector3();
const TMP_Q = new THREE.Quaternion();
const TMP_Q2 = new THREE.Quaternion();
const TMP_E = new THREE.Euler();
const TMP_M = new THREE.Matrix4();
const TMP_S = new THREE.Vector3();

export function makeRadialTexture(size = 128, stops = null) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const list = stops || [
    [0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(255,255,255,0.65)'],
    [0.55, 'rgba(255,255,255,0.18)'],
    [1, 'rgba(255,255,255,0)'],
  ];
  for (const [p, col] of list) g.addColorStop(p, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Snow                                                                      */
/* -------------------------------------------------------------------------- */

export class SnowField {
  constructor(scene, { count = 220 } = {}) {
    const positions = new Float32Array(count * 3);
    this.meta = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 11;
      positions[i * 3 + 2] = -9 + Math.random() * 12;
      this.meta.push({
        fall: 0.28 + Math.random() * 0.55,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 0.12 + Math.random() * 0.3,
        driftFreq: 0.25 + Math.random() * 0.5,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const tex = makeRadialTexture(64);
    const mat = new THREE.PointsMaterial({
      map: tex,
      color: 0xfff4e2,
      size: 0.105,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.positions = positions;
    this.count = count;
    scene.add(this.points);
  }

  update(dt, t) {
    const p = this.positions;
    for (let i = 0; i < this.count; i++) {
      const m = this.meta[i];
      const iy = i * 3 + 1;
      p[iy] -= m.fall * dt;
      p[i * 3] += Math.sin(t * m.driftFreq + m.driftPhase) * m.driftAmp * dt;
      p[i * 3 + 2] += Math.cos(t * m.driftFreq * 0.7 + m.driftPhase) * m.driftAmp * 0.5 * dt;
      if (p[iy] < -0.2) {
        p[iy] = 10.5 + Math.random() * 0.5;
        p[i * 3] = (Math.random() - 0.5) * 26;
        p[i * 3 + 2] = -9 + Math.random() * 12;
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/* -------------------------------------------------------------------------- */
/*  Bokeh sprites                                                             */
/* -------------------------------------------------------------------------- */

export class BokehField {
  constructor(scene, { count = 11 } = {}) {
    this.tex = makeRadialTexture(128);
    this.sprites = [];
    const tints = ['#ffc978', '#ffdca6', '#ff9d6e', '#fff0cf', '#a8e0b6'];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.tex,
        color: tints[i % tints.length],
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const s = new THREE.Sprite(mat);
      const x = (Math.random() - 0.5) * 11;
      const y = 1.0 + Math.random() * 3.8;
      const z = -3.2 - Math.random() * 4.6;
      const scale = 0.9 + Math.random() * 2.1;
      s.position.set(x, y, z);
      s.scale.setScalar(scale);
      s.renderOrder = 2;
      s.userData = {
        baseOpacity: 0.05 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
        speed: 0.2 + Math.random() * 0.35,
        drift: 0.15 + Math.random() * 0.3,
        baseX: x,
        baseY: y,
        scale,
      };
      scene.add(s);
      this.sprites.push(s);
    }
  }

  update(dt, t) {
    for (const s of this.sprites) {
      const u = s.userData;
      const pulse = 0.65 + 0.35 * Math.sin(t * u.speed + u.phase);
      s.material.opacity = u.baseOpacity * pulse;
      s.position.x = u.baseX + Math.sin(t * u.speed * 0.6 + u.phase) * u.drift;
      s.position.y = u.baseY + Math.cos(t * u.speed * 0.45 + u.phase) * u.drift * 0.6;
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Sparkles (additive points with 4-point star shader)                       */
/* -------------------------------------------------------------------------- */

export class Sparkles {
  constructor(scene, { max = 360 } = {}) {
    this.max = max;
    this.cursor = 0;
    this.alive = 0;

    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);

    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.phase = new Float32Array(max);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));

    this.material = new THREE.ShaderMaterial({
      uniforms: { uProjScale: { value: 1000 } },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 aColor;
        uniform float uProjScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uProjScale / max(0.1, -mv.z), 1.0, 480.0);
          vColor = aColor;
          vAlpha = aAlpha;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float core = smoothstep(0.4, 0.0, r);
          float glow = pow(smoothstep(1.0, 0.0, r), 2.8);
          float sh = max(0.0, 1.0 - abs(p.y) * 30.0) * max(0.0, 1.0 - abs(p.x));
          float sv = max(0.0, 1.0 - abs(p.x) * 30.0) * max(0.0, 1.0 - abs(p.y));
          float star = (sh + sv);
          star = star * star;
          float a = (core * 0.95 + glow * 0.42 + star * 0.9) * vAlpha;
          vec3 col = vColor * (1.0 + star * 1.2 + core * 0.5);
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    scene.add(this.points);
  }

  setProjection(viewportHeightPx, fovDeg) {
    const f = (viewportHeightPx * 0.5) / Math.tan((fovDeg * Math.PI) / 360);
    this.material.uniforms.uProjScale.value = f;
  }

  emit({
    position,
    count = 8,
    color = '#ffe6a8',
    colors = null,
    speed = 1.1,
    up = 0.35,
    spread = 0.14,
    life = 1.15,
    gravity = -0.55,
    size = 0.17,
    sizeJitter = 0.65,
    drag = 0.9,
  }) {
    const palette = colors ? colors.map((c) => new THREE.Color(c)) : [new THREE.Color(color)];
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const dir = Math.random() * 2 - 1;
      const rad = Math.sqrt(1 - dir * dir);
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.pos[i3] = position.x + (Math.random() - 0.5) * spread * 2;
      this.pos[i3 + 1] = position.y + (Math.random() - 0.5) * spread * 2;
      this.pos[i3 + 2] = position.z + (Math.random() - 0.5) * spread * 2;
      this.vel[i3] = Math.cos(theta) * rad * sp;
      this.vel[i3 + 1] = dir * sp * 0.6 + up * (0.5 + Math.random());
      this.vel[i3 + 2] = Math.sin(theta) * rad * sp;
      const c = palette[Math.floor(Math.random() * palette.length)];
      this.col[i3] = c.r;
      this.col[i3 + 1] = c.g;
      this.col[i3 + 2] = c.b;
      const ml = life * (0.65 + Math.random() * 0.7);
      this.life[i] = ml;
      this.maxLife[i] = ml;
      this.baseSize[i] = size * (0.55 + Math.random() * sizeJitter);
      this.drag[i] = drag;
      this.grav[i] = gravity;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.alpha[i] = 0.001;
    }
    this.alive = Math.min(this.max, this.alive + count);
  }

  update(dt) {
    if (this.alive <= 0) return;
    let any = false;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) {
        if (this.alpha[i] > 0) {
          this.alpha[i] = 0;
          this.size[i] = 0;
        }
        continue;
      }
      any = true;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        this.size[i] = 0;
        continue;
      }
      const damp = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= damp;
      this.vel[i3 + 2] *= damp;
      this.vel[i3 + 1] = this.vel[i3 + 1] * damp + this.grav[i] * dt;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;

      const t = 1 - this.life[i] / this.maxLife[i];
      const fadeIn = Math.min(1, t / 0.1);
      const fadeOut = 1 - Math.max(0, (t - 0.5) / 0.5);
      const twinkle = 0.7 + 0.3 * Math.sin(t * 22 + this.phase[i]);
      this.alpha[i] = Math.max(0, fadeIn * fadeOut * fadeOut * twinkle);
      this.size[i] = this.baseSize[i] * (0.65 + 0.35 * (1 - t));
    }
    if (!any) this.alive = 0;
    const attrs = this.points.geometry.attributes;
    attrs.position.needsUpdate = true;
    attrs.aColor.needsUpdate = true;
    attrs.aSize.needsUpdate = true;
    attrs.aAlpha.needsUpdate = true;
  }
}

/* -------------------------------------------------------------------------- */
/*  Confetti (instanced metallic foil flakes)                                 */
/* -------------------------------------------------------------------------- */

const CONFETTI_COLORS = ['#ffd983', '#f6b95e', '#fff1d0', '#d9364a', '#b3122b', '#2c8a5e', '#ffe9b8'];

export class Confetti {
  constructor(scene, { max = 240 } = {}) {
    this.max = max;
    this.cursor = 0;
    this.activeCount = 0;
    const geo = new THREE.PlaneGeometry(0.07, 0.105, 1, 2);
    // slight cup so pieces catch light
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, (y * y) * 3.2);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.6,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.renderOrder = 4;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) {
      this.mesh.setMatrixAt(i, zero);
      this.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);

    this.parts = [];
    for (let i = 0; i < max; i++) {
      this.parts.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        quat: new THREE.Quaternion(),
        axis: new THREE.Vector3(1, 0, 0),
        spin: 0,
        scaleX: 1,
        scaleY: 1,
        age: 0,
        life: 0,
        landed: false,
        flatQuat: new THREE.Quaternion(),
        phase: 0,
        flutter: 0,
        floorY: 0.07,
      });
    }
    this._color = new THREE.Color();
    this.colors = CONFETTI_COLORS.map((c) => new THREE.Color(c));
  }

  burst(position, { count = 70, power = 1, floorY = 0.075, colors = null, lift = 0.1 } = {}) {
    const palette = colors ? colors.map((c) => new THREE.Color(c)) : this.colors;
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const p = this.parts[i];
      p.active = true;
      p.landed = false;
      p.age = 0;
      p.life = 2.4 + Math.random() * 1.4;
      p.floorY = floorY;
      const theta = Math.random() * Math.PI * 2;
      const rad = 0.4 + Math.random() * 2.6;
      p.pos.set(
        position.x + Math.cos(theta) * rad * 0.22,
        position.y + lift + (Math.random() - 0.5) * 0.2,
        position.z + Math.sin(theta) * rad * 0.22,
      );
      p.vel.set(
        Math.cos(theta) * rad * 1.25 * power,
        (2.9 + Math.random() * 3.9) * power,
        Math.sin(theta) * rad * 1.25 * power + 0.5,
      );
      p.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      p.spin = 6 + Math.random() * 13;
      p.quat.setFromAxisAngle(p.axis, Math.random() * Math.PI * 2);
      p.scaleX = (0.72 + Math.random() * 0.65) * (0.85 + power * 0.15);
      p.scaleY = (0.7 + Math.random() * 0.8) * (0.85 + power * 0.15);
      p.phase = Math.random() * Math.PI * 2;
      p.flutter = 0.8 + Math.random() * 1.6;
      TMP_E.set(-Math.PI / 2, 0, Math.random() * Math.PI * 2, 'YXZ');
      p.flatQuat.setFromEuler(TMP_E);
      this._color.copy(palette[Math.floor(Math.random() * palette.length)]);
      this.mesh.setColorAt(i, this._color);
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.activeCount = Math.min(this.max, this.activeCount + count);
  }

  update(dt, t) {
    if (this.activeCount <= 0) return;
    let alive = 0;
    for (let i = 0; i < this.max; i++) {
      const p = this.parts[i];
      if (!p.active) continue;
      p.age += dt;
      let s = 1;
      if (p.age >= p.life) {
        p.active = false;
        TMP_M.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, TMP_M);
        continue;
      }
      alive++;
      const fade = Math.min(1, (p.life - p.age) / 0.45);
      if (!p.landed) {
        p.vel.y -= 5.4 * dt;
        p.vel.x += Math.sin(t * p.flutter * 3.1 + p.phase) * 1.6 * dt;
        p.vel.z += Math.cos(t * p.flutter * 2.7 + p.phase) * 1.1 * dt;
        p.vel.x *= 1 - 0.95 * dt;
        p.vel.z *= 1 - 0.95 * dt;
        p.pos.addScaledVector(p.vel, dt);
        TMP_Q.setFromAxisAngle(p.axis, p.spin * dt);
        p.quat.premultiply(TMP_Q);
        if (p.pos.y < p.floorY && p.vel.y < 0) {
          p.pos.y = p.floorY;
          if (Math.abs(p.vel.y) < 0.55) {
            p.landed = true;
            p.vel.set(0, 0, 0);
            TMP_Q2.copy(p.flatQuat);
            p.quat.copy(TMP_Q2);
          } else {
            p.vel.y *= -0.3;
            p.vel.x *= 0.5;
            p.vel.z *= 0.5;
            p.spin *= 0.4;
          }
        }
      } else {
        p.pos.y += (p.floorY - p.pos.y) * Math.min(1, dt * 10);
      }
      const scale = fade * Math.min(1, p.age / 0.05);
      TMP_S.set(p.scaleX * scale, p.scaleY * scale, scale);
      TMP_M.compose(p.pos, p.quat, TMP_S);
      this.mesh.setMatrixAt(i, TMP_M);
    }
    this.activeCount = alive;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
