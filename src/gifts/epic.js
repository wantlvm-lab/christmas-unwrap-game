// SR 史诗 — five "whoa, are you serious?" gifts.
import * as THREE from 'three';
import {
  MAT,
  TAU,
  basic,
  cyl,
  glowSprite,
  lathe,
  mk,
  noiseTex,
  phys,
  rbox,
  seeded,
  sph,
  std,
  tex,
  torus,
} from './materials.js';
import { t, fitFont, sansFont } from '../i18n.js';

/* -------------------------------------------------- 钛金属旗舰手机 */

export function buildPhone() {
  const group = new THREE.Group();

  const wallTex = tex(384, 816, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0a1740');
    g.addColorStop(0.45, '#123a6e');
    g.addColorStop(0.75, '#1d6ea8');
    g.addColorStop(1, '#0c2452');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // glowing fluid ribbons
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ribbon = (col, y0, amp, thick) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 26;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 12) {
        const y = y0 + Math.sin(x * 0.017 + y0 * 0.05) * amp + Math.sin(x * 0.041) * amp * 0.35;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    ribbon('rgba(90,170,255,0.75)', h * 0.32, 46, 22);
    ribbon('rgba(60,230,230,0.55)', h * 0.5, 34, 16);
    ribbon('rgba(160,120,255,0.6)', h * 0.68, 52, 24);
    ribbon('rgba(80,140,255,0.5)', h * 0.82, 30, 14);
    ctx.restore();
    // status bar
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('10:08', 26, 34);
    ctx.textAlign = 'right';
    ctx.fillText('5G ▮▮▮', w - 24, 34);
    // lock clock
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.font = '200 92px Arial, sans-serif';
    ctx.fillText('10:08', w / 2, h * 0.24);
    ctx.font = 'bold 19px "PingFang SC", "Microsoft YaHei", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText(t('12月24日 星期四', 'Thursday, December 24'), w / 2, h * 0.3);
    // notification cards
    const card = (y, title, body, accent) => {
      ctx.fillStyle = 'rgba(12,24,48,0.55)';
      ctx.beginPath();
      ctx.roundRect(22, y, w - 44, 66, 16);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(36, y + 15, 36, 36, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", Arial, sans-serif';
      ctx.fillText(title, 84, y + 28);
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      fitFont(ctx, body, 14, '', sansFont, w - 84 - 50);
      ctx.fillText(body, 84, y + 48);
    };
    card(h * 0.66, t('圣诞老人', 'Santa Claus'), t('您的礼物已发货，请注意查收', 'Your gift has shipped — watch for it!'), '#e0455a');
    card(h * 0.66 + 78, t('银行', 'Bank'), t('账户到账：¥ 999,999.00', 'Deposit received: ¥ 999,999.00'), '#3aa675');
    // home bar + flashlight/camera dots
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 62, h - 22, 124, 6, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,30,50,0.6)';
    for (const cx of [58, w - 58]) {
      ctx.beginPath();
      ctx.arc(cx, h - 66, 24, 0, TAU);
      ctx.fill();
    }
  });
  const screenMat = basic({ map: wallTex, toneMapped: false });

  // titanium frame
  const frameMat = std({
    color: 0xc4bfb5,
    metalness: 1,
    roughness: 0.32,
    roughnessMap: noiseTex(128, 0.55, 0.25, 12, { repeat: [1, 3] }),
    envMapIntensity: 1.3,
  });
  group.add(mk(rbox(0.42, 0.86, 0.046, 0.058, 5), frameMat, {}));

  // front glass + screen
  const glassMat = phys({ color: 0x06070a, metalness: 0.1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2 });
  group.add(mk(rbox(0.405, 0.845, 0.012, 0.05, 4), glassMat, { z: 0.019, cast: false }));
  group.add(mk(rbox(0.392, 0.83, 0.004, 0.045, 4), screenMat, { z: 0.0252, cast: false }));
  // dynamic island
  group.add(mk(rbox(0.1, 0.028, 0.003, 0.012, 2), basic({ color: 0x000000 }), { y: 0.375, z: 0.0278, cast: false }));

  // back glass
  const backGlass = phys({ color: 0x2b2d33, metalness: 0.6, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.0 });
  group.add(mk(rbox(0.405, 0.845, 0.008, 0.05, 4), backGlass, { z: -0.021, cast: false }));

  // camera island
  const islandMat = std({ color: 0x9d9a92, metalness: 1, roughness: 0.28, envMapIntensity: 1.25 });
  group.add(mk(rbox(0.19, 0.19, 0.022, 0.05, 4), islandMat, { x: -0.085, y: 0.3, z: -0.033 }));
  const lensRing = std({ color: 0x3a3d44, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 });
  const lensGlass = phys({ color: 0x0a1230, metalness: 0.4, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, emissive: new THREE.Color(0x101c44), emissiveIntensity: 0.4 });
  const lensAt = (x, y) => {
    group.add(mk(cyl(0.045, 0.047, 0.018, 32), lensRing, { x, y, z: -0.05, rx: Math.PI / 2 }));
    group.add(mk(cyl(0.035, 0.035, 0.006, 28), std({ color: 0xd0d4d9, metalness: 1, roughness: 0.12 }), { x, y, z: -0.0595, rx: Math.PI / 2 }));
    group.add(mk(cyl(0.026, 0.026, 0.005, 24), lensGlass, { x, y, z: -0.061, rx: Math.PI / 2 }));
    const gl = glowSprite('#6f9dff', 0.09, 0.5);
    gl.position.set(x, y, -0.07);
    group.add(gl);
  };
  lensAt(-0.133, 0.348);
  lensAt(-0.133, 0.25);
  lensAt(-0.034, 0.3);
  // flash + lidar
  group.add(mk(cyl(0.016, 0.016, 0.008, 20), std({ color: 0xfff0c4, roughness: 0.3, emissive: new THREE.Color(0xffe2a0), emissiveIntensity: 0.4 }), { x: -0.03, y: 0.35, z: -0.044, rx: Math.PI / 2 }));
  group.add(mk(cyl(0.015, 0.015, 0.008, 20), std({ color: 0x0a0b0e, roughness: 0.4 }), { x: -0.03, y: 0.252, z: -0.044, rx: Math.PI / 2 }));

  // frame buttons & antenna lines
  const btnMat = std({ color: 0xb5b0a6, metalness: 1, roughness: 0.26, envMapIntensity: 1.3 });
  group.add(mk(rbox(0.012, 0.11, 0.016, 0.005, 2), btnMat, { x: 0.211, y: 0.11, z: 0 }));
  group.add(mk(rbox(0.012, 0.06, 0.016, 0.005, 2), btnMat, { x: -0.211, y: 0.17, z: 0 }));
  group.add(mk(rbox(0.012, 0.06, 0.016, 0.005, 2), btnMat, { x: -0.211, y: 0.095, z: 0 }));
  group.add(mk(rbox(0.012, 0.03, 0.016, 0.005, 2), btnMat, { x: -0.211, y: 0.235, z: 0 }));
  const antMat = std({ color: 0x7d7a72, roughness: 0.5 });
  for (const sx of [-1, 1]) {
    for (const sy of [-0.32, 0.32]) {
      group.add(mk(rbox(0.004, 0.012, 0.048, 0.001, 1), antMat, { x: sx * 0.2102, y: sy, z: 0, cast: false }));
    }
  }
  // bottom port + speaker dots
  group.add(mk(rbox(0.07, 0.008, 0.012, 0.003, 1), std({ color: 0x0c0d10, roughness: 0.6 }), { y: -0.428, z: 0, cast: false }));
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      group.add(mk(cyl(0.006, 0.006, 0.004, 10), std({ color: 0x0c0d10, roughness: 0.6 }), { x: sx * (0.09 + i * 0.024), y: -0.4305, cast: false }));
    }
  }

  const halo = glowSprite('#5f9dff', 1.05, 0.22);
  halo.position.set(0, 0, -0.14);
  group.add(halo);

  group.rotation.y = -0.3;
  group.rotation.x = 0.02;

  group.userData.tick = (dt, t) => {
    const k = 0.94 + 0.06 * Math.sin(t * 2.1);
    screenMat.color.setScalar(k);
    halo.material.opacity = 0.18 + 0.06 * Math.sin(t * 2.1);
  };
  return group;
}

