// DOM HUD / overlay controller. All element lookups happen once here.
import { GIFTS, TIERS } from './data.js';
import { t, giftText, tierText } from './i18n.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Rough rendered width of a gift name in "CJK character" units (digits/latin ≈ half width).
function nameWeight(str) {
  let w = 0;
  for (const ch of str) w += ch.charCodeAt(0) > 0x2e7f ? 1 : ch === ' ' ? 0.3 : 0.56;
  return w;
}

export class UI {
  constructor() {
    this.el = {
      loading: $('loading'),
      loadingFill: $('loading-fill'),
      loadingText: $('loading-text'),
      hud: $('hud'),
      statGifts: $('stat-gifts'),
      gifts: $('hud-gifts'),
      statTimer: $('stat-timer'),
      timer: $('hud-timer'),
      statScore: document.querySelector('.stat--score'),
      score: $('hud-score'),
      btnSound: $('btn-sound'),
      soundIcon: $('sound-icon-use'),
      title: $('title-screen'),
      btnStart: $('btn-start'),
      playUi: $('play-ui'),
      hint: $('hint'),
      hintIcon: $('hint-icon-use'),
      hintText: $('hint-text'),
      hintKey: $('hint-key'),
      tearMeter: $('tear-meter'),
      tearLabel: $('tear-label'),
      tearPercent: $('tear-percent'),
      tearFill: $('tear-fill'),
      bowCue: $('bow-cue'),
      bowCueLabel: $('bow-cue-label'),
      swipeGuide: $('swipe-guide'),
      reward: $('reward-card'),
      rewardStars: $('reward-stars'),
      rewardTier: $('reward-tier'),
      rewardTierTag: $('reward-tier-tag'),
      rewardTierLabel: $('reward-tier-label'),
      rewardKicker: $('reward-kicker'),
      rewardName: $('reward-name'),
      rewardEn: $('reward-en'),
      rewardDesc: $('reward-desc'),
      rewardGain: $('reward-gain'),
      rewardBreakdown: $('reward-breakdown'),
      app: $('app'),
      summary: $('summary-screen'),
      summaryKicker: $('summary-kicker'),
      summaryTitle: $('summary-title'),
      summarySub: $('summary-sub'),
      summaryScore: $('summary-score'),
      summaryBest: $('summary-best'),
      sumGifts: $('sum-gifts'),
      sumSpeed: $('sum-speed'),
      sumRare: $('sum-rare'),
      sumOpened: $('sum-opened'),
      sumTiers: $('sum-tiers'),
      btnReplay: $('btn-replay'),
      btnHome: $('btn-home'),
      btnCollection: $('btn-collection'),
      btnCollectionSummary: $('btn-collection-summary'),
      collection: $('collection-screen'),
      collectionBody: $('collection-body'),
      collectionOwned: $('collection-owned'),
      collectionTotal: $('collection-total'),
      collectionDraws: $('collection-draws'),
      collectionFill: $('collection-fill'),
      btnCollectionClose: $('btn-collection-close'),
      detail: $('collection-detail'),
      detailCanvas: $('col-detail-canvas'),
      detailChip: $('col-detail-chip'),
      detailLabel: $('col-detail-label'),
      detailName: $('col-detail-name'),
      detailEn: $('col-detail-en'),
      detailDesc: $('col-detail-desc'),
      detailCount: $('col-detail-count'),
      detailPoints: $('col-detail-points'),
      btnDetailBack: $('btn-detail-back'),
      btnDetailClose: $('btn-detail-close'),
      toast: $('toast'),
      fxFlash: $('flash-fx'),
      fxTroll: $('troll-fx'),
      trollSparks: $('troll-sparks'),
    };
    this._toastTimer = null;
    this._bumpTimer = null;
    this._giftBumpTimer = null;
    this._lastTimerText = '';
    this._fxTimers = new Set();
    this.collection = {}; // shared reference to Game.collection (giftId -> times opened)
    this.onDetailOpen = null; // (gift) => void — wired in main.js to the 3D preview
    this.onDetailClose = null; // () => void
    this._detailId = null;
    this._initTrollSparks();
  }

  /* ------------------------------------------------------------- fullscreen FX */

