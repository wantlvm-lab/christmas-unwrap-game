// Bootstrap: renderer, asset loading, input wiring, render loop.
import './fonts.css';
import './styles.css';
import * as THREE from 'three';
import { loadAssets } from './assets.js';
import { Stage } from './scene.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { GameAudio } from './audio.js';
import { GiftWarmer } from './prewarm.js';
import { GiftPreview } from './preview.js';
import { t, applyStaticI18n } from './i18n.js';

// Swap the static Chinese copy for English before the UI caches any elements.
applyStaticI18n();

const canvas = document.getElementById('stage');
const ui = new UI();
const audio = new GameAudio();

ui.setLoading(0.03, t('点亮圣诞彩灯…', 'Lighting up the Christmas lights…'));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
} catch (err) {
  console.error('[boot] WebGL unavailable', err);
  ui.setLoading(0, t('当前浏览器不支持 WebGL，请更换浏览器或开启硬件加速。', 'WebGL isn’t available in this browser — try another browser or enable hardware acceleration.'));
  throw err;
}

let stage = null;
let game = null;

const LINES = [
  [0.0, t('点亮圣诞彩灯…', 'Lighting up the Christmas lights…')],
  [0.3, t('铺开丝绒桌布…', 'Spreading the velvet tablecloth…')],
  [0.55, t('擦亮圣诞挂饰…', 'Polishing the ornaments…')],
  [0.82, t('系好最后一根丝带…', 'Tying the last ribbon…')],
];

loadAssets(renderer, (p) => {
  const overall = 0.06 + p * 0.9;
  let text = LINES[0][1];
  for (const [at, t] of LINES) if (p >= at) text = t;
  ui.setLoading(overall, text);
})
  .then((assets) => {
    stage = new Stage(canvas, assets, { renderer });
    game = new Game({ stage, assets, ui, audio });
    ui.setCollection(game.collection);
    window.__game = game;
    window.__ui = ui;
    window.__stage = stage;
    window.__audio = audio;

    // Pre-link every gift's shader programs during idle title/summary time so the first
    // reveal of a gift does not stall the frame while WebGL compiles its materials.
    const warmer = new GiftWarmer(stage, assets);
    game.warmer = warmer;
    window.__warmer = warmer;

    // Showcase 3D preview: the second WebGL stage is created on first use so boot / play keep
    // their existing cost until someone actually opens a card.
    let preview = null;
    ui.onDetailOpen = (gift) => {
      if (!preview) {
        preview = new GiftPreview(ui.el.detailCanvas, assets);
        window.__preview = preview;
      }
      preview.show(gift);
    };
    ui.onDetailClose = () => preview && preview.hide();

    wireInput();
    // Warm up shaders & render one frame behind the loading overlay
    stage.update(0.016, 0);
    stage.render();
    requestAnimationFrame(() => {
      stage.render();
      ui.setLoading(1, t('圣诞快乐', 'Merry Christmas'));
      ui.hideLoading();
      startLoop();
      warmer.start(() => game.state === 'title' || game.state === 'summary');
    });
  })
  .catch((err) => {
    console.error('[boot] asset load failed', err);
    ui.setLoading(0, t('资源加载失败，请检查网络后刷新重试。', 'Couldn’t load the assets — check your connection and refresh.'));
  });

/* ------------------------------------------------------------------ input */

function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

let activePointer = null;