/* -------------------------------------------------- 深空黑 MacBook Pro */

export function buildMacBook() {
  const group = new THREE.Group();

  const spaceBlack = phys({
    color: 0x1b1c21,
    metalness: 0.85,
    roughness: 0.38,
    roughnessMap: noiseTex(128, 0.5, 0.3, 19, { repeat: [2, 2] }),
    clearcoat: 0.25,
    clearcoatRoughness: 0.45,
    envMapIntensity: 1.15,
  });
  const keyMat = std({ color: 0x0c0d10, roughness: 0.42, metalness: 0.2, envMapIntensity: 0.7 });
  const deckMat = std({ color: 0x121317, roughness: 0.5, metalness: 0.4, envMapIntensity: 0.8 });

  // base
  group.add(mk(rbox(0.72, 0.026, 0.48, 0.014, 3), spaceBlack, { y: -0.15 }));
  // keyboard well
  group.add(mk(rbox(0.565, 0.004, 0.185, 0.004, 1), deckMat, { y: -0.137, z: -0.088, cast: false }));
  // keycaps
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 13; c++) {
      if (r === 4 && c >= 3 && c <= 9) continue; // space bar slot
      const x = -0.255 + c * 0.0425;
      const z = -0.162 + r * 0.0355;
      group.add(mk(rbox(0.037, 0.006, 0.031, 0.005, 1), keyMat, { x, y: -0.132, z, cast: false }));
    }
  }
  group.add(mk(rbox(0.28, 0.006, 0.031, 0.005, 1), keyMat, { x: 0, y: -0.132, z: -0.162 + 4 * 0.0355, cast: false }));
  // speaker grilles
  for (const sx of [-1, 1]) {
    group.add(mk(rbox(0.036, 0.003, 0.18, 0.004, 1), deckMat, { x: sx * 0.31, y: -0.1355, z: -0.088, cast: false }));
  }
  // trackpad
  group.add(mk(rbox(0.29, 0.004, 0.155, 0.012, 2), std({ color: 0x24262c, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.9 }), { y: -0.1355, z: 0.135, cast: false }));

  // hinge
  const hingeMat = std({ color: 0x0a0b0d, metalness: 0.7, roughness: 0.4 });
  group.add(mk(cyl(0.016, 0.016, 0.62, 20), hingeMat, { y: -0.138, z: -0.232, rz: Math.PI / 2 }));

  // lid, opened to 110°
  const lid = new THREE.Group();
  lid.position.set(0, -0.138, -0.232);
  lid.rotation.x = -1.92;
  group.add(lid);
  lid.add(mk(rbox(0.72, 0.014, 0.47, 0.012, 3), spaceBlack, { y: 0.007, z: 0.235 }));

  const screenTex = tex(768, 480, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#070818');
    g.addColorStop(0.5, '#141041');
    g.addColorStop(1, '#0a1c3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // aurora blobs
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const blob = (x, y, rx, ry, col, a) => {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      rg.addColorStop(0, col.replace('A', a));
      rg.addColorStop(1, col.replace('A', '0'));
      ctx.fillStyle = rg;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    blob(w * 0.28, h * 0.55, 250, 150, 'rgba(120,90,255,A)', '0.75');
    blob(w * 0.62, h * 0.42, 230, 120, 'rgba(255,80,170,A)', '0.55');
    blob(w * 0.78, h * 0.68, 210, 130, 'rgba(50,200,255,A)', '0.6');
    blob(w * 0.45, h * 0.78, 240, 100, 'rgba(60,120,255,A)', '0.55');
    // light streak
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.62);
    ctx.bezierCurveTo(w * 0.36, h * 0.4, w * 0.52, h * 0.66, w * 0.72, h * 0.44);
    ctx.stroke();
    ctx.restore();
    // menu bar
    ctx.fillStyle = 'rgba(10,10,22,0.55)';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('  Finder   File   Edit   View   Go   Window   Help', 14, 17);
    ctx.textAlign = 'right';
    ctx.fillText('Thu Dec 24  10:08', w - 14, 17);
    // dock
    const dockW = 330;
    const dx = w / 2 - dockW / 2;
    const dy = h - 62;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(dx, dy, dockW, 52, 16);
    ctx.fill();
    const icons = ['#4a9dff', '#3ecf6e', '#ff9f43', '#ff5f6d', '#b06bff', '#38d0e0', '#f4d35e', '#f7f7fa'];
    icons.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(dx + 12 + i * 39, dy + 8, 34, 34, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.roundRect(dx + 16 + i * 39, dy + 11, 26, 10, 5);
      ctx.fill();
    });
  });
  const screenMat = basic({ map: screenTex, toneMapped: false });
  const screenMesh = mk(rbox(0.672, 0.004, 0.424, 0.008, 3), screenMat, { y: -0.002, z: 0.235, cast: false });
  lid.add(screenMesh);
  // thin black bezel behind screen glass edge
  lid.add(mk(rbox(0.69, 0.003, 0.44, 0.006, 2), basic({ color: 0x030304 }), { y: 0.001, z: 0.235, cast: false }));
  // camera dot
  lid.add(mk(sph(0.006, 8, 6), basic({ color: 0x1a2230 }), { y: -0.003, z: 0.44, cast: false }));

  const halo = glowSprite('#7f8cff', 1.25, 0.22);
  halo.position.set(0, 0.12, 0.22);
  group.add(halo);

  group.rotation.y = -0.52;
  group.position.y = 0.035;

  group.userData.tick = (dt, t) => {
    const k = 0.95 + 0.05 * Math.sin(t * 1.9 + 0.4);
    screenMat.color.setScalar(k);
    halo.material.opacity = 0.18 + 0.06 * Math.sin(t * 1.9 + 0.4);
  };
  return group;
}

