// Shader warm-up for gift models.
//
// Every gift is built from its own materials, so the first frame that draws a gift makes
// WebGL compile + link its shader programs synchronously — 100–300 ms (up to ~3 s for the
// heaviest ones) of frozen main thread right as the gift pops out of the box. That is the
// "stutter on some gifts" players see: it happens the first time a gift appears, not on
// repeats.
//
// GiftWarmer builds each gift once in a private, never-rendered scene and calls
// renderer.compileAsync() against the real stage scene (same lights / environment / shadow
// state as the reveal). The browser links the programs in parallel; afterwards the reveal
// builds the gift normally and three's program cache (keyed by material parameters) hands
// back the already-linked program, so the first rendered frame only uploads a few small
// textures and geometries.
//
// The stage draws the scene through an EffectComposer (RenderPass → UnrealBloom → OutputPass),
// so scene materials are compiled for a linear half-float render target with tone mapping
// disabled; OutputPass applies ACES + sRGB. Shader program cache keys include both of those,
// so the warm-up compile must run with a non-null render target bound — otherwise it links
// the "direct to screen" variants the game never draws.
//
// MeshDepthMaterial programs used by the directional shadow pass are warmed the same way:
// three picks a depth material per mesh from its material's side / map / alphaTest, so the
// shadow-casting meshes are temporarily swapped to that depth material for a second compile.
//
// Warmed-up materials are intentionally NOT disposed: disposing releases the cached
// program. They are dropped from the warm scene and left to GC (no GPU buffers were ever
// uploaded for them).
import * as THREE from 'three';
import { GIFTS } from './data.js';
import { buildGift } from './gifts/index.js';

const nextTick = () => new Promise((r) => setTimeout(r, 0));

// Same mapping WebGLShadowMap uses for non-VSM shadow types.
const SHADOW_SIDE = {
  [THREE.FrontSide]: THREE.BackSide,
  [THREE.BackSide]: THREE.FrontSide,
  [THREE.DoubleSide]: THREE.DoubleSide,
};

function depthMaterialFor(src, cache) {
  let dm = cache.get(src);
  if (dm) return dm;
  dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dm.side = src.shadowSide ?? SHADOW_SIDE[src.side] ?? src.side;
  dm.map = src.map || null;
  dm.alphaMap = src.alphaMap || null;
  dm.alphaTest = src.alphaTest || 0;
  cache.set(src, dm);
  return dm;
}

export class GiftWarmer {
  constructor(stage, assets) {
    this.stage = stage;
    this.assets = assets;
    this.renderer = stage.renderer;
    this.scene = new THREE.Scene();
    // 1×1 stand-in for the composer's intermediate buffer: only its "is a render target"
    // state matters for program cache keys.
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.done = new Set();
    this.pending = new Map();
    this.queue = GIFTS.slice();
    this._pumping = false;
  }

  /** True once every gift's programs have been linked. */
  get complete() {
    return this.done.size >= GIFTS.length;
  }

  /** Number of gifts still waiting. */
  get remaining() {
    return GIFTS.length - this.done.size;
  }

  /**
   * Start compiling one gift's materials (no-op if already done or in flight).
   * Resolves when the programs are linked (or skipped on error).
   */
  warm(gift) {
    if (!gift || this.done.has(gift.id)) return Promise.resolve();
    const inflight = this.pending.get(gift.id);
    if (inflight) return inflight;
    const job = (async () => {
      let orn = null;
      let swapped = null;
      const renderer = this.renderer;
      const prevTarget = renderer.getRenderTarget();
      // compileAsync() calls compile() synchronously before returning its promise, so the
      // target only has to be bound for that call; restore it right away for the frame loop.
      const compile = () => {
        let promise;
        renderer.setRenderTarget(this.target);
        try {
          promise = renderer.compileAsync(this.scene, this.stage.camera, this.stage.scene);
        } finally {
          renderer.setRenderTarget(prevTarget);
        }
        return promise;
      };
      try {
        orn = buildGift(gift, this.assets);
        this.scene.add(orn);
        // 1) colour pass materials
        await compile();
        // 2) shadow pass depth materials for every shadow-casting mesh
        const cache = new Map();
        swapped = [];
        orn.traverse((o) => {
          if (!o.isMesh || !o.castShadow || !o.material) return;
          if (Array.isArray(o.material)) {
            swapped.push([o, o.material, o.material.map((m) => depthMaterialFor(m, cache))]);
          } else {
            swapped.push([o, o.material, depthMaterialFor(o.material, cache)]);
          }
          o.material = swapped[swapped.length - 1][2];
        });
        if (swapped.length) await compile();
      } catch (err) {
        console.warn('[prewarm] skipped', gift.id, err);
      } finally {
        if (swapped) for (const [mesh, original] of swapped) mesh.material = original;
        if (orn) this.scene.remove(orn);
        this.pending.delete(gift.id);
        this.done.add(gift.id);
      }
    })();
    this.pending.set(gift.id, job);
    return job;
  }

  /** Warm a specific gift ahead of the background queue, on the next tick so the caller's
   *  frame (e.g. the click that collects the previous gift) is not made heavier. */
  prioritize(gift) {
    if (!gift || this.done.has(gift.id) || this.pending.has(gift.id)) return;
    setTimeout(() => this.warm(gift), 0);
  }

  /**
   * Background pass over the remaining gifts, one at a time, yielding to the frame loop
   * in between. `shouldRun()` gates the queue (e.g. only while the title / summary screen
   * is up, so the warm-up never fights active gameplay for the main thread).
   */
  start(shouldRun) {
    if (this._pumping) return;
    this._pumping = true;
    (async () => {
      try {
        while (this.queue.length) {
          if (shouldRun && !shouldRun()) {
            await new Promise((r) => setTimeout(r, 200));
            continue;
          }
          const gift = this.queue.shift();
          if (this.done.has(gift.id) || this.pending.has(gift.id)) continue;
          const job = this.warm(gift);
          await job;
          await nextTick();
        }
      } finally {
        this._pumping = false;
      }
    })();
  }
}
