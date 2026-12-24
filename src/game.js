// Round flow: title -> 60s endless gifts (swipe ribbon -> tear paper -> open lid -> burst -> reveal -> collect) -> summary.
import * as THREE from 'three';
import {
  GAME_CONFIG,
  GIFTS,
  WRAP_DESIGNS,
  createGiftBag,
  shuffle,
} from './data.js';
import { t as T } from './i18n.js';
import { BASE_Y, PD, GiftBox } from './giftBox.js';
import { buildGift } from './gifts/index.js';
import { MAT_TOP } from './scene.js';
import { clamp, easeInCubic, easeOutBack, lerp } from './utils.js';

const _cue = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _tmp = new THREE.Vector3();

// Per-rarity burst FX (index = rarity level 1..5).
const TIER_FX = {
  1: { shake: 0.9, confetti: 90, power: 1.12, sparks: 34 },
  2: { shake: 1.05, confetti: 115, power: 1.18, sparks: 42 },
  3: { shake: 1.2, confetti: 140, power: 1.25, sparks: 52 },
  4: { shake: 1.45, confetti: 180, power: 1.34, sparks: 68 },
  5: { shake: 1.72, confetti: 230, power: 1.46, sparks: 88 },
};
const TIER_SPARK = {
  1: ['#ffe6a8', '#fff3d6', '#d8e4e0'],
  2: ['#9fd0ff', '#e6f2ff', '#ffe6a8'],
  3: ['#c9a2ff', '#e8d6ff', '#ffe6a8'],
  4: ['#ffd76a', '#fff0b8', '#ffb838', '#ffffff'],
  5: ['#ff86d9', '#ffd76a', '#7dffb2', '#7fd0ff', '#b487ff', '#ffffff'],
};
const TIER_CONFETTI = {
  2: ['#6db5ff', '#a8d8ff', '#ffffff', '#ffe6a8', '#ffd76a'],
  3: ['#c08bff', '#e0c4ff', '#ffd76a', '#fff0b8', '#6db5ff', '#ff86d9'],
  4: ['#ffd76a', '#ffe9a8', '#ffb838', '#fff6d8', '#f2c14e', '#ffffff'],
  5: ['#ff86d9', '#ffd76a', '#7dffb2', '#7fd0ff', '#b487ff', '#ff8a4a', '#ffffff'],
};

// Reveal framing: a larger hero floating above the box. The glow light is kept
// modest so white/pale gifts keep their surface detail instead of clipping.
export const ORN_SCALE = 1.45;
export const ORN_LIFT = 2.3;
export const ORN_LIGHT = 3.0;

export class Game {
  constructor({ stage, assets, ui, audio }) {
    this.stage = stage;
    this.assets = assets;
    this.ui = ui;
    this.audio = audio;
    this.warmer = null; // GiftWarmer, attached by main.js to pre-link gift shaders

    this.box = new GiftBox(stage, assets);
    this.box.onEntered = () => this._onBoxEntered();
    this.box.onUntieReady = () => this._onUntieReady();
    this.box.onTearProgress = (p) => this._onTearProgress(p);
    this.box.onPaperCleared = () => this._onPaperCleared();
    this.box.onLidOpened = () => this._onLidOpened();
    this.box.onBurst = () => this._onLidOpened();

    this.raycaster = new THREE.Raycaster();

    this.state = 'boot';
    this.designBag = [];
    this._bag = []; // shuffled gift bag for the current round (no repeats within a round)
    this.collection = this._loadCollection(); // giftId -> total times ever opened (persisted)
    this.currentGift = null;
    this._lastGiftId = null;
    this._lastDesignId = null;
    this.giftIndex = 0;
    this.opened = 0;
    this.legendaryCount = 0;
    this.rarityCounts = [0, 0, 0, 0, 0, 0];
    this._revealHold = 1.4;
    this.score = 0;
    this.timeLeft = GAME_CONFIG.ROUND_SECONDS;
    this.timerRunning = false;
    this.giftElapsed = 0;
    this.totals = { giftPoints: 0, speedPoints: 0 };
    this.currentGain = null;

    this.ornament = null;
    this.ornReveal = null;
    this.collectT = 0;
    this.collectFrom = new THREE.Vector3();
    this.revealTimer = 0;
    this.cardShown = false;
    this._rewardAge = 0;

    this.dragMode = null; // 'ribbon' | 'paper' | 'lid' | null
    this.dragging = false;
    this._ribbonDrag = null;
    this._lidDrag = null;
    this.guideHidden = false;
    this._hovering = false;
    this._lidHovering = false;
    this._lastCrackleP = 0;
    this._sparkleAcc = 0;
    this._bowCueOn = false;
    this._swipeOn = false;

    this.enterTitle();
  }

  /* ------------------------------------------------------------- title/home */