/* -------------------------------------------------- PS5 游戏主机 */

export function buildPS5() {
  const group = new THREE.Group();

  const coreMat = phys({ color: 0x060708, metalness: 0.35, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 });
  const wingMat = phys({ color: 0xf4f4f1, metalness: 0.02, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.32, envMapIntensity: 0.7, side: THREE.DoubleSide });
  const darkMat = std({ color: 0x16181c, metalness: 0.5, roughness: 0.42, envMapIntensity: 0.75 });
  const slotMat = std({ color: 0x2d323a, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.9 });
  const btnMat = std({ color: 0x3c424b, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.9 });

  // --- glossy black core slab
  const core = new THREE.Group();
  group.add(core);
  core.add(mk(rbox(0.132, 0.86, 0.34, 0.03, 5), coreMat, {}));
  // PS5 wordmark on the upper front face
  const logoTex = tex(256, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#e9eef2';
    ctx.font = 'italic 900 74px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PS5', w / 2, h / 2 + 4);
  });
  core.add(
    mk(
      new THREE.PlaneGeometry(0.068, 0.0255),
      std({ map: logoTex, transparent: true, metalness: 0.3, roughness: 0.35, envMapIntensity: 0.8, depthWrite: false }),
      { y: 0.02, z: 0.1712, cast: false },
    ),
  );
  // disc slot + eject button on the exposed waist of the front face
  core.add(mk(rbox(0.058, 0.009, 0.006, 0.003, 1), slotMat, { x: 0.016, y: -0.115, z: 0.1705, cast: false }));
  core.add(mk(rbox(0.018, 0.007, 0.006, 0.003, 1), std({ color: 0x0b0d10, metalness: 0.4, roughness: 0.5 }), { x: -0.03, y: -0.115, z: 0.1705, cast: false }));
  core.add(mk(rbox(0.016, 0.016, 0.006, 0.004, 1), btnMat, { x: 0.036, y: -0.05, z: 0.1705, cast: false }));

  // --- white wings: parametric hourglass shells with real thickness (outer + inner skin, rims & edge caps)
  const Y_BOT = -0.47;
  const Y_TOP = 0.48;
  const L_CTRL = [0.2, 0.265, 0.3, 0.26, 0.19, 0.14, 0.125, 0.14, 0.19, 0.26, 0.305, 0.31, 0.25];
  const X_CTRL = [0.096, 0.106, 0.111, 0.104, 0.092, 0.086, 0.083, 0.085, 0.091, 0.102, 0.11, 0.112, 0.104];
  const WT = 0.026;
  const cr = (p0, p1, p2, p3, f) => 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
  const ctrl = (arr) => (y) => {
    const tt = Math.min(11.9999, Math.max(0, ((y - Y_BOT) / (Y_TOP - Y_BOT)) * 12));
    const i = Math.floor(tt);
    const f = tt - i;
    const c = (k) => arr[Math.max(0, Math.min(12, k))];
    return cr(c(i - 1), c(i), c(i + 1), c(i + 2), f);
  };
  const Lof = ctrl(L_CTRL);
  const Xof = ctrl(X_CTRL);
  const gridGeo = (rows, cols, fn) => {
    const pos = new Float32Array(rows * cols * 3);
    let k = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const p = fn(i / (rows - 1), j / (cols - 1));
        pos[k++] = p[0];
        pos[k++] = p[1];
        pos[k++] = p[2];
      }
    }
    const idx = [];
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < cols - 1; j++) {
        const a = i * cols + j;
        const b = a + cols;
        const c = a + 1;
        const d = b + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const surf = (s, inner) => (u, v) => {
    const y = Y_BOT + (Y_TOP - Y_BOT) * u;
    const w = 2 * v - 1;
    const L = Lof(y);
    const bulge = 0.012 + 0.035 * L;
    return [s * (Xof(y) + bulge * (1 - w * w) - (inner ? WT : 0)), y, w * L];
  };
  for (const s of [1, -1]) {
    const wing = new THREE.Group();
    wing.add(mk(gridGeo(44, 22, surf(s, false)), wingMat, {}));
    wing.add(mk(gridGeo(44, 22, surf(s, true)), wingMat, {}));
    wing.add(mk(gridGeo(2, 22, (u, v) => surf(s, u > 0.5)(1, v)), wingMat, {}));
    wing.add(mk(gridGeo(2, 22, (u, v) => surf(s, u > 0.5)(0, v)), wingMat, {}));
    wing.add(mk(gridGeo(44, 2, (u, v) => surf(s, v > 0.5)(u, 1)), wingMat, {}));
    wing.add(mk(gridGeo(44, 2, (u, v) => surf(s, v > 0.5)(u, 0)), wingMat, {}));
    group.add(wing);
  }

  // --- ice-blue LED light strips in the front channel + soft bloom
  const ledMat = basic({ color: 0x86eaff, toneMapped: false });
  const glows = [];
  for (const s of [1, -1]) {
    core.add(mk(rbox(0.007, 0.56, 0.007, 0.003, 1), ledMat, { x: s * 0.052, y: 0, z: 0.166, cast: false }));
    for (const gy of [-0.16, 0.0, 0.16]) {
      const g = glowSprite('#6fdcff', 0.3, 0.34);
      g.position.set(s * 0.056, gy, 0.185);
      core.add(g);
      glows.push(g);
    }
  }
  const topGlow = glowSprite('#6fdcff', 0.42, 0.3);
  topGlow.position.set(0, 0.345, 0.172);
  core.add(topGlow);

  // --- round black base + short pedestal
  group.add(mk(cyl(0.185, 0.2, 0.02, 56), darkMat, { y: -0.488 }));
  group.add(mk(torus(0.185, 0.008, 8, 56), std({ color: 0x2c3036, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.0 }), { y: -0.48, rx: Math.PI / 2, cast: false }));
  group.add(mk(rbox(0.11, 0.024, 0.15, 0.012, 2), darkMat, { y: -0.47 }));

  group.position.y = 0.03;
  group.rotation.y = -0.5;
  group.scale.setScalar(1.06);

  group.userData.tick = (dt, t) => {
    const k = 0.58 + 0.14 * Math.sin(t * 2.8);
    ledMat.color.setHSL(0.535, 1, k);
    for (let i = 0; i < glows.length; i++) glows[i].material.opacity = 0.26 + 0.12 * Math.sin(t * 2.8 + (i % 3) * 0.4);
    topGlow.material.opacity = 0.22 + 0.1 * Math.sin(t * 2.8 + 1);
  };
  return group;
}

