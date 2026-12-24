// SSR 传说 — Rolex, Cybertruck, 1 kg gold bar.
import * as THREE from 'three';
import {
  TAU,
  basic,
  brushedTex,
  cyl,
  emitLocal,
  glowSprite,
  halo,
  lathe,
  mk,
  noiseTex,
  phys,
  rbox,
  sph,
  std,
  tex,
  torus,
} from './materials.js';
import { t as T, fitFont, sansFont } from '../i18n.js';

/* -------------------------------------------------- 劳力士绿水鬼（Submariner Date 116610LV） */

export function buildRolex() {
  const group = new THREE.Group();
  const watch = new THREE.Group();
  group.add(watch);

  // --- materials
  const steelPolish = phys({ color: 0xeef1f4, metalness: 1, roughness: 0.09, clearcoat: 0.45, clearcoatRoughness: 0.05, envMapIntensity: 1.9 });
  const steelBrush = std({ color: 0xb4bbc2, metalness: 1, roughness: 0.34, envMapIntensity: 1.2 });
  const steelMid = std({ color: 0xd6dbe0, metalness: 1, roughness: 0.2, envMapIntensity: 1.5 });
  const crownMat = std({ color: 0xe7ebee, metalness: 1, roughness: 0.16, envMapIntensity: 1.7, flatShading: true });
  const greenCeramic = phys({ color: 0x0a6a3a, metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.35 });
  const handSteel = std({ color: 0xf3f5f7, metalness: 1, roughness: 0.1, envMapIntensity: 1.8 });
  const lume = std({ color: 0xdff7ea, metalness: 0, roughness: 0.55, emissive: new THREE.Color(0x7dffc4), emissiveIntensity: 0.34 });

  // --- Oyster bracelet: closed loop of links from the 12 o'clock lugs around behind the case to the 6 o'clock lugs
  const AX = new THREE.Vector3(1, 0, 0);
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 0.23, 0.0],
      [0, 0.32, 0.004],
      [0, 0.43, -0.02],
      [0, 0.515, -0.1],
      [0, 0.53, -0.21],
      [0, 0.47, -0.31],
      [0, 0.35, -0.375],
      [0, 0.19, -0.405],
      [0, 0.0, -0.41],
      [0, -0.19, -0.405],
      [0, -0.35, -0.375],
      [0, -0.47, -0.31],
      [0, -0.53, -0.21],
      [0, -0.515, -0.1],
      [0, -0.43, -0.02],
      [0, -0.32, 0.004],
      [0, -0.23, 0.0],
    ].map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'catmullrom',
    0.5,
  );
  const LEN = curve.getLength();
  const N = Math.round(LEN / 0.043);
  const step = LEN / N;
  const centerLinkGeo = rbox(0.112, step * 1.16, 0.05, 0.016, 3);
  const outerLinkGeo = rbox(0.066, step * 1.1, 0.043, 0.014, 3);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    const P = curve.getPointAt(u);
    const T = curve.getTangentAt(u).normalize();
    const Xn = AX.clone();
    const Zn = new THREE.Vector3().crossVectors(Xn, T).normalize();
    const link = new THREE.Group();
    link.position.copy(P);
    link.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xn, T, Zn));
    link.add(mk(centerLinkGeo, steelPolish, {}));
    link.add(mk(outerLinkGeo, steelBrush, { x: 0.09 }));
    link.add(mk(outerLinkGeo, steelBrush, { x: -0.09 }));
    watch.add(link);
  }

  // solid end links + lugs joining the bracelet to the case
  const selCenter = rbox(0.112, 0.064, 0.054, 0.016, 3);
  const selOuter = rbox(0.066, 0.064, 0.046, 0.014, 3);
  const lugGeo = rbox(0.05, 0.09, 0.09, 0.018, 3);
  for (const sy of [-1, 1]) {
    watch.add(mk(selCenter, steelPolish, { y: sy * 0.262, z: -0.004 }));
    for (const sx of [-1, 1]) {
      watch.add(mk(selOuter, steelBrush, { x: sx * 0.09, y: sy * 0.262, z: -0.004 }));
      watch.add(mk(lugGeo, steelPolish, { x: sx * 0.086, y: sy * 0.216, z: -0.012 }));
    }
  }

  // --- watch head (centered on the dial axis, facing +Z)
  const head = new THREE.Group();
  watch.add(head);

  // mid case
  head.add(mk(cyl(0.206, 0.216, 0.098, 64), steelPolish, { rx: Math.PI / 2, z: -0.022 }));
  // caseback
  head.add(mk(cyl(0.16, 0.172, 0.02, 48), steelBrush, { rx: Math.PI / 2, z: -0.079 }));
  head.add(mk(torus(0.178, 0.008, 8, 64), steelPolish, { z: -0.07 }));
  // polished steel rim under the ceramic bezel
  head.add(mk(torus(0.263, 0.011, 10, 96), steelPolish, { z: 0.047 }));
  // ceramic bezel body (extruded ring)
  const bezelShape = new THREE.Shape();
  bezelShape.absarc(0, 0, 0.258, 0, TAU, false);
  const bezelHole = new THREE.Path();
  bezelHole.absarc(0, 0, 0.16, 0, TAU, true);
  bezelShape.holes.push(bezelHole);
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 3, curveSegments: 72 });
  head.add(mk(bezelGeo, greenCeramic, { z: 0.04 }));

  // --- engraved bezel insert (60-minute scale drawn on a ring decal that sits on the ceramic top face)
  const BEZ = 1024;
  const bc = BEZ / 2;
  const BR = 512;
  const bezK = BR / 0.256; // px per world unit (ring outer radius = 0.256 → 512 px)
  const bezTex = tex(BEZ, BEZ, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const R = (r) => r * bezK;
    const polar = (ang, r) => [bc + Math.sin(ang) * R(r), bc - Math.cos(ang) * R(r)];
    // emerald ceramic base
    const base = ctx.createLinearGradient(bc - BR, bc - BR, bc + BR, bc + BR);
    base.addColorStop(0, '#1fa864');
    base.addColorStop(0.3, '#12874f');
    base.addColorStop(0.55, '#0c6e40');
    base.addColorStop(0.82, '#084a2b');
    base.addColorStop(1, '#0a5a35');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(bc, bc, BR, 0, TAU);
    ctx.fill();
    // soft ceramic sheen sweep + bevel shading
    ctx.save();
    ctx.beginPath();
    ctx.arc(bc, bc, BR, 0, TAU);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const sh = ctx.createLinearGradient(bc - BR * 0.9, bc - BR * 0.9, bc + BR * 0.35, bc + BR * 0.35);
    sh.addColorStop(0, 'rgba(150,255,200,0)');
    sh.addColorStop(0.44, 'rgba(150,255,200,0.2)');
    sh.addColorStop(0.5, 'rgba(230,255,240,0.3)');
    sh.addColorStop(0.56, 'rgba(150,255,200,0.18)');
    sh.addColorStop(1, 'rgba(150,255,200,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    const edge = ctx.createRadialGradient(bc, bc, R(0.16), bc, bc, R(0.256));
    edge.addColorStop(0, 'rgba(0,20,10,0.5)');
    edge.addColorStop(0.07, 'rgba(0,20,10,0)');
    edge.addColorStop(0.84, 'rgba(0,20,10,0)');
    edge.addColorStop(0.94, 'rgba(160,255,205,0.2)');
    edge.addColorStop(1, 'rgba(0,20,10,0.4)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // platinum engraving with a dark shadow pass underneath for depth
    const emboss = (draw, col = '#eef4ef') => {
      ctx.save();
      ctx.translate(2.5, 3.5);
      ctx.fillStyle = 'rgba(0,22,12,0.72)';
      ctx.strokeStyle = 'rgba(0,22,12,0.72)';
      draw(ctx);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      draw(ctx);
      ctx.restore();
    };

    // 60-minute scale
    emboss((c) => {
      c.lineCap = 'butt';
      const line = (ang, r1, r2) => {
        c.beginPath();
        c.moveTo(...polar(ang, r1));
        c.lineTo(...polar(ang, r2));
        c.stroke();
      };
      for (let n = 1; n < 60; n++) {
        const ang = (n / 60) * TAU;
        if (n % 10 === 0) {
          c.lineWidth = 10;
          line(ang, 0.237, 0.252);
        } else if (n % 5 === 0) {
          c.lineWidth = 10;
          line(ang, 0.198, 0.252);
        } else {
          const long = n < 15;
          c.lineWidth = long ? 5.5 : 4.5;
          line(ang, long ? 0.208 : 0.224, 0.252);
        }
      }
    });

    // numerals 10 · 20 · 30 · 40 · 50 (tops pointing outward)
    emboss((c) => {
      c.font = `bold ${Math.round(R(0.04))}px "Arial Narrow", Arial, Helvetica, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (const n of [10, 20, 30, 40, 50]) {
        const ang = (n / 60) * TAU;
        const [x, y] = polar(ang, 0.199);
        c.save();
        c.translate(x, y);
        c.rotate(ang);
        c.fillText(String(n), 0, 0);
        c.restore();
      }
    });

    // 12 o'clock triangle marker
    emboss((c) => {
      const top = bc - R(0.252);
      const apex = bc - R(0.19);
      c.lineJoin = 'round';
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(bc - 60, top);
      c.lineTo(bc + 60, top);
      c.lineTo(bc, apex);
      c.closePath();
      c.stroke();
    });

    // luminous pearl inside the triangle
    const py = bc - R(0.223);
    const pr = R(0.0185);
    ctx.fillStyle = 'rgba(0,22,12,0.72)';
    ctx.beginPath();
    ctx.arc(bc + 2.5, py + 3.5, pr + 6, 0, TAU);
    ctx.fill();
    const ring = ctx.createLinearGradient(bc - pr, py - pr, bc + pr, py + pr);
    ring.addColorStop(0, '#ffffff');
    ring.addColorStop(0.5, '#d3dad6');
    ring.addColorStop(1, '#8e9894');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(bc, py, pr, 0, TAU);
    ctx.fill();
    const lumeG = ctx.createRadialGradient(bc - pr * 0.3, py - pr * 0.3, 1, bc, py, pr * 0.72);
    lumeG.addColorStop(0, '#ffffff');
    lumeG.addColorStop(0.6, '#e9fff4');
    lumeG.addColorStop(1, '#b9e6d2');
    ctx.fillStyle = lumeG;
    ctx.beginPath();
    ctx.arc(bc, py, pr * 0.72, 0, TAU);
    ctx.fill();
  });
  const bezelMat = std({ map: bezTex, metalness: 0.35, roughness: 0.16, envMapIntensity: 1.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  head.add(mk(new THREE.RingGeometry(0.162, 0.256, 128), bezelMat, { z: 0.0738, cast: false }));

  // --- dial: sunburst green (the "Hulk"), indices, date, crown & text
  const DIAL = 1024;
  const dc = DIAL / 2;
  const DR = 506;
  const DWR = 0.167;
  const dk = DR / DWR;
  const dialTex = tex(DIAL, DIAL, (ctx, w, h) => {
    const R = (r) => r * dk;
    const at = (ang, r) => [dc + Math.sin(ang) * R(r), dc - Math.cos(ang) * R(r)];
    ctx.clearRect(0, 0, w, h);
    // sunburst emerald base
    const bg = ctx.createRadialGradient(dc - 70, dc - 90, 10, dc, dc, R(DWR));
    bg.addColorStop(0, '#2e9b63');
    bg.addColorStop(0.28, '#157c4d');
    bg.addColorStop(0.62, '#0a603a');
    bg.addColorStop(1, '#042c1b');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(dc, dc, R(DWR) + 2, 0, TAU);
    ctx.fill();
    // sunburst rays + rim vignette
    ctx.save();
    ctx.beginPath();
    ctx.arc(dc, dc, R(DWR), 0, TAU);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const rays = 144;
    for (let i = 0; i < rays; i++) {
      if (i % 2) continue;
      const a0 = (i / rays) * TAU;
      const a1 = a0 + (TAU / rays) * 0.6;
      ctx.fillStyle = 'rgba(150,255,195,0.055)';
      ctx.beginPath();
      ctx.moveTo(dc, dc);
      ctx.lineTo(dc + Math.cos(a0) * R(0.17), dc + Math.sin(a0) * R(0.17));
      ctx.lineTo(dc + Math.cos(a1) * R(0.17), dc + Math.sin(a1) * R(0.17));
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const vg = ctx.createRadialGradient(dc, dc, R(0.1), dc, dc, R(DWR));
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.72, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,12,6,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // minute track
    ctx.strokeStyle = 'rgba(236,246,239,0.85)';
    ctx.lineWidth = R(0.0012);
    ctx.beginPath();
    ctx.arc(dc, dc, R(0.152), 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dc, dc, R(0.159), 0, TAU);
    ctx.stroke();
    for (let m = 0; m < 60; m++) {
      const ang = (m / 60) * TAU;
      ctx.lineWidth = m % 5 === 0 ? R(0.0022) : R(0.0011);
      ctx.beginPath();
      ctx.moveTo(...at(ang, 0.152));
      ctx.lineTo(...at(ang, 0.159));
      ctx.stroke();
    }

    // applied hour markers: platinum surround + lume plot
    const shadow = (draw) => {
      ctx.save();
      ctx.translate(2, 3);
      ctx.fillStyle = 'rgba(0,10,6,0.6)';
      draw(ctx);
      ctx.restore();
    };
    const platinum = (draw) => {
      const g = ctx.createLinearGradient(-R(0.02), -R(0.02), R(0.02), R(0.02));
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#cfd7d3');
      g.addColorStop(1, '#8d9893');
      ctx.fillStyle = g;
      draw(ctx);
    };
    const lumeFill = (draw) => {
      const g = ctx.createRadialGradient(-R(0.006), -R(0.008), 1, 0, 0, R(0.02));
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#e6fbf0');
      g.addColorStop(1, '#b5e2cd');
      ctx.fillStyle = g;
      draw(ctx);
    };
    const local = (hr, fn) => {
      const ang = (hr / 12) * TAU;
      const [x, y] = at(ang, 0.12);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      fn();
      ctx.restore();
    };
    const rrect = (c, x, y, ww, hh, rr) => {
      c.beginPath();
      c.roundRect(x, y, ww, hh, rr);
      c.fill();
    };
    // dots: 1,2,4,5,7,8,10,11
    for (const hr of [1, 2, 4, 5, 7, 8, 10, 11]) {
      local(hr, () => {
        shadow((c) => { c.beginPath(); c.arc(0, 0, R(0.0165), 0, TAU); c.fill(); });
        platinum((c) => { c.beginPath(); c.arc(0, 0, R(0.0155), 0, TAU); c.fill(); });
        lumeFill((c) => { c.beginPath(); c.arc(0, 0, R(0.0102), 0, TAU); c.fill(); });
      });
    }
    // rectangles: 6, 9 (radial bars)
    for (const hr of [6, 9]) {
      local(hr, () => {
        const wP = R(0.03), hP = R(0.048);
        shadow((c) => rrect(c, -wP / 2, -hP / 2, wP, hP, R(0.005)));
        platinum((c) => rrect(c, -wP / 2, -hP / 2, wP, hP, R(0.005)));
        const wL = R(0.0185), hL = R(0.036);
        lumeFill((c) => rrect(c, -wL / 2, -hL / 2, wL, hL, R(0.003)));
      });
    }
    // triangle: 12 (base outward, apex pointing to the center)
    local(0, () => {
      const tri = (hw, outer, inner) => (c) => {
        c.beginPath();
        c.moveTo(-hw, -outer);
        c.lineTo(hw, -outer);
        c.lineTo(0, inner);
        c.closePath();
        c.fill();
      };
      shadow(tri(R(0.019), R(0.025), -R(0.019)));
      platinum(tri(R(0.0175), R(0.024), -R(0.0195)));
      lumeFill(tri(R(0.011), R(0.0165), -R(0.0125)));
    });

    // date window at 3 o'clock
    {
      const dx = dc + R(0.117);
      const dw = R(0.036), dh = R(0.042);
      ctx.fillStyle = 'rgba(0,10,6,0.6)';
      ctx.beginPath();
      ctx.roundRect(dx - dw / 2 + 2, dc - dh / 2 + 3, dw, dh, R(0.005));
      ctx.fill();
      const fg = ctx.createLinearGradient(dx - dw / 2, dc - dh / 2, dx + dw / 2, dc + dh / 2);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.5, '#d9e0dc');
      fg.addColorStop(1, '#98a39e');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.roundRect(dx - dw / 2, dc - dh / 2, dw, dh, R(0.005));
      ctx.fill();
      ctx.fillStyle = '#f4f6f3';
      ctx.beginPath();
      ctx.roundRect(dx - dw / 2 + R(0.0035), dc - dh / 2 + R(0.0035), dw - R(0.007), dh - R(0.007), R(0.003));
      ctx.fill();
      ctx.fillStyle = '#0a0d0c';
      ctx.font = `bold ${Math.round(R(0.021))}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('24', dx, dc + 1);
    }

    // crown logo, ROLEX and Submariner texts
    ctx.fillStyle = '#f1f5f1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    {
      const cy = dc - R(0.064);
      const s = R(0.0175);
      const crown = (c) => {
        c.beginPath();
        c.moveTo(dc - s, cy + s * 0.4);
        c.lineTo(dc - s * 1.05, cy - s * 0.42);
        c.lineTo(dc - s * 0.5, cy - s * 0.04);
        c.lineTo(dc, cy - s * 0.72);
        c.lineTo(dc + s * 0.5, cy - s * 0.04);
        c.lineTo(dc + s * 1.05, cy - s * 0.42);
        c.lineTo(dc + s, cy + s * 0.4);
        c.closePath();
        c.fill();
        c.beginPath();
        c.arc(dc - s * 1.05, cy - s * 0.62, s * 0.17, 0, TAU);
        c.arc(dc, cy - s * 0.92, s * 0.17, 0, TAU);
        c.arc(dc + s * 1.05, cy - s * 0.62, s * 0.17, 0, TAU);
        c.fill();
        c.fillRect(dc - s * 1.08, cy + s * 0.52, s * 2.16, s * 0.2);
      };
      ctx.save();
      ctx.translate(1.5, 2.5);
      ctx.fillStyle = 'rgba(0,10,6,0.55)';
      crown(ctx);
      ctx.restore();
      ctx.fillStyle = '#f1f5f1';
      crown(ctx);
    }
    ctx.font = `bold ${Math.round(R(0.0225))}px Georgia, "Times New Roman", serif`;
    ctx.fillText('ROLEX', dc, dc - R(0.033));
    ctx.font = `bold ${Math.round(R(0.0135))}px Arial, Helvetica, sans-serif`;
    ctx.fillText('SUBMARINER', dc, dc + R(0.036));
    ctx.font = `${Math.round(R(0.0115))}px Arial, Helvetica, sans-serif`;
    ctx.fillText('1000ft = 300m', dc, dc + R(0.053));
    ctx.font = `${Math.round(R(0.0068))}px Arial, Helvetica, sans-serif`;
    ctx.fillStyle = 'rgba(241,245,241,0.92)';
    ctx.fillText('SUPERLATIVE CHRONOMETER', dc, dc + R(0.07));
    ctx.fillText('OFFICIALLY CERTIFIED', dc, dc + R(0.081));
    ctx.font = `bold ${Math.round(R(0.0064))}px Arial, Helvetica, sans-serif`;
    ctx.fillText('SWISS', dc - R(0.022), dc + R(0.146));
    ctx.fillText('MADE', dc + R(0.022), dc + R(0.146));
    ctx.beginPath();
    ctx.arc(dc, dc + R(0.1465), R(0.0032), 0, TAU);
    ctx.fill();
  });
  const dialMat = std({ map: dialTex, metalness: 0.26, roughness: 0.33, envMapIntensity: 0.85 });
  head.add(mk(new THREE.CircleGeometry(DWR, 96), dialMat, { z: 0.036, cast: false }));
  // rehaut ring between dial edge and bezel opening
  const rehaut = mk(cyl(0.161, 0.167, 0.036, 64, true), std({ color: 0x39423f, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.1, side: THREE.DoubleSide }), { rx: Math.PI / 2, z: 0.054, cast: false });
  head.add(rehaut);

  // crown guards + fluted Triplock crown (at 3 o'clock)
  head.add(mk(rbox(0.06, 0.036, 0.072, 0.012, 2), steelPolish, { x: 0.205, y: 0.048, z: -0.022, rz: 0.2 }));
  head.add(mk(rbox(0.06, 0.036, 0.072, 0.012, 2), steelPolish, { x: 0.205, y: -0.048, z: -0.022, rz: -0.2 }));
  head.add(mk(cyl(0.043, 0.043, 0.052, 16), crownMat, { x: 0.236, z: -0.022, rz: Math.PI / 2 }));
  head.add(mk(cyl(0.034, 0.039, 0.014, 28), steelPolish, { x: 0.267, z: -0.022, rz: Math.PI / 2 }));
  head.add(mk(cyl(0.012, 0.012, 0.006, 20), std({ color: 0xf0d27a, metalness: 1, roughness: 0.2 }), { x: 0.276, z: -0.022, rz: Math.PI / 2, cast: false }));

  // --- hands (pivoting groups at the dial centre)
  const handPivot = (z, build) => {
    const p = new THREE.Group();
    p.position.set(0, 0, z);
    build(p);
    head.add(p);
    return p;
  };
  // Mercedes hour hand
  const hourP = handPivot(0.05, (p) => {
    p.add(mk(rbox(0.024, 0.05, 0.007, 0.005, 1), handSteel, { y: 0.032 }));
    p.add(mk(rbox(0.012, 0.03, 0.009, 0.003, 1), lume, { y: 0.036, cast: false }));
    p.add(mk(torus(0.024, 0.009, 8, 28), handSteel, { y: 0.07 }));
    p.add(mk(torus(0.015, 0.0055, 6, 24), lume, { y: 0.07, cast: false }));
    p.add(mk(rbox(0.012, 0.024, 0.007, 0.004, 1), handSteel, { y: 0.094 }));
    p.add(mk(cyl(0.021, 0.021, 0.012, 20), handSteel, { rx: Math.PI / 2 }));
  });
  // long minute hand
  const minP = handPivot(0.057, (p) => {
    p.add(mk(rbox(0.018, 0.13, 0.007, 0.005, 1), handSteel, { y: 0.07 }));
    p.add(mk(rbox(0.008, 0.08, 0.009, 0.003, 1), lume, { y: 0.074, cast: false }));
    p.add(mk(cyl(0.02, 0.02, 0.012, 20), handSteel, { rx: Math.PI / 2 }));
  });
  // green-lumed seconds hand with lollipop pip
  const secMat = std({ color: 0xe9fff2, metalness: 0.7, roughness: 0.22, emissive: new THREE.Color(0x46e08c), emissiveIntensity: 0.35 });
  const secP = handPivot(0.064, (p) => {
    p.add(mk(rbox(0.006, 0.165, 0.004, 0.002, 1), secMat, { y: 0.066 }));
    p.add(mk(rbox(0.009, 0.04, 0.004, 0.003, 1), secMat, { y: -0.03 }));
    p.add(mk(cyl(0.0135, 0.0135, 0.005, 18), secMat, { y: 0.118, rx: Math.PI / 2 }));
    p.add(mk(cyl(0.022, 0.022, 0.010, 20), handSteel, { rx: Math.PI / 2 }));
  });

  // --- domed sapphire crystal + cyclops magnifier over the date
  const crystal = mk(sph(0.562, 48, 12, TAU, 0.3), phys({ color: 0xeaf6ff, metalness: 0, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.07, envMapIntensity: 1.6, depthWrite: false }), {
    rx: Math.PI / 2,
    z: -0.4629,
  });
  head.add(crystal);
  head.add(mk(torus(0.1655, 0.0042, 8, 72), steelPolish, { z: 0.0734, cast: false }));
  head.add(mk(sph(0.03, 24, 14), phys({ color: 0xdff2ff, metalness: 0, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.1, envMapIntensity: 1.6, depthWrite: false }), { x: 0.117, y: 0, z: 0.088, sz: 0.55 }));

  const lumeGlow = glowSprite('#8fffc8', 0.8, 0.05);
  lumeGlow.position.set(0, 0, 0.16);
  watch.add(lumeGlow);

  group.add(halo('#ffd76a', 1.3, 0.24));
  // pose: face toward the (slightly overhead) camera, crown side to camera-right
  watch.rotation.x = -0.2;
  group.rotation.y = -0.42;
  group.position.y = 0.03;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    // real-time hands
    const d = new Date();
    const ms = d.getMilliseconds() / 1000;
    const sec = d.getSeconds() + ms;
    const min = d.getMinutes() + sec / 60;
    const hr = (d.getHours() % 12) + min / 60;
    hourP.rotation.z = -(hr / 12) * TAU;
    minP.rotation.z = -(min / 60) * TAU;
    secP.rotation.z = -(sec / 60) * TAU;
    lumeGlow.material.opacity = 0.04 + 0.03 * Math.sin(t * 2.4);

    // rising golden particles
    if (env && env.sparkles) {
      emitAcc += dt;
      const stepE = 0.075;
      while (emitAcc > stepE) {
        emitAcc -= stepE;
        const a = Math.random() * TAU;
        const rr = 0.24 + Math.random() * 0.2;
        emitLocal(env, group, Math.cos(a) * rr, -0.35 + Math.random() * 0.55, Math.sin(a) * rr * 0.6 + 0.05, {
          count: 1,
          colors: ['#ffd76a', '#fff0b8', '#ffc24d', '#ffffff'],
          speed: 0.2,
          up: 0.5,
          spread: 0.08,
          life: 1.25,
          size: 0.13,
          gravity: -0.28,
          drag: 0.35,
        });
      }
    }
  };
  return group;
}