  enterTitle() {
    this._cleanupOrnament();
    this.ui.clearFx();
    this.state = 'title';
    this.timerRunning = false;
    this.dragMode = null;
    this.dragging = false;
    this._ribbonDrag = null;
    this._lidDrag = null;
    this.cardShown = false;
    this._hovering = false;
    this._lidHovering = false;
    this.stage.canvas.style.cursor = 'default';
    this.audio.stopAllLoops();

    this.ui.showTitle();
    this.stage.setViewMode('title');

    const design = WRAP_DESIGNS[Math.floor(Math.random() * WRAP_DESIGNS.length)];
    this.box.reset(design.id, design.ribbon);
    // On the title screen the box is simply wrapped and gently bobbing
    this.box.phase = 'ready';
  }

  startRound() {
    this._cleanupOrnament();
    this.ui.clearFx();
    this.audio.stopAllLoops();
    this.ui.hideTitle();
    this.ui.hideSummary();

    this.designBag = [];
    this._bag = [];
    this.currentGift = null;
    // _lastGiftId is intentionally kept across rounds so a new round never starts on the previous round's last gift.
    this._lastDesignId = null;
    this.giftIndex = 0;
    this.opened = 0;
    this.legendaryCount = 0;
    this.rarityCounts = [0, 0, 0, 0, 0, 0];
    this.score = 0;
    this.timeLeft = GAME_CONFIG.ROUND_SECONDS;
    this.timerRunning = false;
    this.giftElapsed = 0;
    this.totals = { giftPoints: 0, speedPoints: 0 };
    this.currentGain = null;
    this.dragMode = null;
    this.dragging = false;
    this._ribbonDrag = null;
    this._lidDrag = null;
    this.cardShown = false;
    this._hovering = false;
    this._lidHovering = false;

    this.ui.showHud();
    this.ui.setOpenedCount(0);
    this.ui.setScore(0);
    this.ui.setTimer(this.timeLeft);
    this.stage.setViewMode('play');

    this._beginGift();
  }

  _nextGift() {
    if (!this._bag.length) this._bag = createGiftBag(Math.random, this._lastGiftId, this.collection);
    const gift = this._bag.shift();
    this._lastGiftId = gift.id;
    return gift;
  }

  _nextDesign() {
    if (!this.designBag.length) {
      this.designBag = shuffle(WRAP_DESIGNS);
      if (this.designBag.length > 1 && this.designBag[0].id === this._lastDesignId) {
        this.designBag.push(this.designBag.shift());
      }
    }
    const design = this.designBag.shift();
    this._lastDesignId = design.id;
    return design;
  }

  _beginGift() {
    this.giftElapsed = 0;
    this.currentGain = null;
    this.currentGift = this._nextGift();
    // Compile this gift's shaders while the player is still untying the ribbon.
    if (this.warmer) this.warmer.prioritize(this.currentGift);
    this.cardShown = false;
    this.revealTimer = 0;
    this.collectT = 0;
    this.dragMode = null;
    this.dragging = false;
    this._ribbonDrag = null;
    this._lidDrag = null;
    this.guideHidden = false;
    this._hovering = false;
    this._lidHovering = false;
    this._lastCrackleP = 0;
    this.state = 'entering';
    this.stage.canvas.style.cursor = 'default';
    this.audio.stopAllLoops();

    const design = this._nextDesign();
    this.box.reset(design.id, design.ribbon);
    this.box.appear();

    this.ui.setOpenedCount(this.opened);
    this.ui.setTearMeter(false, 0);
    this.ui.setHint({ icon: 'i-pointer', text: '', key: '', off: true, pulse: false });
    this.stage.setViewMode('play');
  }

  /* ----------------------------------------------------------- box callbacks */

  _onBoxEntered() {
    if (this.state !== 'entering') return;
    this.state = 'ready';
    this.guideHidden = false;
    // First gift waits for the player's first gesture; subsequent gifts resume the 60s countdown immediately.
    if (this.giftIndex > 0 && this.timeLeft > 0) this.timerRunning = true;
    this.ui.setHint({
      icon: 'i-ribbon',
      text: T('按住滑动，抽开丝带', 'Hold and slide to pull the ribbon'),
      key: T('空格', 'Space'),
      off: false,
      pulse: true,
    });
  }

  _onUntieReady() {
    if (this.state !== 'untying') return;
    this.state = 'tearing';
    this.guideHidden = false;
    this._lastCrackleP = 0;
    this.ui.setHint({ icon: 'i-pointer', text: T('按住并拖动，撕开包装纸', 'Hold and drag to tear the wrapping paper'), key: '', off: false, pulse: true });
    this.ui.setTearMeter(true, 0, T('撕开包装纸', 'Tear the wrapping'));
  }

  _onTearProgress(p) {
    if (this.state !== 'tearing') return;
    const k = clamp(p / GAME_CONFIG.BURST_THRESHOLD, 0, 1);
    this.ui.setTearMeter(true, k, T('撕开包装纸', 'Tear the wrapping'));
    this.audio.setTearEnergy(0.2 + k * 0.8);
    if (p - this._lastCrackleP > 0.011) {
      this._lastCrackleP = p;
      this.audio.tearCrackle(0.45 + k * 0.55);
    }
  }

