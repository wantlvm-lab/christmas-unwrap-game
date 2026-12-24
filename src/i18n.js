// Two-language layer: the browser's primary language picks Chinese (default) or English.
// `?lang=en` / `?lang=zh` overrides the browser preference (handy for sharing and tests).
const forced = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
const primary = ((navigator.languages && navigator.languages[0]) || navigator.language || 'zh').toLowerCase();
export const LANG = forced.startsWith('en') ? 'en' : forced.startsWith('zh') ? 'zh' : primary.startsWith('en') ? 'en' : 'zh';
export const IS_EN = LANG === 'en';

/** Pick the string for the active language. */
export const t = (zh, en) => (IS_EN ? en : zh);

/** Display fields for a gift: the other language's name becomes the subtitle. */
export function giftText(gift) {
  return IS_EN
    ? { name: gift.en, sub: gift.name, desc: gift.descEn || gift.desc }
    : { name: gift.name, sub: gift.en, desc: gift.desc };
}

/** Rarity tag + label for the active language. */
export function tierText(tier) {
  return IS_EN ? { tag: tier.enTag || tier.tag, label: tier.enLabel || tier.label } : { tag: tier.tag, label: tier.label };
}

// Canvas font stacks for in-model textures: Latin copy uses Arial, Chinese keeps the original stack.
export const sansFont = IS_EN ? 'Arial, "Helvetica Neue", sans-serif' : '"PingFang SC", "Microsoft YaHei", sans-serif';

/** Set ctx.font to `weight size px family`, shrinking the size until `text` fits maxWidth. */
export function fitFont(ctx, text, px, weight, family, maxWidth) {
  let size = px;
  for (;;) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth || size <= 10) break;
    size -= 1;
  }
  return size;
}

// English copy for the static DOM in index.html (elements are tagged with data-i18n* attributes).
const EN = {
  metaDesc: 'Unwrap the Magic — a cozy 3D browser mini game: slip off the ribbon, tear the wrapping paper and unwrap the Christmas surprise inside.',
  docTitle: 'Unwrap the Magic · Christmas Gift Unwrapping',
  stageAria: '3D Christmas gift boxes scene',
  loadingTitle: 'Wrapping your gifts',
  loadingHint: 'Lighting up the Christmas lights…',
  hudBrand: 'Unwrap the Magic',
  statGiftsTitle: 'Gifts opened',
  statGiftsLabel: 'Opened',
  statGiftsAria: 'Gifts opened',
  statGiftsUnit: '',
  statTimerTitle: 'Time left',
  statTimerUnit: 's',
  statScoreTitle: 'Score',
  statScoreLabel: 'Score',
  soundOffAria: 'Mute sound',
  soundTitle: 'Sound',
  titleH1: 'Unwrap<br /><span>the Magic</span>',
  titleSub: '圣诞拆礼夜',
  titleDesc: 'Slip off the ribbon, tear the wrapping, lift the lid —<br />and unwrap the Christmas surprise hidden inside.',
  btnStart: 'Start Unwrapping',
  btnCollection: 'My Collection',
  metaTime: '60 Seconds',
  metaEndless: 'Unlimited Unwraps',
  metaControl: 'Drag or Swipe',
  titleCredit: 'Real-time 3D · High-detail materials · Best with headphones',
  hintRibbon: 'Hold and slide to pull the ribbon',
  hintKeySpace: 'Space',
  tearLabel: 'Tear the wrapping',
  bowCueRibbon: 'Slide the ribbon',
  rewardGainLabel: 'This gift',
  rewardTap: 'Tap anywhere to continue',
  sumTiersAria: 'Rarity loot',
  sumScoreLabel: 'Round score',
  sumOpened: 'Gifts opened',
  sumGifts: 'Gift points',
  sumSpeed: 'Speed bonus',
  sumRare: 'Legendary · Hidden',
  btnReplay: 'Play Again',
  btnHome: 'Home',
  colEyebrow: 'Showcase',
  colTitle: 'My Collection',
  colSub:
    'Unlocked <strong id="collection-owned">0</strong> / <span id="collection-total">57</span> · <strong id="collection-draws">0</strong> opened in total',
  colCloseAria: 'Close collection',
  colCloseTitle: 'Close (Esc)',
  detailBackAria: 'Back to collection',
  detailBackTitle: 'Back to collection (Esc)',
  detailBack: 'Back',
  detailCloseAria: 'Close 3D preview',
  detailCloseTitle: 'Close (Esc)',
  detailCanvasAria: 'Gift 3D model preview',
  detailHint: 'Drag to rotate',
  detailOwned: 'Owned',
  detailPoints: 'Points',
  trollTitle: 'Ultimate Hidden · 24K',
  trollSub: 'LEGENDARY JACKPOT · PURE GOLD',
};

/** Swap index.html's static Chinese copy for English when the page is in English mode. */
export function applyStaticI18n() {
  if (!IS_EN) return;
  const root = document.documentElement;
  root.lang = 'en';
  document.title = EN.docTitle;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', EN.metaDesc);
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const v = EN[el.dataset.i18n];
    if (v != null) el.textContent = v;
  }
  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    const v = EN[el.dataset.i18nHtml];
    if (v != null) el.innerHTML = v;
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const v = EN[el.dataset.i18nAria];
    if (v != null) el.setAttribute('aria-label', v);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    const v = EN[el.dataset.i18nTitle];
    if (v != null) el.setAttribute('title', v);
  }
  root.classList.remove('i18n-pending');
}