  _initTrollSparks() {
    const host = this.el.trollSparks;
    if (!host) return;
    const chars = ['★', '★', '★', '★', '★', '★'];
    const colors = ['#ffe27a', '#ff86d9', '#7dffb2', '#7fd0ff', '#b487ff', '#ffffff', '#ffd24a'];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('i');
      s.textContent = chars[i % chars.length];
      s.style.left = `${(Math.random() * 100).toFixed(1)}%`;
      s.style.top = `${(Math.random() * 100).toFixed(1)}%`;
      s.style.color = colors[i % colors.length];
      s.style.fontSize = `${(14 + Math.random() * 30).toFixed(0)}px`;
      s.style.animationDelay = `${(Math.random() * 0.6).toFixed(2)}s`;
      s.style.animationDuration = `${(0.9 + Math.random() * 0.8).toFixed(2)}s`;
      host.appendChild(s);
    }
  }

  /** Trigger a full-screen effect. kind: 'flash' (camera shutter) | 'troll' (golden scam). */
  playFx(kind) {
    this.clearFx();
    const el = kind === 'troll' ? this.el.fxTroll : kind === 'flash' ? this.el.fxFlash : null;
    if (!el) return;
    el.classList.remove('is-on');
    void el.offsetWidth;
    el.classList.add('is-on');
    const ms = kind === 'troll' ? 2100 : 520;
    const id = setTimeout(() => {
      el.classList.remove('is-on');
      this._fxTimers.delete(id);
    }, ms);
    this._fxTimers.add(id);
  }

  clearFx() {
    for (const id of this._fxTimers) clearTimeout(id);
    this._fxTimers.clear();
    this.el.fxFlash?.classList.remove('is-on');
    this.el.fxTroll?.classList.remove('is-on');
  }

  /* --------------------------------------------------------------- loading */

  setLoading(progress, text) {
    const p = Math.max(0, Math.min(1, progress));
    this.el.loadingFill.style.width = `${Math.round(p * 100)}%`;
    if (text) this.el.loadingText.textContent = text;
  }

  hideLoading() {
    this.el.loadingFill.style.width = '100%';
    this.el.loading.classList.add('is-hidden');
    setTimeout(() => {
      this.el.loading.style.display = 'none';
    }, 800);
  }

  /* ----------------------------------------------------------- top-level */

  showTitle() {
    this.hideCollection();
    this.el.title.classList.remove('is-hidden');
    this.el.hud.classList.add('is-hidden');
    this.el.playUi.classList.add('is-hidden');
    this.hideReward(true);
    this.hideSummary();
    this._updateCollectionEntries();
    this.setBowCue(false);
    this.setSwipeGuide(false);
  }

  hideTitle() {
    this.el.title.classList.add('is-hidden');
  }

  showHud() {
    this.el.hud.classList.remove('is-hidden');
    this.el.playUi.classList.remove('is-hidden');
  }

  hideHud() {
    this.el.hud.classList.add('is-hidden');
    this.el.playUi.classList.add('is-hidden');
    this.hideReward(true);
    this.setBowCue(false);
    this.setSwipeGuide(false);
    this.setTearMeter(false, 0);
  }

  /* ------------------------------------------------------------------ HUD */

  setSoundMuted(muted) {
    this.el.soundIcon.setAttribute('href', muted ? '#i-sound-off' : '#i-sound-on');
    this.el.btnSound.setAttribute('aria-label', muted ? t('打开声音', 'Unmute sound') : t('关闭声音', 'Mute sound'));
    this.el.btnSound.classList.toggle('is-muted', muted);
  }

  setOpenedCount(count, bump = false) {
    this.el.gifts.textContent = String(Math.max(0, Math.round(count)));
    if (bump && this.el.statGifts) {
      const el = this.el.statGifts;
      el.classList.remove('is-bump');
      void el.offsetWidth;
      el.classList.add('is-bump');
      clearTimeout(this._giftBumpTimer);
      this._giftBumpTimer = setTimeout(() => el.classList.remove('is-bump'), 650);
    }
  }

  setTimer(secondsLeft) {
    const s = Math.max(0, Math.ceil(secondsLeft));
    const txt = String(s);
    if (txt !== this._lastTimerText) {
      this._lastTimerText = txt;
      this.el.timer.textContent = txt;
    }
    this.el.statTimer.classList.toggle('is-urgent', secondsLeft <= 10.05 && secondsLeft > 0);
  }

  setScore(score, bump = false) {
    this.el.score.textContent = String(Math.round(score));
    if (bump) {
      const el = this.el.statScore;
      el.classList.remove('is-bump');
      // restart CSS animation
      void el.offsetWidth;
      el.classList.add('is-bump');
      clearTimeout(this._bumpTimer);
      this._bumpTimer = setTimeout(() => el.classList.remove('is-bump'), 700);
    }
  }

  /* ------------------------------------------------------------ play hints */

  setHint({ icon = 'i-pointer', text = '', key = '', off = false, pulse = false } = {}) {
    if (icon) this.el.hintIcon.setAttribute('href', `#${icon}`);
    this.el.hintText.textContent = text;
    if (key) {
      this.el.hintKey.textContent = key;
      this.el.hintKey.classList.remove('is-hidden');
    } else {
      this.el.hintKey.classList.add('is-hidden');
    }
    this.el.hint.classList.toggle('is-off', off);
    this.el.hint.classList.toggle('is-pulse', pulse);
  }

  setTearMeter(on, progress = 0, label = null) {
    this.el.tearMeter.classList.toggle('is-on', on);
    if (label && this.el.tearLabel) this.el.tearLabel.textContent = label;
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    this.el.tearFill.style.width = `${pct}%`;
    this.el.tearPercent.textContent = `${pct}%`;
  }

  setBowCue(on, x = 0, y = 0, opts = {}) {
    const { label = null, pillOnly = false } = opts;
    this.el.bowCue.classList.toggle('is-on', !!on);
    this.el.bowCue.classList.toggle('is-pill-only', !!pillOnly);
    if (label && this.el.bowCueLabel) this.el.bowCueLabel.textContent = label;
    if (on) {
      // Keep the cue clear of the HUD on short viewports (anchored by its bottom edge).
      const cueH = this.el.bowCue.offsetHeight || (pillOnly ? 30 : 84);
      const hudOn = !this.el.hud.classList.contains('is-hidden');
      const hudBottom = hudOn ? this.el.hud.getBoundingClientRect().bottom : 0;
      const minBottom = hudBottom + cueH + 8;
      const bottom = Math.max(y - (pillOnly ? 14 : 34), minBottom);
      this.el.bowCue.style.transform = `translate3d(${x.toFixed(1)}px, ${bottom.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  setSwipeGuide(on, x = 0, y = 0, angle = 0, opts = {}) {
    const { compact = false } = opts;
    this.el.swipeGuide.classList.toggle('is-on', !!on);
    this.el.swipeGuide.classList.toggle('is-compact', !!compact);
    if (on) {
      const halfW = compact ? 74 : 100;
      const halfH = 32;
      const hudOn = !this.el.hud.classList.contains('is-hidden');
      const hudBottom = hudOn ? this.el.hud.getBoundingClientRect().bottom : 0;
      // Keep vertical guides clear of the top HUD on short landscape viewports
      const minCenterY = Math.abs(angle) > 45 ? hudBottom + halfW + 12 : hudBottom + halfH + 6;
      const cy = Math.max(y, minCenterY);
      this.el.swipeGuide.style.setProperty('--guide-angle', `${angle.toFixed(1)}deg`);
      this.el.swipeGuide.style.transform = `translate3d(${(x - halfW).toFixed(1)}px, ${(cy - halfH).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
    }
  }

  /* ------------------------------------------------------------ reward card */

  showReward(data) {
    const { gift, index, points, speedBonus } = data;
    const tier = TIERS.find((t) => t.key === gift.tier) || TIERS[0];
    const tt = tierText(tier);
    const gt = giftText(gift);
    let stars = '';
    for (let i = 0; i < 5; i++) {
      stars += `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < gift.rarity ? 'is-lit' : ''}"><use href="#i-star"></use></svg>`;
    }
    this.el.rewardStars.innerHTML = stars;
    if (this.el.rewardTierTag) this.el.rewardTierTag.textContent = tt.tag;
    if (this.el.rewardTierLabel) this.el.rewardTierLabel.textContent = tt.label;
    this.el.reward.dataset.tier = tier.key;
    const w = nameWeight(gt.name);
    this.el.rewardName.classList.toggle('is-long', w > 8.3 && w <= 10.6);
    this.el.rewardName.classList.toggle('is-xlong', w > 10.6);
    this.el.rewardKicker.textContent = t(`拆出惊喜 · 第 ${index + 1} 份`, `Surprise Unwrapped · No. ${index + 1}`);
    this.el.rewardName.textContent = gt.name;
    this.el.rewardEn.textContent = gt.sub;
    this.el.rewardDesc.textContent = gt.desc;
    this.el.rewardGain.textContent = `+${points + speedBonus}`;
    this.el.rewardBreakdown.textContent = t(`礼物 ${points} · 速度 ${speedBonus}`, `Gift ${points} · Speed ${speedBonus}`);
    this.el.reward.classList.add('is-on');
    this.fitRewardName();
  }

  /* The weight estimate is tuned for CJK glyphs; Latin serif capitals run wider, so step down when the real line overflows. */
  fitRewardName() {
    const el = this.el.rewardName;
    const over = () => el.scrollWidth > el.clientWidth + 1;
    if (el.classList.contains('is-xlong') || !over()) return;
    if (!el.classList.contains('is-long')) {
      el.classList.add('is-long');
      if (!over()) return;
    }
    el.classList.remove('is-long');
    el.classList.add('is-xlong');
  }

  hideReward(instant = false) {
    this.el.reward.classList.remove('is-on');
    if (instant) {
      // no-op: CSS visibility transition is short enough; class removal hides it
    }
  }

  /* ---------------------------------------------------------------- summary */

  showSummary(data) {
    const {
      opened,
      legendaryCount = 0,
      hiddenCount = 0,
      rarityCounts = null,
      score,
      best,
      isNewBest,
      giftPoints,
      speedPoints,
    } = data;
    this.el.summaryKicker.textContent = opened > 0 ? 'Merry Christmas' : 'Time’s Up';
    this.el.summaryTitle.textContent = t(
      hiddenCount > 0 ? '欧皇附体！' : opened >= 6 ? '满载而归！' : opened > 0 ? '圣诞快乐！' : '时间到！',
      hiddenCount > 0 ? 'Born Lucky!' : opened >= 6 ? 'What a Haul!' : opened > 0 ? 'Merry Christmas!' : 'Time’s Up!',
    );
    const subZh =
      opened > 0
        ? hiddenCount > 0
          ? `60 秒拆开 ${opened} 份礼物，居然触发了 ${hiddenCount} 件隐藏款彩蛋！`
          : legendaryCount > 0
            ? `60 秒一共拆开 ${opened} 份礼物，其中 ${legendaryCount} 件传说级大货！`
            : `60 秒一共拆开 ${opened} 份圣诞礼物，手速真不错！`
        : '时间到啦，这一轮还没拆开礼物，再试一次吧。';
    const subEn =
      opened > 0
        ? hiddenCount > 0
          ? `Unwrapped ${opened} gifts in 60 seconds — and hit ${hiddenCount} hidden Easter egg${hiddenCount > 1 ? 's' : ''}!`
          : legendaryCount > 0
            ? `Unwrapped ${opened} gifts in 60 seconds — including ${legendaryCount} legendary haul${legendaryCount > 1 ? 's' : ''}!`
            : `${opened} gift${opened > 1 ? 's' : ''} unwrapped in 60 seconds — speedy fingers!`
        : 'Time’s up! No gifts unwrapped this round — give it another go.';
    this.el.summarySub.textContent = t(subZh, subEn);
    this.el.summaryScore.textContent = String(score);
    this.el.summaryBest.textContent = isNewBest ? t(`新纪录！最佳 ${best}`, `New best! ${best}`) : t(`最佳纪录 ${best}`, `Best ${best}`);
    this.el.summaryBest.classList.toggle('is-new', !!isNewBest);
    this.el.sumOpened.textContent = t(`${opened} 份`, String(opened));
    this.el.sumGifts.textContent = `+${giftPoints}`;
    this.el.sumSpeed.textContent = `+${speedPoints}`;
    if (this.el.sumRare) this.el.sumRare.textContent = t(`${legendaryCount} 件`, String(legendaryCount));
    if (this.el.sumTiers) {
      if (rarityCounts) {
        const order = ['HIDDEN', 'SSR', 'SR', 'R', 'N'];
        const chips = [];
        for (const key of order) {
          const tier = TIERS.find((x) => x.key === key);
          const n = rarityCounts[tier.level] || 0;
          // Normal tier only shown when nothing better dropped or it's the only content
          if (!n || (key === 'N' && (rarityCounts[2] || rarityCounts[3] || rarityCounts[4] || rarityCounts[5]))) continue;
          const tt = tierText(tier);
          chips.push(`<span class="tier-chip tier-chip--${tier.key}">${esc(tt.tag)} · ${esc(tt.label)} ×${n}</span>`);
        }
        this.el.sumTiers.innerHTML = chips.join('');
        this.el.sumTiers.classList.toggle('is-on', chips.length > 0);
      } else {
        this.el.sumTiers.innerHTML = '';
        this.el.sumTiers.classList.remove('is-on');
      }
    }
    this.hideCollection();
    this._updateCollectionEntries();
    this.el.summary.classList.add('is-on');
    this.el.app.classList.add('is-summary');
  }

  hideSummary() {
    this.el.summary.classList.remove('is-on');
    this.el.app.classList.remove('is-summary');
  }

  /* ---------------------------------------------------------- showcase (展柜) */

  /** Keep a reference to the game's persistent collection map (giftId -> count). */
  setCollection(collection) {
    this.collection = collection || {};
    this._updateCollectionEntries();
    if (this.isCollectionOpen()) this._renderCollection();
  }

  isCollectionOpen() {
    return this.el.collection.classList.contains('is-on');
  }

  _collectionStats() {
    const col = this.collection || {};
    let owned = 0;
    let draws = 0;
    for (const g of GIFTS) {
      const n = col[g.id] | 0;
      if (n > 0) {
        owned += 1;
        draws += n;
      }
    }
    return { owned, draws, total: GIFTS.length };
  }

  _updateCollectionEntries() {
    const { owned, total } = this._collectionStats();
    for (const el of document.querySelectorAll('[data-collection-count]')) {
      el.textContent = `${owned}/${total}`;
      el.classList.toggle('is-complete', total > 0 && owned >= total);
    }
  }

  _renderCollection() {
    const col = this.collection || {};
    const { owned, draws, total } = this._collectionStats();
    this.el.collectionOwned.textContent = String(owned);
    if (this.el.collectionTotal) this.el.collectionTotal.textContent = String(total);
    this.el.collectionDraws.textContent = String(draws);
    this.el.collectionFill.style.width = `${total ? (owned / total) * 100 : 0}%`;
    this.el.collectionFill.parentElement?.classList.toggle('is-complete', total > 0 && owned >= total);

    // Rarest first, matching the summary card order.
    const order = TIERS.slice().reverse();
    const parts = [];
    for (const tier of order) {
      const tt = tierText(tier);
      const gifts = GIFTS.filter((g) => g.tier === tier.key);
      const ownedInTier = gifts.filter((g) => (col[g.id] | 0) > 0).length;
      const cards = gifts.map((g) => {
        const n = col[g.id] | 0;
        const got = n > 0;
        const name = giftText(g).name;
        const aria = got
          ? t(`${g.name}，已拥有 ${n} 件，点击查看 3D 模型`, `${g.en}, owned ×${n} — open 3D preview`)
          : t(`未获得，${tier.label}礼物`, `Locked, ${tt.label} gift`);
        return (
          `<article class="col-card ${got ? 'is-owned' : 'is-locked'}" data-tier="${tier.key}" data-id="${esc(g.id)}"` +
          (got ? ' role="button" tabindex="0"' : '') +
          ` aria-label="${esc(aria)}">` +
          '<div class="col-card__art">' +
          `<img src="assets/thumbs/${esc(g.id)}.webp" alt="" loading="lazy" decoding="async" draggable="false" />` +
          (got ? '<span class="col-card__zoom" aria-hidden="true">3D</span>' : '') +
          '</div>' +
          '<div class="col-card__meta">' +
          `<span class="col-card__name">${got ? esc(name) : t('？？？', '???')}</span>` +
          '<span class="col-card__foot">' +
          `<span class="tier-chip tier-chip--${tier.key}">${esc(tt.tag)}</span>` +
          `<span class="col-card__count">${got ? `×${n}` : t('未获得', 'Locked')}</span>` +
          '</span>' +
          '</div>' +
          '</article>'
        );
      });
      parts.push(
        `<section class="col-group" data-tier="${tier.key}">` +
          '<div class="col-group__head">' +
          `<span class="tier-chip tier-chip--${tier.key}">${esc(tt.tag)} · ${esc(tt.label)}</span>` +
          `<span class="col-group__count">${ownedInTier} / ${gifts.length}</span>` +
          '</div>' +
          `<div class="col-group__grid">${cards.join('')}</div>` +
          '</section>',
      );
    }
    this.el.collectionBody.innerHTML = parts.join('');
  }

  showCollection(collection) {
    if (collection) this.collection = collection;
    this._renderCollection();
    this.el.collectionBody.scrollTop = 0;
    this.el.collection.classList.add('is-on');
    this.el.collection.setAttribute('aria-hidden', 'false');
    this.el.btnCollectionClose?.focus({ preventScroll: true });
  }

  hideCollection() {
    const el = this.el.collection;
    if (!el || !el.classList.contains('is-on')) return;
    this.closeDetail({ silent: true });
    el.classList.remove('is-on');
    el.setAttribute('aria-hidden', 'true');
    if (el.contains(document.activeElement)) document.activeElement.blur();
  }

  /* --------------------------------------------- showcase 3D detail (模型预览) */

  isDetailOpen() {
    return !!this.el.detail && this.el.detail.classList.contains('is-on');
  }

  /**
   * Open the live 3D preview for one gift. Locked cards bounce and toast instead.
   * Returns true when the detail opened.
   */
  openDetail(giftId) {
    const el = this.el.detail;
    const gift = GIFTS.find((g) => g.id === giftId);
    const n = gift ? this.collection[gift.id] | 0 : 0;
    if (!el || !gift || n <= 0) {
      const card = this.el.collectionBody?.querySelector(`.col-card[data-id="${giftId}"]`);
      if (card) {
        card.classList.remove('is-shake');
        void card.offsetWidth;
        card.classList.add('is-shake');
        setTimeout(() => card.classList.remove('is-shake'), 420);
      }
      this.toast(t('还没拆到这件礼物，先去拆一轮吧', 'You haven’t unwrapped this gift yet — play a round first!'));
      return false;
    }
    const tier = TIERS.find((x) => x.key === gift.tier) || TIERS[0];
    const tt = tierText(tier);
    const gt = giftText(gift);
    el.dataset.tier = tier.key;
    el.dataset.id = gift.id;
    this.el.detailChip.className = `tier-chip tier-chip--${tier.key}`;
    this.el.detailChip.textContent = tt.tag;
    this.el.detailLabel.textContent = t(`${tier.label}礼物`, `${tt.label} gift`);
    this.el.detailName.textContent = gt.name;
    this.el.detailEn.textContent = gt.sub || '';
    this.el.detailDesc.textContent = gt.desc || '';
    this.el.detailCount.textContent = `×${n}`;
    this.el.detailPoints.textContent = String(gift.points ?? 0);
    this._detailId = gift.id;
    el.classList.add('is-on');
    el.setAttribute('aria-hidden', 'false');
    this.onDetailOpen?.(gift);
    // The dialog starts at visibility:hidden and transitions in; focus only sticks once the
    // computed style has flipped to visible, so defer one tick.
    clearTimeout(this._detailFocusTimer);
    this._detailFocusTimer = setTimeout(() => {
      if (this._detailId === gift.id) (this.el.btnDetailBack || this.el.btnDetailClose)?.focus({ preventScroll: true });
    }, 40);
    return true;
  }

  closeDetail({ silent = false } = {}) {
    const el = this.el.detail;
    if (!el || !el.classList.contains('is-on')) return;
    el.classList.remove('is-on');
    el.setAttribute('aria-hidden', 'true');
    const id = this._detailId;
    this._detailId = null;
    this.onDetailClose?.();
    if (!silent) {
      const card = id ? this.el.collectionBody?.querySelector(`.col-card[data-id="${id}"]`) : null;
      (card || this.el.btnCollectionClose)?.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------ toast */

  toast(text, ms = 1700) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('is-on');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.el.toast.classList.remove('is-on'), ms);
  }
}