  _onPaperCleared() {
    if (this.state !== 'tearing') return;
    this.state = 'lid';
    this.dragMode = null;
    this.dragging = false;
    this._lidDrag = null;
    this.guideHidden = false;
    this._lidHovering = false;
    this.stage.canvas.style.cursor = 'grab';
    this.audio.paperClear();

    this.stage.shake(0.35);
    const gift = this.currentGift;
    this.stage.sparkles.emit({
      position: _tmp.set(0, BASE_Y + 1.48, 0.2),
      count: 22,
      colors: ['#ffe6a8', '#fff3d6', gift ? gift.glow : '#ffe6a8'],
      speed: 1.9,
      up: 0.65,
      spread: 0.6,
      life: 1.0,
      size: 0.2,
      gravity: -0.6,
    });

    // Warm hint of magic light peeking from inside the closed box
    const light = this.stage.ornamentLight;
    light.color.set(gift ? gift.glow : '#ffd49a');
    light.position.set(0, BASE_Y + 1.38, 0.28);
    light.intensity = 1.2;

    this.ui.setTearMeter(false, 0);
    this.ui.setSwipeGuide(false);
    this._swipeOn = false;
    this.ui.setHint({
      icon: 'i-gift',
      text: T('向上滑动或点击，掀开盒盖', 'Swipe up or click to lift the lid'),
      key: T('空格', 'Space'),
      off: false,
      pulse: true,
    });
  }

  _onLidOpened() {
    if (this.state !== 'lid' && this.state !== 'tearing') return;
    this.state = 'burst';
    this.dragMode = null;
    this.dragging = false;
    this._lidDrag = null;
    this._lidHovering = false;
    this.cardShown = false;
    this.revealTimer = 0;
    this.timerRunning = false;
    this.stage.canvas.style.cursor = 'default';
    this.audio.stopAllLoops();
    this.audio.popLid();

    const gift = this.currentGift || this._nextGift();
    const speedBonus = Math.max(
      0,
      Math.round((GAME_CONFIG.SPEED_WINDOW - this.giftElapsed) * GAME_CONFIG.SPEED_RATE),
    );
    this.currentGain = { gift, points: gift.points, speedBonus };
    const r = gift.rarity;
    const tfx = TIER_FX[r] || TIER_FX[1];
    const fxTier = gift.fx === 'troll' ? 5 : r;

    // Camera & FX — scale with rarity; hidden "troll" gift goes all-out first
    this.stage.setViewMode('reveal');
    this.stage.shake(fxTier === 5 && gift.fx === 'troll' ? 1.95 : tfx.shake);
    this.stage.confetti.burst(_tmp.set(0, BASE_Y + 1.82, 0.12), {
      count: gift.fx === 'troll' ? 250 : tfx.confetti,
      power: gift.fx === 'troll' ? 1.5 : tfx.power,
      floorY: MAT_TOP + 0.014,
      colors: TIER_CONFETTI[fxTier] || null,
    });
    this.stage.sparkles.emit({
      position: _tmp.set(0, BASE_Y + 1.98, 0.16),
      count: gift.fx === 'troll' ? 110 : tfx.sparks,
      colors: [...(TIER_SPARK[fxTier] || TIER_SPARK[1]), gift.glow],
      speed: 2.6 + fxTier * 0.16,
      up: 0.8 + fxTier * 0.04,
      spread: 0.5,
      life: 1.5,
      size: 0.22 + fxTier * 0.012,
      gravity: -1.1,
    });
    this._revealHold = gift.fx === 'troll' ? 2.0 : 1.4 + (r >= 4 ? 0.1 : 0);

    if (gift.fx === 'flash') {
      // 徕卡：咔嚓闪光灯
      this.ui.playFx('flash');
      this.audio.shutter(0.14);
    } else if (gift.fx === 'troll') {
      // 黄金热翔：先用满屏金光 + 彩虹粒子诈骗一下
      this.ui.playFx('troll');
      this.audio.trollFanfare();
      this.audio.sparkle(14, 0.1);
    }

    this.ui.setHint({ icon: 'i-pointer', text: '', key: '', off: true, pulse: false });
    this.ui.setTearMeter(false, 0);
    this.ui.setBowCue(false);
    this.ui.setSwipeGuide(false);
    this._bowCueOn = false;
    this._swipeOn = false;

    this._spawnRevealOrnament(gift);
  }

  _spawnRevealOrnament(gift) {
    this._cleanupOrnament();
    const orn = buildGift(gift, this.assets);
    const startY = 0.78;
    const targetY = BASE_Y + ORN_LIFT;
    orn.scale.setScalar(ORN_SCALE);
    orn.position.set(0, startY, 0);
    this.stage.scene.add(orn);
    this.ornament = orn;
    orn.userData.baseRy = orn.rotation.y;
    this.ornReveal = { t: 0, startY, targetY, scale: ORN_SCALE };
    this._sparkleAcc = 0;

    const light = this.stage.ornamentLight;
    light.color.set(gift.glow);
    light.position.set(0, targetY + 0.45, 1.35);
    light.intensity = 0;
  }