/* -------------------------------------------------- RTX 5090 旗舰显卡 */

export function buildGPU() {
  const group = new THREE.Group();
  const g = new THREE.Group();
  group.add(g);

  const shroudMat = std({ color: 0x121316, metalness: 0.42, roughness: 0.58, roughnessMap: noiseTex(128, 0.6, 0.2, 23, { repeat: [2, 2] }), envMapIntensity: 0.75 });
  const trimMat = std({ color: 0x2c3037, metalness: 0.85, roughness: 0.36, envMapIntensity: 1.0 });
  const bladeMat = std({ color: 0x1d2025, metalness: 0.35, roughness: 0.46, envMapIntensity: 0.8 });
  const hubMat = std({ color: 0x3a3f47, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.1 });

  // main body
  g.add(mk(rbox(0.9, 0.31, 0.13, 0.035, 4), shroudMat, {}));
  // angular top / bottom slabs
  g.add(mk(rbox(0.86, 0.045, 0.1, 0.016, 2), trimMat, { y: 0.15, z: -0.022 }));
  g.add(mk(rbox(0.86, 0.03, 0.09, 0.012, 2), trimMat, { y: -0.155, z: 0.005 }));
  // backplate
  g.add(mk(rbox(0.84, 0.25, 0.014, 0.02, 3), trimMat, { z: -0.074 }));
  g.add(mk(rbox(0.6, 0.02, 0.006, 0.004, 1), shroudMat, { z: -0.082, cast: false }));
  // PCIe gold fingers
  const gold = std({ color: 0xffc24d, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
  g.add(mk(rbox(0.34, 0.022, 0.012, 0.003, 1), gold, { x: 0.06, y: -0.172, z: 0 }));

  // front fan plate & rings
  g.add(mk(rbox(0.88, 0.27, 0.022, 0.02, 3), shroudMat, { z: 0.062 }));
  const fans = [];
  const fanXs = [-0.29, 0, 0.29];
  for (let fi = 0; fi < fanXs.length; fi++) {
    const cx = fanXs[fi];
    const cy = -0.008;
    // shroud ring
    g.add(mk(cyl(0.142, 0.146, 0.03, 44, true), trimMat, { x: cx, y: cy, z: 0.07, rx: Math.PI / 2 }));
    g.add(mk(torus(0.142, 0.011, 8, 44), trimMat, { x: cx, y: cy, z: 0.084 }));
    // dark backing disc
    g.add(mk(new THREE.CircleGeometry(0.138, 40), basic({ color: 0x050608 }), { x: cx, y: cy, z: 0.0735, cast: false }));

    const fan = new THREE.Group();
    fan.position.set(cx, cy, 0.079);
    // hub
    fan.add(mk(cyl(0.048, 0.048, 0.026, 28), hubMat, { rx: Math.PI / 2 }));
    fan.add(mk(cyl(0.03, 0.03, 0.032, 24), trimMat, { rx: Math.PI / 2 }));
    fan.add(mk(new THREE.CircleGeometry(0.017, 20), basic({ color: 0x9dff3a, toneMapped: false }), { z: 0.0165, cast: false }));
    // curved blades
    const bladeGeo = rbox(0.108, 0.036, 0.006, 0.003, 1);
    for (let b = 0; b < 9; b++) {
      const holder = new THREE.Group();
      holder.rotation.z = (b / 9) * TAU;
      const blade = mk(bladeGeo, bladeMat, { x: 0.088, z: 0.002, rz: 0.62 });
      holder.add(blade);
      fan.add(holder);
    }
    g.add(fan);
    fans.push({ fan, dir: fi === 1 ? -1 : 1, cx, cy });
  }

  // side light bar (top edge) + accent glow
  const barMat = basic({ color: 0x7dff9a, toneMapped: false });
  g.add(mk(rbox(0.82, 0.012, 0.012, 0.004, 1), barMat, { y: 0.173, z: 0.052, cast: false }));
  g.add(mk(rbox(0.82, 0.008, 0.008, 0.003, 1), barMat, { y: 0.163, z: 0.066, cast: false }));
  const barGlows = [];
  for (const x of [-0.27, 0, 0.27]) {
    const gl = glowSprite('#7dff9a', 0.34, 0.5);
    gl.position.set(x, 0.185, 0.07);
    g.add(gl);
    barGlows.push(gl);
  }

  // top "GEFORCE RTX 5090" lightplate
  const plateTex = tex(512, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 38px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GEFORCE', 8, h / 2 + 2);
    ctx.fillStyle = '#7dff9a';
    ctx.fillText('RTX 5090', 210, h / 2 + 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('32GB GDDR7', w - 8, h / 2 + 4);
  });
  const plateMat = basic({ map: plateTex, transparent: true, toneMapped: false, depthWrite: false });
  g.add(mk(new THREE.PlaneGeometry(0.5, 0.062), plateMat, { x: -0.1, y: 0.1745, z: -0.03, rx: -Math.PI / 2, cast: false }));

  // 12V-2x6 power connector
  g.add(mk(rbox(0.09, 0.036, 0.036, 0.008, 2), std({ color: 0x0a0b0d, roughness: 0.5 }), { x: 0.32, y: 0.172, z: -0.03 }));

  g.rotation.x = -0.12;
  g.rotation.y = 0.2;
  group.position.y = 0.01;

  group.userData.tick = (dt, t) => {
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      f.fan.rotation.z += dt * f.dir * (10.5 + Math.sin(t * 2.2 + i) * 1.4);
    }
    const hue = (t * 0.2) % 1;
    barMat.color.setHSL(hue, 0.95, 0.6);
    for (let i = 0; i < barGlows.length; i++) {
      const hue2 = (t * 0.2 + i * 0.08) % 1;
      barGlows[i].material.color.setHSL(hue2, 0.9, 0.6);
      barGlows[i].material.opacity = 0.4 + 0.14 * Math.sin(t * 3.2 + i);
    }
  };
  return group;
}