/* -------------------------------------------------- 特斯拉 Cybertruck（现成模型，CC BY 4.0） */

const CT_LENGTH_M = 5.683;
const CT_WIDTH_M = 2.0316;
const CT_TARGET_LEN = 1.34;

const CT_MAT = { STEEL: 0, GLASS: 1, RUBBER: 2, RIM: 3, INTERIOR: 4, TRIM: 5, TONNEAU: 6, LIGHT_F: 7, LIGHT_R: 8 };

/** 源模型整车是单个材质；按连通块把三角形重新分组为 9 种材质。 */
function classifyCybertruckPart(c) {
  const dx = c.max[0] - c.min[0], dy = c.max[1] - c.min[1], dz = c.max[2] - c.min[2];
  // 车轮区：前轴 z≈-1.68、后轴 z≈+1.96、轮心 y≈0.46
  if (c.max[1] <= 0.97 && c.min[0] >= -0.33 && c.max[0] <= 1.04) {
    const front = c.min[2] >= -2.16 && c.max[2] <= -1.2;
    const rear = c.min[2] >= 1.48 && c.max[2] <= 2.44;
    if (front || rear) return dy >= 0.78 ? CT_MAT.RUBBER : CT_MAT.RIM;
  }
  // 前后贯穿灯带
  if (dx > 0.8 && dy < 0.15 && c.max[2] < -2.6 && c.min[1] > 1.15) return CT_MAT.LIGHT_F;
  if (dx > 1.0 && dy < 0.08 && c.min[2] > 2.4 && c.min[1] > 0.9) return CT_MAT.LIGHT_R;
  // 货箱电动盖板
  if (dx > 1.0 && c.min[1] > 1.2 && c.min[2] >= 0.4 && c.max[2] <= 2.2 && c.tris >= 300) return CT_MAT.TONNEAU;
  // 前挡风 + 车顶整块玻璃
  if (dx > 0.9 && c.min[1] > 1.55 && c.min[2] >= -1.1 && c.max[2] <= 0.52 && c.tris >= 200) return CT_MAT.GLASS;
  // A 柱三角窗
  if (dx >= 0.1 && dx <= 0.18 && c.min[2] >= -0.82 && c.max[2] <= -0.72 && c.min[1] >= 1.22 && c.max[1] <= 1.66 && c.tris >= 20) return CT_MAT.GLASS;
  // 侧窗（前门 / 后门）、B 柱与窗下饰条
  if (dx < 0.12 && c.min[0] >= -0.26 && c.max[0] <= 0.98) {
    if (c.min[2] >= -0.71 && c.max[2] <= 0.13 && c.min[1] >= 1.29 && c.max[1] <= 1.71) return CT_MAT.GLASS;
    if (c.min[2] >= 0.21 && c.max[2] <= 1.16 && c.min[1] >= 1.23 && c.max[1] <= 1.75) return CT_MAT.GLASS;
    if (c.min[1] >= 1.25 && dy >= 0.35 && dz >= 0.15 && dz <= 0.22) return CT_MAT.TRIM;
    if (c.min[1] >= 1.2 && c.max[1] <= 1.36 && dy <= 0.09 && dz >= 0.9) return CT_MAT.TRIM;
  }
  // 雨刮饰板与后视镜壳
  if (dx > 0.95 && dy < 0.06 && c.min[2] >= -1.2 && c.max[2] <= -0.95 && c.min[1] > 1.5) return CT_MAT.TRIM;
  if ((c.min[0] < -0.26 || c.max[0] > 1.0) && c.min[1] >= 1.15 && c.max[1] <= 1.5 && c.min[2] > 0.9 && c.max[2] < 1.35) return CT_MAT.TRIM;
  // 座舱内饰（仪表台、座椅、方向盘、头枕）
  if (c.min[0] >= -0.13 && c.max[0] <= 0.84 && c.min[1] >= 0.5 && c.max[1] <= 1.76 && c.min[2] >= -0.86 && c.max[2] <= 1.31) return CT_MAT.INTERIOR;
  return CT_MAT.STEEL;
}