function wireInput() {
  // Global mobile/desktop audio unlock on every gesture type iOS/Android WebKit honors
  // (touchstart/touchend/click are strictly required by iOS Safari & WeChat WKWebView).
  const gestureUnlock = () => audio.unlock();
  for (const ev of ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown']) {
    window.addEventListener(ev, gestureUnlock, { capture: true, passive: true });
  }
  document.addEventListener('WeixinJSBridgeReady', gestureUnlock, false);

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    if (!game) return;
    audio.unlock();
    const { x, y } = pointerPos(e);
    stage.setPointer((x / stage.width) * 2 - 1, -((y / stage.height) * 2 - 1));
    const handled = game.pointerDown(x, y);
    if (handled && game.dragging) {
      activePointer = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!game) return;
    const { x, y } = pointerPos(e);
    stage.setPointer((x / stage.width) * 2 - 1, -((y / stage.height) * 2 - 1));
    if (activePointer === e.pointerId) {
      game.pointerMove(x, y);
    } else if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      game.pointerMove(x, y);
    }
  });

  const finish = (e) => {
    if (!game) return;
    if (activePointer !== null && (e.pointerId === undefined || e.pointerId === activePointer)) {
      activePointer = null;
      game.pointerUp();
    }
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('lostpointercapture', finish);
  window.addEventListener('blur', () => {
    if (!game) return;
    activePointer = null;
    game.pointerUp();
  });

  // Buttons
  const el = ui.el;
  const click = (btn, fn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      btn.blur();
      fn();
    });
    btn.addEventListener('pointerenter', () => audio.hoverTick());
  };

  click(el.btnStart, () => {
    audio.uiClick();
    game.startRound();
  });
  el.reward.addEventListener('click', () => {
    audio.unlock();
    game.collectFromScreen();
  });
  click(el.btnReplay, () => {
    audio.uiClick();
    game.startRound();
  });
  click(el.btnHome, () => {
    audio.uiClick();
    game.enterTitle();
  });
  const openCollection = () => {
    audio.uiClick();
    ui.showCollection(game.collection);
  };
  click(el.btnCollection, openCollection);
  click(el.btnCollectionSummary, openCollection);
  click(el.btnCollectionClose, () => {
    audio.uiClick();
    ui.hideCollection();
  });
  // Tapping the dimmed backdrop outside the showcase panel also closes it.
  el.collection.addEventListener('pointerdown', (e) => {
    if (e.target === el.collection) ui.hideCollection();
  });

  // Showcase cards: owned cards open the live 3D preview, locked cards bounce + toast.
  // Delegate from `document`, NOT from #collection-body: on touch devices a click listener on
  // the scroll container makes Blink's touch adjustment retarget taps on the 10px backdrop gutter
  // to the scroller, so tapping beside the panel would no longer dismiss the showcase.
  document.addEventListener('click', (e) => {
    const card = e.target.closest ? e.target.closest('.col-card') : null;
    if (!card || !el.collectionBody.contains(card)) return;
    audio.unlock();
    if (card.classList.contains('is-owned')) {
      audio.uiClick();
      ui.openDetail(card.dataset.id);
    } else {
      audio.hoverTick();
      ui.openDetail(card.dataset.id);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    const card = e.target.closest ? e.target.closest('.col-card.is-owned') : null;
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    audio.unlock();
    audio.uiClick();
    ui.openDetail(card.dataset.id);
  });

  // 3D preview dialog: top-left back button + top-right close button + backdrop tap all return
  // to the showcase; drag on the canvas is handled in preview.js.
  const leaveDetail = () => {
    audio.uiClick();
    ui.closeDetail();
  };
  click(el.btnDetailBack, leaveDetail);
  click(el.btnDetailClose, leaveDetail);
  el.detail.addEventListener('pointerdown', (e) => {
    if (e.target === el.detail) ui.closeDetail();
  });
  click(el.btnSound, () => toggleMute());

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (!game) return;
    const k = e.key;
    if (ui.isCollectionOpen()) {
      // Showcase modal owns the keyboard: Esc / backdrop closes, no gameplay shortcuts leak through.
      if (k === 'Escape') {
        e.preventDefault();
        audio.uiClick();
        // Esc backs out one layer at a time: 3D preview first, then the showcase itself.
        if (ui.isDetailOpen()) ui.closeDetail();
        else ui.hideCollection();
      } else if (k === 'm' || k === 'M') {
        if (!e.repeat) {
          audio.unlock();
          toggleMute();
        }
      }
      return;
    }
    if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
      const ae = document.activeElement;
      if (ae && ae.tagName === 'BUTTON' && ae.offsetParent !== null) return; // let the focused button handle it
      e.preventDefault();
      if (e.repeat) return;
      audio.unlock();
      if (
        game.state === 'title' ||
        game.state === 'ready' ||
        game.state === 'lid' ||
        (game.state === 'reveal' && game.cardShown)
      ) {
        game.primaryAction();
      }
    } else if (k === 'm' || k === 'M') {
      if (e.repeat) return;
      audio.unlock();
      toggleMute();
    } else if (k === 'Escape') {
      if (e.repeat) return;
      if (game.state !== 'title' && game.state !== 'summary' && game.state !== 'boot') {
        audio.uiClick();
        game.enterTitle();
      }
    } else if (k === 'r' || k === 'R') {
      if (e.repeat) return;
      if (game.state === 'summary') {
        audio.unlock();
        audio.uiClick();
        game.startRound();
      }
    }
  });
}

let muted = false;
function toggleMute() {
  muted = !muted;
  audio.setMuted(muted);
  ui.setSoundMuted(muted);
}

/* ------------------------------------------------------------------- loop */

function startLoop() {
  let last = performance.now();
  let t = 0;
  let hidden = document.hidden;

  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    audio.setPaused(hidden);
    last = performance.now();
  });

  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (hidden || !stage || !game) return;
    t += dt;
    game.update(dt, t);
    stage.update(dt, t);
    stage.render();
  };
  requestAnimationFrame(frame);
}