  _showReward() {
    const g = this.currentGain;
    if (!g) return;
    this.cardShown = true;
    this._rewardAge = 0;
    this.state = 'reveal';
    this.stage.canvas.style.cursor = 'pointer';
    const gift = g.gift;
    const r = gift.rarity;
    this.ui.showReward({
      gift,
      index: this.giftIndex,
      points: g.points,
      speedBonus: g.speedBonus,
    });
    this.audio.chime(r);
    this.audio.sparkle(3 + r * 2);
    this._recordGift(gift);

    this.totals.giftPoints += g.points;
    this.totals.speedPoints += g.speedBonus;
    if (r >= 4) this.legendaryCount += 1;
    this.rarityCounts[r] = (this.rarityCounts[r] || 0) + 1;
    this.score += g.points + g.speedBonus;
    this.ui.setScore(this.score, true);

    // High-rarity cards get an extra celebration pop around the item
    if (r >= 4 && this.ornament) {
      this.stage.shake(0.3 + (r - 4) * 0.25);
      this.stage.sparkles.emit({
        position: _tmp.copy(this.ornament.position),
        count: 34 + (r - 4) * 26,
        colors: TIER_SPARK[r],
        speed: 1.9,
        up: 0.7,
        spread: 0.55,
        life: 1.2,
        size: 0.22,
        gravity: -0.7,
      });
      this.audio.sparkle(6 + (r - 4) * 6, 0.12);
    }
  }

  collect() {
    if (this.state !== 'reveal' || !this.cardShown) return;
    this.cardShown = false;
    this._rewardAge = 0;
    this.state = 'collecting';
    this.collectT = 0;
    this.stage.canvas.style.cursor = 'default';
    this.audio.collect();
    this.ui.hideReward();
    this.ui.clearFx();
    this.opened += 1;
    this.ui.setOpenedCount(this.opened, true);
    if (this.ornament) {
      this.collectFrom.copy(this.ornament.position);
      const gift = this.currentGain ? this.currentGain.gift : null;
      this.stage.sparkles.emit({
        position: this.ornament.position,
        count: 28,
        colors: ['#ffe6a8', '#fff3d6', gift ? gift.glow : '#ffffff'],
        speed: 1.7,
        up: 0.45,
        spread: 0.45,
        life: 0.9,
        size: 0.2,
        gravity: 0.25,
      });
    }
  }

  collectFromScreen() {
    if (this.state !== 'reveal' || !this.cardShown || this._rewardAge < 0.22) return false;
    this.collect();
    return true;
  }

  /* -------------------------------------------------------------- time / end */

  _onTimeUp() {
    if (this.state === 'tearing' || this.state === 'lid') {
      // Time ran out mid-unwrap: pop the box open anyway so the effort counts.
      this.audio.stopAllLoops();
      this.dragMode = null;
      this.dragging = false;
      this._lidDrag = null;
      if (!this.box.forceOpen()) this._endRound();
      return;
    }
    if (this.state === 'entering' || this.state === 'ready' || this.state === 'untying') {
      this.dragMode = null;
      this.dragging = false;
      this._ribbonDrag = null;
      this._endRound();
    }
    // burst / reveal / collecting: finish this gift, then the round ends.
  }

  _endRound() {
    this.state = 'summary';
    this.timerRunning = false;
    this.dragMode = null;
    this.dragging = false;
    this._ribbonDrag = null;
    this._lidDrag = null;
    this.cardShown = false;
    this.box.endStroke();
    this.audio.stopAllLoops();
    this._cleanupOrnament();
    this.ui.clearFx();
    this.stage.canvas.style.cursor = 'default';

    this.ui.setHint({ icon: 'i-pointer', text: '', key: '', off: true, pulse: false });
    this.ui.setTearMeter(false, 0);
    this.ui.setBowCue(false);
    this.ui.setSwipeGuide(false);
    this._bowCueOn = false;
    this._swipeOn = false;
    this.ui.hideHud();

    const total = this.totals.giftPoints + this.totals.speedPoints;
    const prevBest = this._loadBest();
    const isNewBest = total > prevBest;
    const best = Math.max(prevBest, total);
    if (isNewBest) this._saveBest(best);

    this.ui.showSummary({
      opened: this.opened,
      legendaryCount: this.legendaryCount,
      rarityCounts: this.rarityCounts,
      hiddenCount: this.rarityCounts[5] || 0,
      score: total,
      best,
      isNewBest,
      giftPoints: this.totals.giftPoints,
      speedPoints: this.totals.speedPoints,
    });
    this.stage.setViewMode('summary');
    if (this.opened > 0) this.audio.success();
    else this.audio.timeUp();
  }

  _loadBest() {
    try {
      const v = parseInt(window.localStorage.getItem(GAME_CONFIG.BEST_SCORE_KEY) || '0', 10);
      return Number.isFinite(v) && v > 0 ? v : 0;
    } catch (err) {
      return 0;
    }
  }

  _saveBest(v) {
    try {
      window.localStorage.setItem(GAME_CONFIG.BEST_SCORE_KEY, String(v));
    } catch (err) {
      /* storage may be unavailable in private mode */
    }
  }