function splitCybertruckGeometry(geo) {
  const pos = geo.attributes.position.array;
  const idx = geo.index.array;
  const nV = geo.attributes.position.count;
  const parent = new Int32Array(nV);
  for (let i = 0; i < nV; i++) parent[i] = i;
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = find(idx[t]);
    let b = find(idx[t + 1]);
    if (a !== b) parent[b] = a;
    b = find(idx[t + 2]);
    const a2 = find(idx[t]);
    if (a2 !== b) parent[b] = a2;
  }
  // 每个连通块的三角形数与包围盒
  const comp = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(idx[t]);
    let c = comp.get(r);
    if (!c) {
      c = { tris: 0, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
      comp.set(r, c);
    }
    c.tris++;
    for (let k = 0; k < 3; k++) {
      const v = idx[t + k] * 3;
      const x = pos[v], y = pos[v + 1], z = pos[v + 2];
      if (x < c.min[0]) c.min[0] = x;
      if (x > c.max[0]) c.max[0] = x;
      if (y < c.min[1]) c.min[1] = y;
      if (y > c.max[1]) c.max[1] = y;
      if (z < c.min[2]) c.min[2] = z;
      if (z > c.max[2]) c.max[2] = z;
    }
  }
  const cls = new Map();
  for (const [r, c] of comp) cls.set(r, classifyCybertruckPart(c));
  const buckets = Array.from({ length: Object.keys(CT_MAT).length }, () => []);
  for (let t = 0; t < idx.length; t += 3) buckets[cls.get(find(idx[t]))].push(idx[t], idx[t + 1], idx[t + 2]);

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', geo.attributes.position);
  if (geo.attributes.normal) out.setAttribute('normal', geo.attributes.normal);
  if (geo.attributes.uv) out.setAttribute('uv', geo.attributes.uv);
  const outIdx = new Uint32Array(idx.length);
  let off = 0;
  for (let m = 0; m < buckets.length; m++) {
    if (!buckets[m].length) continue;
    outIdx.set(buckets[m], off);
    out.addGroup(off, buckets[m].length, m);
    off += buckets[m].length;
  }
  out.setIndex(new THREE.BufferAttribute(outIdx, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

export function buildCybertruck(assets) {
  const group = new THREE.Group();
  const car = new THREE.Group(); // 车头朝右前方 3/4 视角
  group.add(car);

  const src = assets && assets.gifts && assets.gifts.cybertruck;
  if (src) {
    // 现成模型：Nieve5677「Tesla Cybertruck 2025」（CC BY 4.0，经 aditano/tesla-studio 归一化轴向与长度）
    const model = src.clone(true);
    model.updateMatrixWorld(true);

    // 清理源模型：去掉悬在车顶上方的 3 个 48 面游离块，车身居中并拉宽到真实 2.03 m
    const allBox = new THREE.Box3().setFromObject(model);
    const allH = allBox.max.y - allBox.min.y;
    const stray = [];
    let mainMesh = null;
    let mainTris = 0;
    const bodyBox = new THREE.Box3();
    model.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      const tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const box = new THREE.Box3().setFromObject(o);
      if (tris < 500 && box.min.y > allBox.min.y + allH * 0.6) {
        stray.push(o);
        return;
      }
      bodyBox.union(box);
      if (tris > mainTris) {
        mainTris = tris;
        mainMesh = o;
      }
    });
    for (const o of stray) o.removeFromParent();

    const midX = (bodyBox.min.x + bodyBox.max.x) / 2;
    const cy = (bodyBox.min.y + bodyBox.max.y) / 2;
    const kx = CT_WIDTH_M / Math.max(1e-4, bodyBox.max.x - bodyBox.min.x);
    const S = CT_TARGET_LEN / CT_LENGTH_M;

    // --- materials
    const steelRough = brushedTex(0.62, 11);
    steelRough.repeat.set(3, 2);
    const steel = phys({
      color: 0xe2e6ea,
      metalness: 1,
      roughness: 0.36,
      roughnessMap: steelRough,
      envMapIntensity: 2.0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
      side: THREE.DoubleSide,
    });
    const glass = phys({
      color: 0x0b1117,
      metalness: 0.3,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.2,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rubber = std({ color: 0x111316, metalness: 0.0, roughness: 0.88, envMapIntensity: 0.45 });
    const rim = std({ color: 0x9ea5ad, metalness: 1.0, roughness: 0.3, envMapIntensity: 1.7 });
    const interior = std({ color: 0x1a1c1f, metalness: 0.1, roughness: 0.82, envMapIntensity: 0.5 });
    const trim = std({ color: 0x131518, metalness: 0.3, roughness: 0.58, envMapIntensity: 0.8 });
    const tonneau = std({ color: 0x15171a, metalness: 0.4, roughness: 0.5, envMapIntensity: 0.9, side: THREE.DoubleSide });
    const frontLight = std({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.15, roughness: 0.4, metalness: 0 });
    const rearLight = std({ color: 0x3a0606, emissive: 0xff2a1a, emissiveIntensity: 1.7, roughness: 0.4, metalness: 0 });
    const mats = [steel, glass, rubber, rim, interior, trim, tonneau, frontLight, rearLight];
    if (mainMesh) {
      mainMesh.geometry = splitCybertruckGeometry(mainMesh.geometry);
      mainMesh.material = mats;
    }
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      if (o !== mainMesh) o.material = steel;
    });

    const fit = new THREE.Group();
    fit.scale.set(S * kx, S, S);
    fit.position.y = -cy * S;
    model.position.x = -midX;
    fit.add(model);
    car.add(fit);

    // --- 灯带光晕（放在 car 局部坐标系，按归一化后的位置摆放）
    const toCar = (x, y, z) => new THREE.Vector3((x - midX) * kx * S, (y - cy) * S, z * S);
    const frontGlows = [];
    for (let i = 0; i < 5; i++) {
      const x = -0.1 + i * 0.235;
      const g = glowSprite('#dff2ff', 0.062, 0.26);
      g.position.copy(toCar(x, 1.25, -2.83));
      car.add(g);
      frontGlows.push(g);
    }
    const rearGlows = [];
    for (let i = 0; i < 5; i++) {
      const x = -0.16 + i * 0.26;
      const g = glowSprite('#ff3524', 0.058, 0.16);
      g.position.copy(toCar(x, 0.99, 2.8));
      car.add(g);
      rearGlows.push(g);
    }

    group.userData.tick = (dt, t) => {
      const k = 0.88 + 0.12 * Math.sin(t * 2.6);
      frontLight.emissiveIntensity = 0.85 + 0.45 * k;
      for (let i = 0; i < frontGlows.length; i++) frontGlows[i].material.opacity = 0.2 + 0.08 * Math.sin(t * 3.1 + i * 0.8);
      for (let i = 0; i < rearGlows.length; i++) rearGlows[i].material.opacity = 0.12 + 0.05 * Math.sin(t * 2.3 + i);
    };
  } else {
    // 应急占位：模型资源缺失时的不锈钢楔形车身
    const steel = phys({ color: 0xe2e6ea, metalness: 1, roughness: 0.3, envMapIntensity: 2.0 });
    const shape = new THREE.Shape();
    [
      [-0.5, -0.135],
      [0.48, -0.135],
      [0.5, -0.1],
      [0.495, -0.03],
      [-0.015, 0.205],
      [-0.5, 0.095],
      [-0.5, -0.1],
    ].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2, curveSegments: 1 });
    geo.translate(0, 0, -0.17);
    car.add(mk(geo, steel, { rz: Math.PI / 2, sx: 1.35 }));
  }

  car.rotation.y = -2.18;
  group.position.y = 0.02;
  group.scale.setScalar(1.06);
  group.add(halo('#bcd6ff', 1.4, 0.2));

  if (!group.userData.tick) group.userData.tick = () => {};
  return group;
}

