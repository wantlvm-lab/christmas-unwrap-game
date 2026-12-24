// DOM HUD / overlay controller. All element lookups happen once here.

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.el = {
      loading: $('loading'),
      loadingFill: $('loading-fill'),
      loadingText: $('loading-text'),
      hud: $('hud'),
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
      rewardRarity: $('reward-rarity'),
      rewardKicker: $('reward-kicker'),
      rewardName: $('reward-name'),
      rewardEn: $('reward-en'),
      rewardDesc: $('reward-desc'),
      rewardGain: $('reward-gain'),
      rewardBreakdown: $('reward-breakdown'),
      btnCollect: $('btn-collect'),
      app: $('app'),
      summary: $('summary-screen'),
      summaryKicker: $('summary-kicker'),
      summaryTitle: $('summary-title'),
      summarySub: $('summary-sub'),
      summaryScore: $('summary-score'),
      summaryBest: $('summary-best'),
      sumGifts: $('sum-gifts'),
      sumSpeed: $('sum-speed'),
      sumTime: $('sum-time'),
      sumOpened: $('sum-opened'),
      btnReplay: $('btn-replay'),
      btnHome: $('btn-home'),
      toast: $('toast'),
    };
    this._toastTimer = null;
    this._bumpTimer = null;
    this._lastTimerText = '';
    this._dotsState = '';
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
    this.el.title.classList.remove('is-hidden');
    this.el.hud.classList.add('is-hidden');
    this.el.playUi.classList.add('is-hidden');
    this.hideReward(true);
    this.hideSummary();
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
    this.el.btnSound.setAttribute('aria-label', muted ? '打开声音' : '关闭声音');
    this.el.btnSound.classList.toggle('is-muted', muted);
  }

  setGifts(total, current, done, pop = false) {
    const key = `${total}|${current}|${done}|${pop ? 1 : 0}`;
    if (key === this._dotsState) return;
    this._dotsState = key;
    let html = '';
    for (let i = 0; i < total; i++) {
      const cls = [];
      if (i < done) cls.push('is-done');
      if (i === current && i >= done) cls.push('is-current');
      if (pop && i === done - 1) cls.push('is-pop');
      html += `<i class="${cls.join(' ')}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-gift-solid"></use></svg></i>`;
    }
    this.el.gifts.innerHTML = html;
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
    const { gift, index, total, points, speedBonus } = data;
    let stars = '';
    for (let i = 0; i < 3; i++) {
      stars += `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < gift.rarity ? 'is-lit' : ''}"><use href="#i-star"></use></svg>`;
    }
    this.el.rewardStars.innerHTML = stars;
    this.el.rewardRarity.textContent = data.rarityLabel;
    this.el.rewardKicker.textContent = `拆出惊喜 · 第 ${index + 1} 份`;
    this.el.rewardName.textContent = gift.name;
    this.el.rewardEn.textContent = gift.en;
    this.el.rewardDesc.textContent = gift.desc;
    this.el.rewardGain.textContent = `+${points + speedBonus}`;
    this.el.rewardBreakdown.textContent = `礼物 ${points} · 速度 ${speedBonus}`;
    this.el.reward.classList.add('is-on');
  }

  hideReward(instant = false) {
    this.el.reward.classList.remove('is-on');
    if (instant) {
      // no-op: CSS visibility transition is short enough; class removal hides it
    }
  }

  /* ---------------------------------------------------------------- summary */

  showSummary(data) {
    const { completed, opened, total, score, best, isNewBest, giftPoints, speedPoints, timeBonus } = data;
    this.el.summaryKicker.textContent = completed ? 'Merry Christmas' : 'Time’s Up';
    this.el.summaryTitle.textContent = completed ? '圣诞快乐！' : '时间到！';
    this.el.summarySub.textContent = completed
      ? '三份礼物全部拆开，圣诞老人为你鼓掌。'
      : `这一轮拆开了 ${opened} 份礼物，下一轮再快一点。`;
    this.el.summaryScore.textContent = String(score);
    this.el.summaryBest.textContent = isNewBest ? `新纪录！最佳 ${best}` : `最佳纪录 ${best}`;
    this.el.summaryBest.classList.toggle('is-new', !!isNewBest);
    this.el.sumGifts.textContent = `+${giftPoints}`;
    this.el.sumSpeed.textContent = `+${speedPoints}`;
    this.el.sumTime.textContent = `+${timeBonus}`;
    this.el.sumOpened.textContent = `${opened} / ${total}`;
    this.el.summary.classList.add('is-on');
    this.el.app.classList.add('is-summary');
  }

  hideSummary() {
    this.el.summary.classList.remove('is-on');
    this.el.app.classList.remove('is-summary');
  }

  /* ------------------------------------------------------------------ toast */

  toast(text, ms = 1700) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('is-on');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.el.toast.classList.remove('is-on'), ms);
  }
}