  /* ------------------------------------------------------------- collection */

  _loadCollection() {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.COLLECTION_KEY);
      const data = raw ? JSON.parse(raw) : null;
      const out = {};
      if (data && typeof data === 'object') {
        for (const g of GIFTS) {
          const n = data[g.id];
          if (Number.isFinite(n) && n > 0) out[g.id] = Math.floor(n);
        }
      }
      return out;
    } catch (err) {
      return {};
    }
  }

  _saveCollection() {
    try {
      window.localStorage.setItem(GAME_CONFIG.COLLECTION_KEY, JSON.stringify(this.collection));
    } catch (err) {
      /* storage may be unavailable in private mode */
    }
  }

  _recordGift(gift) {
    if (!gift) return;
    this.collection[gift.id] = (this.collection[gift.id] || 0) + 1;
    this._saveCollection();
  }

  _cleanupOrnament() {
    if (this.ornament) {
      this.stage.scene.remove(this.ornament);
      this.ornament = null;
    }
    this.ornReveal = null;
    this.stage.ornamentLight.intensity = 0;
  }

  /* ------------------------------------------------------------------ input */

  _ray(x, y) {
    const w = this.stage.width || window.innerWidth;
    const h = this.stage.height || window.innerHeight;
    _ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    this.raycaster.setFromCamera(_ndc, this.stage.camera);
    return this.raycaster;
  }

  /** Space / Enter: contextual primary action. */
  primaryAction() {
    if (this.state === 'title') {
      this.audio.unlock();
      this.audio.uiClick();
      this.startRound();
      return;
    }
    if (this.state === 'ready') {
      this._untie();
      return;
    }
    if (this.state === 'lid') {
      this._openLid();
      return;
    }
    if (this.state === 'reveal' && this.cardShown) {
      this.collect();
    }
  }

  _untie(pullDir = null) {
    if (this.state !== 'ready') return;
    this.audio.unlock();
    if (!this.timerRunning && this.timeLeft > 0) this.timerRunning = true;
    this.state = 'untying';
    this.dragMode = null;
    this.dragging = false;
    this._ribbonDrag = null;
    this._hovering = false;
    this.box.setBowHover(false);
    this.stage.canvas.style.cursor = 'default';
    this.audio.pluckBow();
    this.box.untie(pullDir);
    this.stage.sparkles.emit({
      position: this.box.getBowKnotWorld(_tmp),
      count: 18,
      colors: ['#ffe6a8', '#fff3d6', '#ffbfa8'],
      speed: 2.1,
      up: 0.7,
      spread: 0.45,
      life: 0.85,
      size: 0.18,
      gravity: -0.9,
    });
    this.ui.setTearMeter(false, 0);
    this.ui.setBowCue(false);
    this.ui.setSwipeGuide(false);
    this._bowCueOn = false;
    this._swipeOn = false;
    this.ui.setHint({ icon: 'i-ribbon', text: T('丝带抽开啦，准备撕包装纸…', 'Ribbon off — get ready to tear the paper…'), key: '', off: false, pulse: false });
  }

  _openLid(velBias = null) {
    if (this.state !== 'lid') return;
    this.audio.unlock();
    this.dragMode = null;
    this.dragging = false;
    this._lidDrag = null;
    this._lidHovering = false;
    this.box.setLidHover(false);
    this.box.openLid(velBias);
  }

  pointerHover(x, y) {
    if (this.state === 'title') {
      const hit = this.box.hitBow(this._ray(x, y));
      if (hit !== this._hovering) {
        this._hovering = hit;
        this.stage.canvas.style.cursor = hit ? 'pointer' : 'default';
        if (hit) this.audio.hoverTick();
      }
      return;
    }
    if (this.state === 'ready' && !this.dragging) {
      const hit = this.box.hitRibbon(this._ray(x, y));
      if (hit !== this._hovering) {
        this._hovering = hit;
        this.box.setBowHover(hit);
        this.stage.canvas.style.cursor = hit ? 'grab' : 'default';
        if (hit) this.audio.hoverTick();
      }
      return;
    }
    if (this._hovering) {
      this._hovering = false;
      this.box.setBowHover(false);
    }

    if (this.state === 'lid' && !this.dragging) {
      const hit = this.box.hitLid(this._ray(x, y));
      if (hit !== this._lidHovering) {
        this._lidHovering = hit;
        this.box.setLidHover(hit);
        this.stage.canvas.style.cursor = hit ? 'grab' : 'default';
        if (hit) this.audio.hoverTick();
      }
      return;
    }
    if (this._lidHovering) {
      this._lidHovering = false;
      this.box.setLidHover(false);
    }

    if (this.state === 'tearing' && !this.dragging) {
      const hit = this.box.pickPaper(this._ray(x, y));
      this.stage.canvas.style.cursor = hit ? 'grab' : 'default';
    } else if (this.dragging) {
      this.stage.canvas.style.cursor = 'grabbing';
    } else if (this.state === 'reveal' && this.cardShown) {
      this.stage.canvas.style.cursor = 'pointer';
    } else if (this.stage.canvas.style.cursor !== 'default') {
      this.stage.canvas.style.cursor = 'default';
    }
  }

  pointerDown(x, y) {
    if (this.state === 'reveal' && this.cardShown) {
      return this.collectFromScreen();
    }
    if (this.state === 'title') {
      if (this.box.hitBow(this._ray(x, y))) {
        this.audio.unlock();
        this.audio.uiClick();
        this.startRound();
        return true;
      }
      return false;
    }
    if (this.state === 'ready') {
      if (this.box.hitRibbon(this._ray(x, y))) {
        this.audio.unlock();
        if (!this.timerRunning && this.timeLeft > 0) this.timerRunning = true;
        this.dragMode = 'ribbon';
        this.dragging = true;
        this.guideHidden = true;
        this._ribbonDrag = {
          startX: x,
          startY: y,
          lastX: x,
          lastY: y,
          moved: 0,
          dirX: 1,
          dirY: 0,
          lastSparkle: this.box.ribbonPull,
        };
        this.stage.canvas.style.cursor = 'grabbing';
        this.ui.setTearMeter(true, this.box.ribbonPull, T('抽开丝带', 'Pull the ribbon'));
        this.audio.startRibbonPull();
        this.audio.setRibbonPullEnergy(0.25, this.box.ribbonPull);
        return true;
      }
      return false;
    }
    if (this.state === 'tearing') {
      const res = this.box.beginStroke(this._ray(x, y));
      if (res) {
        this.dragMode = 'paper';
        this.dragging = true;
        this.guideHidden = true;
        this.stage.canvas.style.cursor = 'grabbing';
        this.audio.startTear();
        this.audio.setTearEnergy(0.3);
        this.audio.tearCrackle(0.5);
        return true;
      }
      return false;
    }
    if (this.state === 'lid') {
      if (this.box.hitLid(this._ray(x, y))) {
        this.audio.unlock();
        this.dragMode = 'lid';
        this.dragging = true;
        this.guideHidden = true;
        this._lidDrag = {
          startX: x,
          startY: y,
          lastX: x,
          lastY: y,
          moved: 0,
          lastSparkle: this.box.lidLift,
        };
        this.stage.canvas.style.cursor = 'grabbing';
        this.ui.setTearMeter(true, this.box.lidLift, T('掀开盒盖', 'Lift the lid'));
        this.audio.startLidSlide();
        this.audio.setLidSlideEnergy(0.25, this.box.lidLift);
        return true;
      }
    }
    return false;
  }

  pointerMove(x, y) {
    if (this.state === 'ready' && this.dragMode === 'ribbon' && this._ribbonDrag) {
      const d = this._ribbonDrag;
      const dx = x - d.lastX;
      const dy = y - d.lastY;
      const step = Math.hypot(dx, dy);
      d.lastX = x;
      d.lastY = y;
      d.moved += step;
      if (step > 0.5) {
        d.dirX = lerp(d.dirX, dx / step, 0.35);
        d.dirY = lerp(d.dirY, dy / step, 0.35);
        const pullSpan = clamp(Math.min(this.stage.width, this.stage.height) * 0.22, 90, 175);
        const nextPull = clamp(this.box.ribbonPull + step / pullSpan, 0, 1);
        this.box.setRibbonPull(nextPull, d.dirX, d.dirY);
        this.ui.setTearMeter(true, nextPull, T('抽开丝带', 'Pull the ribbon'));
        this.audio.setRibbonPullEnergy(clamp(step / 16, 0.2, 1), nextPull);
        if (nextPull - d.lastSparkle > 0.22) {
          d.lastSparkle = nextPull;
          this.stage.sparkles.emit({
            position: this.box.getBowKnotWorld(_tmp),
            count: 5,
            colors: ['#ffe6a8', '#fff4dc'],
            speed: 1.2,
            up: 0.4,
            spread: 0.3,
            life: 0.55,
            size: 0.14,
            gravity: -0.4,
          });
        }
        if (nextPull >= 1) {
          this._untie({ x: d.dirX, y: d.dirY });
        }
      }
      return;
    }

    if (this.state === 'tearing' && this.dragMode === 'paper') {
      const res = this.box.strokeTo(this._ray(x, y));
      if (res && this.state === 'tearing') {
        const k = clamp(res.progress / GAME_CONFIG.BURST_THRESHOLD, 0, 1);
        this.audio.setTearEnergy(0.3 + k * 0.7);
      }
      return;
    }

    if (this.state === 'lid' && this.dragMode === 'lid' && this._lidDrag) {
      const d = this._lidDrag;
      const dx = x - d.lastX;
      const dy = y - d.lastY;
      const step = Math.hypot(dx, dy);
      d.lastX = x;
      d.lastY = y;
      d.moved += step;
      if (step > 0.5) {
        const liftSpan = clamp(Math.min(this.stage.width, this.stage.height) * 0.19, 78, 150);
        // Upward drag (-dy) lifts directly; sideways/diagonal drag also assists smoothly;
        // deliberate downward drag gently lowers the lid back.
        const deltaLift = (Math.max(0, -dy) + Math.abs(dx) * 0.45 - Math.max(0, dy) * 0.6) / liftSpan;
        const nextLift = clamp(this.box.lidLift + deltaLift, 0, 1);
        const tiltX = clamp((x - d.startX) / 140, -1, 1);
        this.box.setLidLift(nextLift, tiltX);
        this.ui.setTearMeter(true, nextLift, T('掀开盒盖', 'Lift the lid'));
        this.audio.setLidSlideEnergy(clamp(step / 14, 0.2, 1), nextLift);
        if (nextLift - d.lastSparkle > 0.2) {
          d.lastSparkle = nextLift;
          const gift = this.currentGift;
          this.stage.sparkles.emit({
            position: _tmp.set(0, BASE_Y + 1.38 + nextLift * 0.25, 0.45),
            count: 5,
            colors: ['#ffe6a8', '#fff4dc', gift ? gift.glow : '#ffe6a8'],
            speed: 1.3,
            up: 0.7,
            spread: 0.45,
            life: 0.65,
            size: 0.15,
            gravity: -0.35,
          });
        }
        if (nextLift >= 1) {
          this._openLid({ x: tiltX, y: 1 });
        }
      }
      return;
    }

    this.pointerHover(x, y);
  }

  pointerUp() {
    if (!this.dragging && !this.dragMode) return;
    const mode = this.dragMode;
    this.dragMode = null;
    this.dragging = false;

    if (mode === 'ribbon') {
      const d = this._ribbonDrag;
      this._ribbonDrag = null;
      this.audio.stopRibbonPull();
      if (this.state === 'ready') {
        if (d && d.moved < 12) {
          // Gentle tap nudge: tease the ribbon & keep the swipe guide visible
          this.box.nudgeRibbon();
          this.audio.ribbonTug();
          this.guideHidden = false;
          if (this.box.ribbonPull < 0.05) this.ui.setTearMeter(false, 0);
        } else if (this.box.ribbonPull >= 0.76) {
          this._untie(d ? { x: d.dirX, y: d.dirY } : null);
          return;
        } else {
          // Hold most of the loosened progress so a second short swipe finishes effortlessly
          const kept = this.box.ribbonPull * 0.85;
          this.box.setRibbonPull(kept);
          this.ui.setTearMeter(kept > 0.04, kept, T('抽开丝带', 'Pull the ribbon'));
        }
        this.stage.canvas.style.cursor = 'grab';
      }
      return;
    }

    if (mode === 'paper') {
      this.box.endStroke();
      this.audio.stopTear();
      if (this.state === 'tearing') this.stage.canvas.style.cursor = 'grab';
      return;
    }

    if (mode === 'lid') {
      const d = this._lidDrag;
      this._lidDrag = null;
      this.audio.stopLidSlide();
      if (this.state === 'lid') {
        // Quick tap/click OR lifted near halfway -> open the lid cleanly
        if ((d && d.moved < 14) || this.box.lidLift >= 0.45) {
          const tiltX = d ? clamp((d.lastX - d.startX) / 140, -1, 1) : 0;
          this._openLid({ x: tiltX, y: 1 });
          return;
        }
        const kept = this.box.lidLift * 0.25;
        this.box.setLidLift(kept, 0);
        this.ui.setTearMeter(false, 0);
        this.guideHidden = false;
        this.stage.canvas.style.cursor = 'grab';
      }
    }
  }

  /* ----------------------------------------------------------------- update */

  update(dt, t) {
    // Timer
    if (this.timerRunning) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (
        this.state === 'entering' ||
        this.state === 'ready' ||
        this.state === 'untying' ||
        this.state === 'tearing' ||
        this.state === 'lid'
      ) {
        this.giftElapsed += dt;
      }
      this.ui.setTimer(this.timeLeft);
      if (this.timeLeft <= 0) this._onTimeUp();
    }

    // Roll callbacks out of the box
    this.box.update(dt, t);

    // Warm glow spilling out of the box as the player lifts the lid
    if (this.state === 'lid') {
      const light = this.stage.ornamentLight;
      const targetI = 1.2 + this.box.lidLiftVis * 5.2 + this.box.lidHoverK * 0.9 + Math.sin(t * 3.1) * 0.25;
      light.intensity += (targetI - light.intensity) * Math.min(1, dt * 8);
      light.position.set(0, BASE_Y + 1.38 + this.box.lidLiftVis * 0.24, 0.32);
    }

    // Reveal animation
    if (this.ornament && this.ornReveal) {
      const r = this.ornReveal;
      const light = this.stage.ornamentLight;
      const orn = this.ornament;
      const gift = this.currentGain ? this.currentGain.gift : null;
      const fxEnv = { sparkles: this.stage.sparkles };
      if (this.state === 'burst' || this.state === 'reveal') {
        r.t += dt;
        const k = easeOutBack(clamp(r.t / 0.95, 0, 1), 1.1);
        let y = lerp(r.startY, r.targetY, k);
        if (r.t > 0.95) y += Math.sin((r.t - 0.95) * 1.9) * 0.055;
        orn.position.y = y;
        // Showcase sway around each gift's hero angle so the front stays readable
        const baseRy = orn.userData.baseRy || 0;
        orn.rotation.y = baseRy + Math.sin(r.t * 0.85) * 0.62;
        if (orn.userData.tick) orn.userData.tick(dt, r.t, fxEnv);
        const tierK = gift ? 1 + (gift.rarity - 1) * 0.1 : 1;
        const baseI = ORN_LIGHT * tierK;
        const targetIntensity = r.t < 0.95 ? baseI * 1.25 * clamp(r.t / 0.6, 0, 1) : baseI + Math.sin(t * 2.3) * 0.35;
        light.intensity += (targetIntensity - light.intensity) * Math.min(1, dt * 6);

        // Sparkle drift around the ornament
        this._sparkleAcc += dt;
        const ringEvery = 0.085;
        if (this._sparkleAcc > ringEvery && r.t > 0.3) {
          this._sparkleAcc = 0;
          const a = Math.random() * Math.PI * 2;
          const aura = (orn.userData.auraR || 0.56) * (ORN_SCALE / 1.2);
          const rr = aura * (0.86 + Math.random() * 0.42);
          _tmp.set(
            orn.position.x + Math.cos(a) * rr,
            orn.position.y + (Math.random() - 0.35) * 0.7,
            orn.position.z + Math.sin(a) * rr * 0.6 + 0.15,
          );
          const tier = gift ? gift.rarity : 1;
          this.stage.sparkles.emit({
            position: _tmp,
            count: 1,
            colors: [gift ? gift.glow : '#ffe6a8', ...(TIER_SPARK[tier] || TIER_SPARK[1]), '#ffffff'],
            speed: 0.32,
            up: 0.55,
            spread: 0.12,
            life: 1.15,
            size: 0.17,
            sizeJitter: 0.5,
            gravity: 0.28,
            drag: 0.4,
          });
        }

        if (this.state === 'burst') {
          this.revealTimer += dt;
          if (this.revealTimer >= this._revealHold) this._showReward();
        } else if (this.state === 'reveal' && this.cardShown) {
          this._rewardAge += dt;
        }
      } else if (this.state === 'collecting') {
        this.collectT += dt;
        r.t += dt;
        if (orn.userData.tick) orn.userData.tick(dt, r.t, fxEnv);
        const ck = clamp(this.collectT / 0.62, 0, 1);
        const e = easeInCubic(ck);
        orn.position.set(
          this.collectFrom.x,
          this.collectFrom.y + e * 2.4,
          this.collectFrom.z - e * 0.35,
        );
        orn.rotation.y += dt * (0.6 + e * 11);
        orn.scale.setScalar(r.scale * Math.max(0.02, 1 - e * 0.94));
        light.intensity = Math.max(0, light.intensity * Math.max(0, 1 - dt * 5));
        if (ck >= 1) {
          this._cleanupOrnament();
          if (this.timeLeft <= 0) {
            this._endRound();
          } else {
            this.giftIndex += 1;
            this._beginGift();
          }
        }
      }
    }

    // 3D-anchored UI cues
    const wantRibbonCue = this.state === 'ready' && !this.guideHidden;
    const wantPaperSwipe = this.state === 'tearing' && !this.guideHidden;
    const wantLidCue = this.state === 'lid' && !this.guideHidden;

    if (wantRibbonCue) {
      const p = this.box.getBowKnotWorld(_cue);
      const s = this.stage.project(p);
      this.ui.setBowCue(true, s.x, s.y - 22, { label: T('滑开丝带', 'Slide the ribbon'), pillOnly: true });
      this.ui.setSwipeGuide(true, s.x, s.y + 4, -6, { compact: false });
      this._bowCueOn = true;
      this._swipeOn = true;
    } else if (wantLidCue) {
      const p = this.box.getLidTopWorld(_cue);
      const s = this.stage.project(p);
      this.ui.setBowCue(true, s.x, s.y - 46, { label: T('上滑掀开盒盖', 'Swipe up to lift the lid'), pillOnly: true });
      this.ui.setSwipeGuide(true, s.x, s.y + 18, -90, { compact: true });
      this._bowCueOn = true;
      this._swipeOn = true;
    } else if (wantPaperSwipe) {
      if (this._bowCueOn) {
        this.ui.setBowCue(false);
        this._bowCueOn = false;
      }
      _cue.set(-0.12, BASE_Y + 0.86, PD / 2 + 0.03);
      const s = this.stage.project(_cue);
      this.ui.setSwipeGuide(true, s.x, s.y, -4, { compact: false });
      this._swipeOn = true;
    } else {
      if (this._bowCueOn) {
        this.ui.setBowCue(false);
        this._bowCueOn = false;
      }
      if (this._swipeOn) {
        this.ui.setSwipeGuide(false);
        this._swipeOn = false;
      }
    }
  }
}