/* -------------------------------------------------- 1 公斤 999.9 足金金条 */

export function buildGoldBar() {
  const group = new THREE.Group();
  const bar = new THREE.Group();
  group.add(bar);

  const mirrorGold = std({
    color: 0xffd24a,
    metalness: 0.92,
    roughness: 0.1,
    envMapIntensity: 2.6,
    emissive: new THREE.Color(0x8a4a00),
    emissiveIntensity: 0.55,
  });
  const goldTrim = std({ color: 0xffe07a, metalness: 1, roughness: 0.2, envMapIntensity: 2.2, emissive: new THREE.Color(0x6a3c00), emissiveIntensity: 0.4 });

  // tapered rounded brick
  const geo = rbox(0.64, 0.32, 0.32, 0.032, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, (y + 0.16) / 0.32));
    const fx = 1 - 0.22 * t;
    const fz = 1 - 0.36 * t;
    pos.setX(i, pos.getX(i) * fx);
    pos.setZ(i, pos.getZ(i) * fz);
  }
  geo.computeVertexNormals();
  bar.add(mk(geo, mirrorGold, {}));

  // top face engraved plate
  const engTex = tex(640, 300, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stamp = (txt, x, y, font, col, blur = 0) => {
      ctx.font = font;
      ctx.fillStyle = 'rgba(255,235,170,0.35)';
      ctx.fillText(txt, x + 2, y + 3);
      ctx.fillStyle = col;
      ctx.fillText(txt, x, y);
    };
    // outer stamped frame
    ctx.strokeStyle = 'rgba(110,66,4,0.7)';
    ctx.lineWidth = 7;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(255,235,170,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    stamp('999.9', w / 2, 108, '900 64px "Arial Black", Arial, sans-serif', 'rgba(104,62,4,0.88)');
    stamp(T('FINE GOLD · 足金', 'FINE GOLD · 999.9'), w / 2, 178, 'bold 31px "PingFang SC", "Microsoft YaHei", Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('1000 g', 150, 240, 'bold 36px Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('Au 999.9', w - 160, 240, 'bold 32px Arial, sans-serif', 'rgba(104,62,4,0.82)');
    stamp('No. 000026', w / 2, 244, 'bold 22px "Courier New", monospace', 'rgba(104,62,4,0.72)');
  });
  const plate = mk(
    new THREE.PlaneGeometry(0.44, 0.205),
    std({ map: engTex, transparent: true, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.9, depthWrite: false }),
    { y: 0.1608, rx: -Math.PI / 2, cast: false },
  );
  bar.add(plate);

  // front face engraving "999.9 1000g"
  const frontTex = tex(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '900 76px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,235,170,0.3)';
    ctx.fillText('999.9', 34, h / 2 + 6);
    ctx.fillStyle = 'rgba(104,62,4,0.8)';
    ctx.fillText('999.9', 30, h / 2 + 2);
    ctx.textAlign = 'right';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,235,170,0.3)';
    ctx.fillText('FINE GOLD 1000g', w - 28, h / 2 + 6);
    ctx.fillStyle = 'rgba(104,62,4,0.78)';
    ctx.fillText('FINE GOLD 1000g', w - 32, h / 2 + 2);
  });
  bar.add(
    mk(new THREE.PlaneGeometry(0.4, 0.125), std({ map: frontTex, transparent: true, metalness: 0.85, roughness: 0.42, envMapIntensity: 0.9, depthWrite: false }), {
      y: -0.012,
      z: 0.1608,
      cast: false,
    }),
  );

  // four static twinkle stars circling (sprites)
  const twinkles = [];
  for (let i = 0; i < 4; i++) {
    const s = glowSprite('#fff0b8', 0.16, 0.6);
    twinkles.push(s);
    group.add(s);
  }

  const haloGlow = halo('#ffd24a', 1.3, 0.28);
  group.add(haloGlow);

  bar.rotation.set(0.42, -0.38, -0.1);

  group.position.y = 0.02;
  group.rotation.y = 0.0;

  let emitAcc = 0;
  group.userData.tick = (dt, t, env) => {
    // twinkles orbit and shimmer
    for (let i = 0; i < twinkles.length; i++) {
      const a = t * 0.9 + (i / twinkles.length) * TAU;
      twinkles[i].position.set(Math.cos(a) * 0.4, 0.1 + Math.sin(a * 1.4 + i) * 0.22, Math.sin(a) * 0.22 + 0.1);
      const k = 0.5 + 0.5 * Math.sin(t * 4.2 + i * 1.7);
      twinkles[i].material.opacity = 0.25 + 0.6 * k;
      twinkles[i].scale.setScalar(0.1 + 0.12 * k);
    }
    if (env && env.sparkles) {
      emitAcc += dt;
      const step = 0.05;
      while (emitAcc > step) {
        emitAcc -= step;
        const a = Math.random() * TAU;
        const rr = 0.16 + Math.random() * 0.24;
        emitLocal(env, group, Math.cos(a) * rr, -0.08 + Math.random() * 0.16, Math.sin(a) * rr, {
          count: 1,
          colors: ['#ffd76a', '#fff3c4', '#ffb838', '#ffffff'],
          speed: 0.16,
          up: 0.75,
          spread: 0.05,
          life: 1.35,
          size: 0.11,
          gravity: -0.55,
          drag: 0.35,
        });
      }
    }
  };
  return group;
}
