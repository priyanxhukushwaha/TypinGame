(function () {
  const DATA = window.KEYRUSH_DATA;
  const SFX = window.SoundEngine;
  const Store = window.Storage;
  const FX = window.ChartsFX;
  const KB = window.KeyboardUI;

  // Global app state
  let activeMode = 'sprint';
  let sprintKbCtrl = null;
  let labKbCtrl = null;
  let lastRunOrigin = 'sprint';

  const $ = (id) => document.getElementById(id);

  // ==================== UTILITIES ====================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function timeAgo(ts) {
    const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (sec < 60) return 'just now';
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }

  function computeConsistency(samples) {
    if (!samples || samples.length < 2) return 100;
    const wpms = samples.map((s) => s.wpm).filter((v) => v > 0);
    if (wpms.length < 2) return 100;
    const avg = wpms.reduce((a, b) => a + b, 0) / wpms.length;
    if (avg <= 0) return 100;
    const variance = wpms.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / wpms.length;
    const sd = Math.sqrt(variance);
    return Math.max(0, Math.min(100, Math.round(100 - (sd / avg) * 100)));
  }

  function comboMultiplier(streak) {
    if (streak >= 60) return 8;
    if (streak >= 35) return 4;
    if (streak >= 15) return 2;
    return 1;
  }

  function generateWeakKeyWords(count, shortOnly = false) {
    const weak = Store.getWeakKeys(5).map((w) => w.key);
    const pool = shortOnly ? DATA.meteorShortWords : DATA.commonWords;
    if (weak.length === 0) {
      return Array.from({ length: count }, () => pick(pool));
    }
    const matching = pool.filter((w) => weak.some((k) => w.includes(k)));
    const heavy = matching.filter((w) => weak.filter((k) => w.includes(k)).length >= 2);
    const out = [];
    for (let i = 0; i < count; i++) {
      if (heavy.length > 0 && Math.random() < 0.45) out.push(pick(heavy));
      else if (matching.length > 0 && Math.random() < 0.75) out.push(pick(matching));
      else out.push(pick(pool));
    }
    return out;
  }

  function showToast(title, sub) {
    const stack = $('toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><div><div class="toast-title">${title}</div><div class="toast-sub">${sub || ''}</div></div>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function setFocusMode(on) {
    document.body.classList.toggle('is-typing-focus', !!on);
  }

  // Subtle click ripple on primary controls
  function spawnRipple(btn, e) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const circle = document.createElement('span');
    circle.className = 'click-ripple';
    circle.style.width = `${size}px`;
    circle.style.height = `${size}px`;
    const x = e.clientX ? e.clientX - rect.left - size / 2 : rect.width / 2 - size / 2;
    const y = e.clientY ? e.clientY - rect.top - size / 2 : rect.height / 2 - size / 2;
    circle.style.left = `${x}px`;
    circle.style.top = `${y}px`;
    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 460);
  }

  // Sliding indicator under active mode tab
  function updateNavIndicator() {
    const nav = $('mode-nav');
    const ind = $('nav-indicator');
    const active = nav ? nav.querySelector('.nav-tab.active') : null;
    if (!nav || !ind || !active) return;
    ind.style.width = `${active.offsetWidth}px`;
    ind.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  // Scroll progress bar & sticky topbar hairline
  function updateScrollUI() {
    const topbar = $('topbar');
    const bar = $('scroll-progress');
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    topbar.classList.toggle('scrolled', scrollY > 8);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll > 20) {
      bar.classList.add('active');
      bar.style.transform = `scaleX(${Math.min(1, scrollY / maxScroll).toFixed(4)})`;
    } else {
      bar.classList.remove('active');
      bar.style.transform = 'scaleX(0)';
    }
  }

  let revealObserver = null;
  function initScrollReveals() {
    const els = document.querySelectorAll('.scroll-reveal');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    els.forEach((el) => {
      el.classList.remove('is-visible');
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.94) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('reveal-pending');
      }
    });
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => {
      if (el.classList.contains('reveal-pending')) revealObserver.observe(el);
    });
  }

  function handleRunProgression(result) {
    if (result.dailyCompletedNow) {
      SFX.fanfare();
      showToast('Daily goal complete', '+150 bonus XP earned');
    }
    if (result.leveledUp) {
      SFX.fanfare();
      FX.confetti(48);
      showToast(`Level ${result.newLevel} reached`, Store.getLevelInfo().rank);
    }
    result.unlockedNow.forEach((id) => {
      const ach = DATA.achievements.find((a) => a.id === id);
      if (ach) showToast(`Unlocked: ${ach.title}`, ach.desc);
    });
    updateHud();
  }

  // ==================== THEME / SOUND / HUD ====================
  function applyTheme(themeId) {
    const found = DATA.themes.find((t) => t.id === themeId) || DATA.themes[0];
    document.documentElement.setAttribute('data-theme', found.id);
    const useEl = $('theme-icon-svg').querySelector('use');
    if (useEl) useEl.setAttribute('href', found.isLight ? '#i-sun' : '#i-moon');
    $('btn-theme').title = `Theme: ${found.label} (click to cycle)`;
    Store.get().theme = found.id;
    Store.save();
  }

  function applySoundIcon(mode) {
    const icons = { mech: 'i-volume-on', soft: 'i-volume-soft', off: 'i-volume-off' };
    const names = { mech: 'Mechanical', soft: 'Soft Pop', off: 'Muted' };
    const useEl = $('sound-icon-svg').querySelector('use');
    if (useEl) useEl.setAttribute('href', `#${icons[mode] || 'i-volume-on'}`);
    $('btn-sound').title = `Sound: ${names[mode]} (click to cycle)`;
    Store.get().sound = mode;
    Store.save();
  }

  function updateHud() {
    Store.ensureDailyReset();
    const st = Store.get();
    const info = Store.getLevelInfo();
    $('hud-level').textContent = info.level;
    $('hud-rank').textContent = info.rank;
    $('hud-streak-num').textContent = st.streak;
    $('hud-xp-fill').style.width = `${info.pct.toFixed(1)}%`;
  }

  function syncPillCollapsedWidth() {
    const modeNav = $('mode-nav');
    const labelEl = $('pill-active-label');
    if (!modeNav || !labelEl) return;
    const cs = getComputedStyle(modeNav);
    const chromeX =
      parseFloat(cs.paddingLeft) +
      parseFloat(cs.paddingRight) +
      parseFloat(cs.borderLeftWidth) +
      parseFloat(cs.borderRightWidth);
    const w = Math.ceil(labelEl.offsetWidth + chromeX);
    if (w > 0) modeNav.style.setProperty('--pill-collapsed-w', `${w}px`);
  }

  function updatePillLabel(mode) {
    const labelEl = $('pill-active-label');
    const activeBtn = document.querySelector(`.nav-tab[data-mode="${mode}"]`);
    if (!labelEl || !activeBtn) return;
    const nextText = activeBtn.textContent.trim();
    if (labelEl.textContent !== nextText) {
      labelEl.textContent = nextText;
      labelEl.classList.remove('label-swap');
      void labelEl.offsetWidth;
      labelEl.classList.add('label-swap');
    }
    syncPillCollapsedWidth();
  }

  function switchMode(mode) {
    if (activeMode === mode) return;
    setFocusMode(false);
    if (activeMode === 'meteors' && meteor.running) stopMeteors(false);
    if (activeMode === 'boss' && boss.running) stopBossBattle(false);
    if (activeMode === 'sprint' && sprint.timerId) clearInterval(sprint.timerId);
    if (activeMode === 'dev' && dev.timerId) clearInterval(dev.timerId);

    activeMode = mode;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const on = btn.dataset.mode === mode;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    updatePillLabel(mode);
    updateNavIndicator();
    document.querySelectorAll('.game-view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${mode}`);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (mode === 'sprint') {
      resetSprint();
      setTimeout(() => focusSprint(), 40);
    } else if (mode === 'lab') {
      renderSkillLab();
      requestAnimationFrame(() => initScrollReveals());
    } else if (mode === 'boss') {
      renderBossSelector();
    } else if (mode === 'dev') {
      renderDevLanguages();
      resetDev();
      setTimeout(() => focusDev(), 40);
    }
    setTimeout(updateScrollUI, 120);
  }

  // ==================== RESULTS MODAL ====================
  const ERROR_STOP_LIMIT = 15;
  const ERROR_STOP_MSG = 'Kya be , kitni galti karega, tham ja.';

  function showResultsModal(cfg) {
    lastRunOrigin = cfg.origin || 'sprint';
    const badge = $('res-pb-badge');
    if (cfg.errorStop) {
      badge.textContent = 'Stopped · > 15 mistakes';
      badge.classList.remove('hidden');
      badge.classList.add('error-stop');
    } else if (cfg.isNewPb) {
      badge.textContent = 'Personal best';
      badge.classList.remove('hidden', 'error-stop');
    } else {
      badge.classList.add('hidden');
      badge.classList.remove('error-stop');
    }
    $('res-title').textContent = cfg.title || 'Run Complete';
    $('res-subtitle').textContent = cfg.subtitle || '';

    $('res-kpi1-label').textContent = cfg.kpis[0].label;
    $('res-kpi1-val').textContent = cfg.kpis[0].val;
    $('res-kpi2-label').textContent = cfg.kpis[1].label;
    $('res-kpi2-val').textContent = cfg.kpis[1].val;
    $('res-kpi3-label').textContent = cfg.kpis[2].label;
    $('res-kpi3-val').textContent = cfg.kpis[2].val;
    $('res-kpi4-label').textContent = cfg.kpis[3].label;
    $('res-kpi4-val').textContent = cfg.kpis[3].val;

    $('res-meta-row').innerHTML = (cfg.meta || []).map((m) => `<span>${m}</span>`).join('');

    const weakWrap = $('res-weak-keys');
    const weakList = (cfg.weakKeys && cfg.weakKeys.length ? cfg.weakKeys : Store.getWeakKeys(4)).slice(0, 4);
    if (weakList.length === 0) {
      weakWrap.innerHTML = '<span class="muted">Clean typing! No trouble keys detected.</span>';
    } else {
      weakWrap.innerHTML = weakList
        .map((w) => `<span class="weak-chip">${w.key.toUpperCase()} <small>${w.misses ? w.misses + ' err' : Math.round(w.missRate * 100) + '% miss'}</small></span>`)
        .join('');
    }

    $('results-modal').classList.remove('hidden');
    requestAnimationFrame(() => FX.drawWpmChart($('results-chart'), cfg.samples || []));
    if (cfg.isNewPb || cfg.celebrate) FX.confetti(56);
  }

  function closeResultsModal() {
    $('results-modal').classList.add('hidden');
  }

  function openSidebar() {
    const drawer = $('settings-drawer');
    const backdrop = $('drawer-backdrop');
    const btn = $('btn-open-sidebar');
    if (!drawer || !backdrop) return;
    drawer.classList.add('open');
    backdrop.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.setAttribute('aria-hidden', 'false');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    const drawer = $('settings-drawer');
    const backdrop = $('drawer-backdrop');
    const btn = $('btn-open-sidebar');
    if (!drawer || !backdrop) return;
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.setAttribute('aria-hidden', 'true');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (activeMode === 'sprint' && $('results-modal').classList.contains('hidden')) {
      setTimeout(() => focusSprint(), 40);
    }
  }

  // ==================== 1. SPRINT RACE ENGINE ====================
  const sprint = {
    type: 'time',       // 'time' | 'words'
    amount: 30,         // seconds or word count
    pool: 'common',     // 'common' | 'quotes' | 'code' | 'numbers' | 'weak'
    rival: '55',        // 'pb' | 'off' | number string WPM
    words: [],
    wordIndex: 0,
    typed: '',          // current word typed text
    wordResults: [],    // typed strings for completed words
    started: false,
    finished: false,
    startTime: 0,
    lastKeyTime: 0,
    timerId: null,
    elapsed: 0,
    correctChars: 0,
    totalChars: 0,
    errorCount: 0,
    secErrors: 0,
    streak: 0,
    maxStreak: 0,
    score: 0,
    samples: [],
    ghostTrace: [],
    runMissMap: {}
  };

  function generateSprintWords() {
    const count = sprint.type === 'words' ? sprint.amount : 140;
    if (sprint.pool === 'quotes') {
      const text = shuffle(DATA.quotes).join(' ');
      const tokens = text.split(/\s+/);
      return sprint.type === 'words' ? tokens.slice(0, sprint.amount) : tokens.slice(0, 140);
    }
    if (sprint.pool === 'code') {
      const text = shuffle(DATA.codeSnippets).join(' ');
      const tokens = text.split(/\s+/);
      return sprint.type === 'words' ? tokens.slice(0, sprint.amount) : tokens.slice(0, 120);
    }
    if (sprint.pool === 'numbers') {
      return Array.from({ length: count }, () => (Math.random() < 0.55 ? pick(DATA.numberTokens) : pick(DATA.commonWords)));
    }
    if (sprint.pool === 'weak') {
      return generateWeakKeyWords(count, false);
    }
    return Array.from({ length: count }, () => pick(DATA.commonWords));
  }

  function renderSprintWords() {
    const flow = $('words-flow');
    flow.innerHTML = '';
    flow.style.transform = 'translateY(0px)';

    sprint.words.forEach((word, wi) => {
      const wEl = document.createElement('span');
      wEl.className = 'word' + (wi === 0 ? ' active-word' : '');
      wEl.dataset.wi = wi;
      for (let ci = 0; ci < word.length; ci++) {
        const ch = document.createElement('span');
        ch.className = 'ch';
        ch.textContent = word[ci];
        wEl.appendChild(ch);
      }
      flow.appendChild(wEl);
    });

    updateSprintCaret();
  }

  function updateSprintCaret() {
    const flow = $('words-flow');
    const viewport = $('words-viewport');
    const caret = $('sprint-caret');
    const wEl = flow.children[sprint.wordIndex];
    if (!wEl) return;

    // Auto-scroll line so active word stays on row 1/2 (read actual CSS line-height)
    const rowH = parseFloat(getComputedStyle(viewport).lineHeight) || wEl.offsetHeight || 52;
    const caretH = caret.offsetHeight || 30;
    const rowTop = wEl.offsetTop;
    const shiftLines = Math.max(0, Math.round(rowTop / rowH) - 1);
    flow.style.transform = `translateY(${-shiftLines * rowH}px)`;

    const wordLen = sprint.words[sprint.wordIndex].length;
    const chars = wEl.children;
    let x = wEl.offsetLeft;
    let y = rowTop - shiftLines * rowH + (rowH - caretH) / 2;

    if (sprint.typed.length === 0) {
      x = wEl.offsetLeft;
    } else if (sprint.typed.length <= chars.length) {
      const target = chars[sprint.typed.length - 1];
      x = wEl.offsetLeft + target.offsetLeft + target.offsetWidth;
    } else {
      const last = chars[chars.length - 1];
      x = wEl.offsetLeft + (last ? last.offsetLeft + last.offsetWidth : 0);
    }

    caret.style.transform = `translate(${x}px, ${y}px)`;

    // Update guide keyboard hint
    if (sprintKbCtrl && Store.get().showGuideKb) {
      const targetWord = sprint.words[sprint.wordIndex] || '';
      const nextChar = sprint.typed.length < wordLen ? targetWord[sprint.typed.length] : ' ';
      sprintKbCtrl.highlightNext(nextChar);
    }
  }

  // Mobile-safe character comparison (prevents Android Gboard auto-capitalization false errors)
  function sprintCharsMatch(a, b) {
    if (a == null || b == null) return false;
    return sprint.pool === 'code' ? a === b : a.toLowerCase() === b.toLowerCase();
  }

  function sprintWordsMatch(a, b) {
    return sprint.pool === 'code' ? a === b : a.toLowerCase() === b.toLowerCase();
  }

  function updateSprintWordDOM(wi) {
    const flow = $('words-flow');
    const wEl = flow.children[wi];
    if (!wEl) return;
    const target = sprint.words[wi];
    const isCurrent = wi === sprint.wordIndex;
    const val = isCurrent ? sprint.typed : (sprint.wordResults[wi] || '');

    wEl.className = 'word' + (isCurrent ? ' active-word' : '');
    if (!isCurrent && !sprintWordsMatch(val, target)) wEl.classList.add('error-word');

    wEl.innerHTML = '';
    for (let i = 0; i < target.length; i++) {
      const sp = document.createElement('span');
      sp.className = 'ch';
      sp.textContent = target[i];
      if (i < val.length) {
        sp.classList.add(sprintCharsMatch(val[i], target[i]) ? 'correct' : 'wrong');
      }
      wEl.appendChild(sp);
    }
    if (val.length > target.length) {
      for (let i = target.length; i < val.length; i++) {
        const sp = document.createElement('span');
        sp.className = 'ch extra';
        sp.textContent = val[i];
        wEl.appendChild(sp);
      }
    }
  }

  function spawnXpPop(text) {
    const layer = $('sprint-xp-layer');
    const el = document.createElement('span');
    el.className = 'xp-pop';
    el.textContent = text;
    el.style.left = `${20 + Math.random() * 60}%`;
    el.style.top = `${30 + Math.random() * 25}%`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 860);
  }

  function updateRivalUI() {
    const lane = $('race-rival-lane');
    if (sprint.rival === 'off') {
      lane.classList.add('hidden');
      return;
    }
    lane.classList.remove('hidden');
    if (sprint.rival === 'pb') {
      $('lane-rival-name').textContent = 'PB Ghost';
      $('lane-rival-wpm').textContent = `${Store.get().bestWpm || 45}`;
    } else {
      const wpm = Number(sprint.rival);
      $('lane-rival-name').textContent = `${wpm} WPM`;
      $('lane-rival-wpm').textContent = `${wpm}`;
    }
  }

  function updateRaceTrack(elapsedSec, youWpm) {
    let youProgress = 0;
    let rivalProgress = 0;

    if (sprint.type === 'time') {
      const targetChars = Math.max(80, (sprint.rival === 'pb' ? (Store.get().bestWpm || 50) : (Number(sprint.rival) || 55)) * 5 * (sprint.amount / 60));
      youProgress = Math.min(100, (sprint.correctChars / targetChars) * 100);
      if (sprint.rival === 'pb' && Store.get().pbGhost && Store.get().pbGhost.length >= 2) {
        const ghost = Store.get().pbGhost;
        const maxT = ghost[ghost.length - 1].t || sprint.amount;
        const ratio = Math.min(1, elapsedSec / maxT);
        const idx = Math.min(ghost.length - 1, Math.floor(ratio * (ghost.length - 1)));
        rivalProgress = Math.min(100, ghost[idx].progress * 100);
      } else {
        rivalProgress = Math.min(100, (elapsedSec / sprint.amount) * 100);
      }
    } else {
      youProgress = Math.min(100, (sprint.wordIndex / Math.max(1, sprint.words.length)) * 100);
      const botWpm = sprint.rival === 'pb' ? (Store.get().bestWpm || 50) : (Number(sprint.rival) || 55);
      const botWords = (botWpm * elapsedSec) / 60;
      rivalProgress = Math.min(100, (botWords / Math.max(1, sprint.words.length)) * 100);
    }

    $('lane-you-fill').style.width = `${youProgress.toFixed(1)}%`;
    $('lane-you-runner').style.left = `${youProgress.toFixed(1)}%`;
    $('lane-you-wpm').textContent = `${youWpm}`;

    $('lane-rival-fill').style.width = `${rivalProgress.toFixed(1)}%`;
    $('lane-rival-runner').style.left = `${rivalProgress.toFixed(1)}%`;
  }

  function updateSprintHUD() {
    const mins = Math.max(1 / 60, sprint.elapsed / 60);
    const wpm = sprint.started ? Math.round((sprint.correctChars / 5) / mins) : 0;
    const acc = sprint.totalChars > 0 ? Math.round(((sprint.totalChars - sprint.errorCount) / sprint.totalChars) * 100) : 100;
    const mult = comboMultiplier(sprint.streak);

    $('sprint-wpm').textContent = wpm;
    $('sprint-acc').textContent = `${Math.max(0, Math.min(100, acc))}%`;
    $('sprint-combo').innerHTML = `x${mult} <small>(${sprint.streak})</small>`;
    $('sprint-score').textContent = sprint.score;

    if (sprint.type === 'time') {
      $('sprint-timer').textContent = Math.max(0, Math.ceil(sprint.amount - sprint.elapsed));
      $('sprint-timer-label').textContent = 'sec';
    } else {
      $('sprint-timer').textContent = `${sprint.wordIndex}/${sprint.words.length}`;
      $('sprint-timer-label').textContent = 'words';
    }

    updateRaceTrack(sprint.elapsed, wpm);
  }

  function startSprintTimer() {
    if (sprint.started) return;
    sprint.started = true;
    sprint.startTime = performance.now();
    sprint.lastKeyTime = sprint.startTime;
    $('sprint-stage').classList.add('typing');
    setFocusMode(true);

    sprint.timerId = setInterval(() => {
      sprint.elapsed = (performance.now() - sprint.startTime) / 1000;
      const mins = Math.max(1 / 60, sprint.elapsed / 60);
      const wpm = Math.round((sprint.correctChars / 5) / mins);

      sprint.samples.push({ t: Math.round(sprint.elapsed), wpm, errors: sprint.secErrors });
      sprint.secErrors = 0;

      const progress = sprint.type === 'time'
        ? Math.min(1, sprint.elapsed / sprint.amount)
        : Math.min(1, sprint.wordIndex / Math.max(1, sprint.words.length));
      sprint.ghostTrace.push({ t: sprint.elapsed, progress, wpm });

      updateSprintHUD();

      if (sprint.type === 'time' && sprint.elapsed >= sprint.amount) {
        finishSprint();
      }
    }, 1000);
  }

  function finishSprint(opts = {}) {
    if (sprint.finished) return;
    sprint.finished = true;
    const abortedByErrors = !!opts.abortedByErrors;
    setFocusMode(false);
    if (sprint.timerId) {
      clearInterval(sprint.timerId);
      sprint.timerId = null;
    }
    const input = $('sprint-input');
    if (input) input.blur();

    const totalSec = Math.max(1, sprint.elapsed || (performance.now() - sprint.startTime) / 1000);
    const mins = totalSec / 60;
    const wpm = Math.round((sprint.correctChars / 5) / mins);
    const rawWpm = Math.round((sprint.totalChars / 5) / mins);
    const acc = sprint.totalChars > 0 ? Math.max(0, Math.min(100, Math.round(((sprint.totalChars - sprint.errorCount) / sprint.totalChars) * 100))) : 100;
    const consistency = computeConsistency(sprint.samples);
    const wordsTyped = Math.max(sprint.wordIndex, Math.round(sprint.correctChars / 5));
    const beatRival = !abortedByErrors && sprint.rival !== 'off' && sprint.rival !== 'pb' && wpm >= Number(sprint.rival);
    const xpBase = abortedByErrors
      ? Math.max(0, Math.round(wordsTyped * 0.5))
      : Math.round(wordsTyped * 2.2 + wpm * 1.1 + (acc >= 98 ? 35 : 0) + (beatRival ? 40 : 0));

    const runWeakKeys = Object.entries(sprint.runMissMap)
      .map(([key, misses]) => ({ key, misses }))
      .sort((a, b) => b.misses - a.misses)
      .slice(0, 4);

    const poolNames = { common: 'Words', quotes: 'Quotes', code: 'Code', numbers: '123#', weak: 'Weak Keys' };
    const modeLabel = `Sprint (${sprint.type === 'time' ? sprint.amount + 's' : sprint.amount + 'w'})`;

    const res = Store.recordRun({
      mode: 'sprint',
      modeLabel,
      wpm,
      acc,
      words: wordsTyped,
      maxStreak: sprint.maxStreak,
      xp: xpBase,
      detail: abortedByErrors ? `Stopped (${sprint.errorCount} err)` : `${sprint.score} pts${beatRival ? ' • Won Race!' : ''}`,
      isCodeRun: !abortedByErrors && sprint.pool === 'code',
      ghostTrace: abortedByErrors ? null : sprint.ghostTrace
    });

    handleRunProgression(res);

    showResultsModal({
      origin: 'sprint',
      errorStop: abortedByErrors,
      isNewPb: !abortedByErrors && res.isNewPb,
      celebrate: !abortedByErrors && beatRival,
      title: abortedByErrors ? ERROR_STOP_MSG : (beatRival ? 'Victory — Race Won' : 'Sprint Complete'),
      subtitle: abortedByErrors
        ? `${modeLabel} · Auto-ended at ${sprint.errorCount} mistakes`
        : `${modeLabel} • ${poolNames[sprint.pool] || sprint.pool}`,
      kpis: [
        { label: 'WPM', val: wpm },
        { label: 'Accuracy', val: `${acc}%` },
        { label: 'Consistency', val: `${consistency}%` },
        { label: 'XP Earned', val: `+${res.totalXpEarned}` }
      ],
      meta: [
        `Raw WPM: ${rawWpm}`,
        `Max Combo: ${sprint.maxStreak} chars`,
        `Score: ${sprint.score}`,
        `Errors: ${sprint.errorCount}`
      ],
      samples: sprint.samples,
      weakKeys: runWeakKeys
    });
  }

  function resetSprint() {
    SFX.stopVoice();
    if (sprint.timerId) {
      clearInterval(sprint.timerId);
      sprint.timerId = null;
    }
    sprint.words = generateSprintWords();
    sprint.wordIndex = 0;
    sprint.typed = '';
    sprint.wordStart = 0;
    sprint.wordResults = [];
    sprint.started = false;
    sprint.finished = false;
    sprint.elapsed = 0;
    sprint.correctChars = 0;
    sprint.totalChars = 0;
    sprint.errorCount = 0;
    sprint.secErrors = 0;
    sprint.streak = 0;
    sprint.maxStreak = 0;
    sprint.score = 0;
    sprint.samples = [];
    sprint.ghostTrace = [];
    sprint.runMissMap = {};

    const input = $('sprint-input');
    input.value = '';
    $('sprint-stage').classList.remove('typing');
    setFocusMode(false);
    updateRivalUI();
    renderSprintWords();
    updateSprintHUD();
  }

  function focusSprint() {
    const input = $('sprint-input');
    if (input) {
      input.focus({ preventScroll: true });
      try {
        const len = input.value.length;
        input.setSelectionRange(len, len);
      } catch {}
    }
  }

  function handleSprintInput(e) {
    if (sprint.finished || activeMode !== 'sprint') return;
    if (!sprint.started) startSprintTimer();

    const input = $('sprint-input');
    const fullVal = input.value.replace(/\u00a0/g, ' ');

    // Non-destructive buffer: never clear input.value mid-run on Space so Android Gboard
    // does not flush stale composition characters into the next word.
    if (fullVal.length < (sprint.wordStart || 0)) {
      sprint.wordStart = fullVal.length;
      sprint.typed = '';
      updateSprintWordDOM(sprint.wordIndex);
      updateSprintCaret();
      return;
    }

    // Skip any accidental leading spaces so the word never shifts off by 1 character
    while ((sprint.wordStart || 0) < fullVal.length && fullVal[sprint.wordStart || 0] === ' ') {
      sprint.wordStart = (sprint.wordStart || 0) + 1;
    }

    const val = fullVal.slice(sprint.wordStart || 0);
    const prev = sprint.typed;

    // Ignore no-op IME composition events from mobile keyboards (Gboard/Samsung)
    if (val === prev) return;

    const now = performance.now();
    const latency = now - sprint.lastKeyTime;
    sprint.lastKeyTime = now;

    // Backspace handling
    if (val.length < prev.length) {
      sprint.typed = val;
      updateSprintWordDOM(sprint.wordIndex);
      updateSprintCaret();
      return;
    }

    const target = sprint.words[sprint.wordIndex] || '';

    // Space anywhere in slice submits the word before the space (handles mobile burst commits)
    const spaceIdx = val.indexOf(' ');
    if (spaceIdx !== -1) {
      const submitted = val.slice(0, spaceIdx);
      if (submitted.length === 0) {
        sprint.wordStart = (sprint.wordStart || 0) + 1;
        sprint.typed = '';
        return;
      }
      SFX.click(true);
      if (sprintKbCtrl) sprintKbCtrl.flashKey(' ');

      const isPerfect = sprintWordsMatch(submitted, target);
      sprint.wordResults[sprint.wordIndex] = submitted;
      sprint.totalChars++;
      if (isPerfect) {
        sprint.correctChars++;
        const mult = comboMultiplier(sprint.streak);
        sprint.score += 10 * mult;
        SFX.wordPop(mult);
        if (mult >= 2) spawnXpPop(`+${10 * mult} x${mult}`);
      } else {
        sprint.errorCount++;
        sprint.secErrors++;
        sprint.streak = 0;
        SFX.playMistakeVoice(sprint.errorCount);
        if (sprint.errorCount > ERROR_STOP_LIMIT) {
          finishSprint({ abortedByErrors: true });
          return;
        }
      }

      updateSprintWordDOM(sprint.wordIndex);
      sprint.wordIndex++;
      sprint.wordStart = (sprint.wordStart || 0) + spaceIdx + 1;
      sprint.typed = '';

      if (sprint.type === 'time' && sprint.wordIndex >= sprint.words.length - 15) {
        const extra = generateSprintWords().slice(0, 40);
        const flow = $('words-flow');
        extra.forEach((word) => {
          const wi = sprint.words.length;
          sprint.words.push(word);
          const wEl = document.createElement('span');
          wEl.className = 'word';
          wEl.dataset.wi = wi;
          for (let ci = 0; ci < word.length; ci++) {
            const ch = document.createElement('span');
            ch.className = 'ch';
            ch.textContent = word[ci];
            wEl.appendChild(ch);
          }
          flow.appendChild(wEl);
        });
      }

      if (sprint.wordIndex >= sprint.words.length) {
        finishSprint();
        return;
      }

      // If mobile IME committed trailing characters after the space in the same event, keep them synced
      const remainder = fullVal.slice(sprint.wordStart);
      if (remainder && !remainder.includes(' ')) {
        sprint.typed = remainder;
      }

      updateSprintWordDOM(sprint.wordIndex);
      updateSprintCaret();
      updateSprintHUD();
      return;
    }

    // Handle one or more newly inserted characters (mobile autocorrect/glide-safe)
    const startPos = val.length > prev.length && val.slice(0, prev.length).toLowerCase() === prev.toLowerCase()
      ? prev.length
      : Math.max(0, val.length - 1);

    // If IME replaced an existing character with same length, just re-sync display without false error
    if (val.length === prev.length) {
      sprint.typed = val;
      updateSprintWordDOM(sprint.wordIndex);
      updateSprintCaret();
      return;
    }

    for (let pos = startPos; pos < val.length; pos++) {
      const ch = val[pos];
      const expected = target[pos];
      sprint.totalChars++;
      if (sprintKbCtrl) sprintKbCtrl.flashKey(ch);

      if (expected && sprintCharsMatch(ch, expected)) {
        sprint.correctChars++;
        sprint.streak++;
        if (sprint.streak > sprint.maxStreak) sprint.maxStreak = sprint.streak;
        sprint.score += comboMultiplier(sprint.streak);
        SFX.click(false);
        Store.recordKey(expected, true, latency);
      } else {
        sprint.errorCount++;
        sprint.secErrors++;
        sprint.streak = 0;
        SFX.playMistakeVoice(sprint.errorCount);
        const stage = $('sprint-stage');
        stage.classList.remove('shake');
        void stage.offsetWidth;
        stage.classList.add('shake');
        if (expected) {
          Store.recordKey(expected, false, latency);
          const ek = expected.toLowerCase();
          sprint.runMissMap[ek] = (sprint.runMissMap[ek] || 0) + 1;
        }
        if (sprint.errorCount > ERROR_STOP_LIMIT) {
          updateSprintWordDOM(sprint.wordIndex);
          updateSprintHUD();
          finishSprint({ abortedByErrors: true });
          return;
        }
      }
    }

    sprint.typed = val;
    updateSprintWordDOM(sprint.wordIndex);
    updateSprintCaret();

    // Auto-finish words mode on last word exact match
    if (sprint.type === 'words' && sprint.wordIndex === sprint.words.length - 1 && sprintWordsMatch(val, target)) {
      finishSprint();
      return;
    }

    updateSprintHUD();
  }

  // ==================== 2. FALLING METEORS ARCADE ====================
  const meteor = {
    diff: 'normal',
    pool: 'common',
    running: false,
    items: [],
    lockedId: null,
    nextId: 1,
    wave: 1,
    destroyedInWave: 0,
    score: 0,
    lives: 5,
    streak: 0,
    maxStreak: 0,
    correctChars: 0,
    totalChars: 0,
    startTime: 0,
    lastFrame: 0,
    spawnTimer: 0,
    freezeUntil: 0,
    rafId: null,
    samples: [],
    lastSampleSec: 0
  };

  const METEOR_DIFF = {
    chill: { speed: 28, spawnMs: 2500, waveStep: 4 },
    normal: { speed: 44, spawnMs: 1850, waveStep: 6 },
    hyper: { speed: 66, spawnMs: 1350, waveStep: 8 }
  };

  function getMeteorWord() {
    if (meteor.pool === 'code') {
      const codeWords = ['const','let','async','await','return','filter','reduce','splice','object','lambda','import','export','window','cursor','canvas','render','module','string','number','buffer','socket','schema','parser','vector'];
      return pick(codeWords);
    }
    if (meteor.pool === 'weak') {
      return generateWeakKeyWords(1, true)[0];
    }
    return pick(DATA.meteorShortWords);
  }

  function spawnMeteor() {
    const arena = $('meteor-arena');
    const width = arena.clientWidth || 760;
    const word = getMeteorWord();
    const roll = Math.random();
    let kind = 'normal';
    if (roll < 0.1) kind = 'gold';
    else if (roll < 0.17) kind = 'ice';
    else if (roll < 0.22 && meteor.lives < 5) kind = 'heal';

    const el = document.createElement('div');
    el.className = 'meteor-word' + (kind !== 'normal' ? ' ' + kind : '');
    const xPct = 10 + Math.random() * 80;
    const x = (width * xPct) / 100;
    el.style.left = `${x}px`;
    el.style.top = '-28px';
    el.innerHTML = `<span class="pending">${word}</span>`;
    $('meteor-layer').appendChild(el);

    const cfg = METEOR_DIFF[meteor.diff];
    const speedMult = 1 + (meteor.wave - 1) * 0.14;
    meteor.items.push({
      id: meteor.nextId++,
      word,
      kind,
      x,
      y: -28,
      speed: cfg.speed * speedMult * (0.85 + Math.random() * 0.3),
      el
    });
  }

  function drawLaser(target) {
    const line = $('meteor-laser-line');
    if (!target) {
      line.classList.add('hidden');
      return;
    }
    const arena = $('meteor-arena');
    const w = arena.clientWidth;
    const h = arena.clientHeight;
    line.setAttribute('x1', w / 2);
    line.setAttribute('y1', h - 32);
    line.setAttribute('x2', target.x);
    line.setAttribute('y2', target.y + 18);
    line.classList.remove('hidden');
  }

  // Fire a crisp glowing bullet dot from turret to target on each hit
  function fireBulletTracer(target) {
    const arena = $('meteor-arena');
    if (!arena || !target) return;
    const startX = arena.clientWidth / 2;
    const startY = arena.clientHeight - 32;
    const endX = target.x;
    const endY = target.y + 18;

    const dot = document.createElement('span');
    dot.className = 'bullet-tracer';
    dot.style.left = `${startX}px`;
    dot.style.top = `${startY}px`;
    arena.appendChild(dot);

    if (dot.animate) {
      const anim = dot.animate(
        [
          { left: `${startX}px`, top: `${startY}px`, opacity: 1, transform: 'translate(-50%, -50%) scale(1.25)' },
          { left: `${endX}px`, top: `${endY}px`, opacity: 0.9, transform: 'translate(-50%, -50%) scale(0.9)' }
        ],
        { duration: 120, easing: 'linear' }
      );
      anim.onfinish = () => dot.remove();
    } else {
      dot.remove();
    }

    target.el.classList.remove('bubble-hit');
    void target.el.offsetWidth;
    target.el.classList.add('bubble-hit');
  }

  function updateMeteorHUD() {
    const elapsed = Math.max(1, (performance.now() - meteor.startTime) / 1000);
    const wpm = meteor.running ? Math.round((meteor.correctChars / 5) / (elapsed / 60)) : 0;
    $('meteor-wave').textContent = meteor.wave;
    $('meteor-score').textContent = meteor.score;
    $('meteor-wpm').textContent = wpm;
    $('meteor-streak').textContent = meteor.streak;
    const livesEl = $('meteor-lives');
    livesEl.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<span class="shield-pip${i >= meteor.lives ? ' lost' : ''}" aria-hidden="true"></span>`
    ).join('');
    livesEl.setAttribute('aria-label', `${meteor.lives} of 5 shields remaining`);
  }

  function meteorLoop(now) {
    if (!meteor.running) return;
    const dt = Math.min(0.08, (now - meteor.lastFrame) / 1000);
    meteor.lastFrame = now;

    const arena = $('meteor-arena');
    const floorY = arena.clientHeight - 54;
    const frozen = now < meteor.freezeUntil;
    $('meteor-freeze-overlay').classList.toggle('hidden', !frozen);

    const cfg = METEOR_DIFF[meteor.diff];
    const spawnInterval = Math.max(700, cfg.spawnMs - (meteor.wave - 1) * 140);
    meteor.spawnTimer += dt * 1000 * (frozen ? 0.45 : 1);
    if (meteor.spawnTimer >= spawnInterval && meteor.items.length < 10) {
      meteor.spawnTimer = 0;
      spawnMeteor();
    }

    let lockedItem = null;
    for (let i = meteor.items.length - 1; i >= 0; i--) {
      const m = meteor.items[i];
      m.y += m.speed * dt * (frozen ? 0.35 : 1);
      m.el.style.top = `${m.y}px`;
      if (m.id === meteor.lockedId) lockedItem = m;

      if (m.y >= floorY) {
        m.el.remove();
        meteor.items.splice(i, 1);
        if (m.id === meteor.lockedId) {
          meteor.lockedId = null;
          $('meteor-input').value = '';
          meteor.prevInputLen = 0;
        }
        meteor.lives--;
        meteor.streak = 0;
        SFX.error();
        const rect = arena.getBoundingClientRect();
        FX.burst(rect.left + m.x, rect.top + floorY, '#fb7185', 22, 6);
        if (meteor.lives <= 0) {
          stopMeteors(true);
          return;
        }
      }
    }

    drawLaser(lockedItem);

    const sec = Math.floor((now - meteor.startTime) / 1000);
    if (sec > meteor.lastSampleSec) {
      meteor.lastSampleSec = sec;
      const wpm = Math.round((meteor.correctChars / 5) / (Math.max(1, sec) / 60));
      meteor.samples.push({ t: sec, wpm, errors: 0 });
    }

    updateMeteorHUD();
    meteor.rafId = requestAnimationFrame(meteorLoop);
  }

  function startMeteors() {
    SFX.stopVoice();
    meteor.running = true;
    meteor.errorCount = 0;
    meteor.items.forEach((m) => m.el.remove());
    meteor.items = [];
    meteor.lockedId = null;
    meteor.wave = 1;
    meteor.destroyedInWave = 0;
    meteor.score = 0;
    meteor.lives = 5;
    meteor.streak = 0;
    meteor.maxStreak = 0;
    meteor.correctChars = 0;
    meteor.totalChars = 0;
    meteor.spawnTimer = 0;
    meteor.freezeUntil = 0;
    meteor.samples = [];
    meteor.lastSampleSec = 0;
    meteor.startTime = performance.now();
    meteor.lastFrame = meteor.startTime;

    $('meteor-overlay').classList.add('hidden');
    const inp = $('meteor-input');
    inp.disabled = false;
    inp.value = '';
    meteor.prevInputLen = 0;
    meteor.prevVal = '';
    inp.focus();

    spawnMeteor();
    setTimeout(() => meteor.running && spawnMeteor(), 600);
    updateMeteorHUD();
    meteor.rafId = requestAnimationFrame(meteorLoop);
  }

  function stopMeteors(showModal = true, opts = {}) {
    const abortedByErrors = !!opts.abortedByErrors;
    meteor.running = false;
    if (meteor.rafId) cancelAnimationFrame(meteor.rafId);
    meteor.rafId = null;
    drawLaser(null);
    $('meteor-freeze-overlay').classList.add('hidden');
    $('meteor-input').disabled = true;
    $('meteor-overlay').classList.remove('hidden');

    if (!showModal) return;

    const elapsed = Math.max(1, (performance.now() - meteor.startTime) / 1000);
    const wpm = Math.round((meteor.correctChars / 5) / (elapsed / 60));
    const acc = meteor.totalChars > 0 ? Math.min(100, Math.round((meteor.correctChars / meteor.totalChars) * 100)) : 100;
    const words = Math.round(meteor.correctChars / 5);
    const xp = abortedByErrors ? Math.round(words * 0.5) : Math.round(meteor.score * 0.4 + meteor.wave * 25);

    const res = Store.recordRun({
      mode: 'meteors',
      modeLabel: `Meteors (${meteor.diff})`,
      wpm,
      acc,
      words,
      maxStreak: meteor.maxStreak,
      wave: meteor.wave,
      xp,
      detail: abortedByErrors ? `Stopped (${meteor.errorCount} err)` : `Wave ${meteor.wave} • ${meteor.score} pts`
    });
    handleRunProgression(res);

    showResultsModal({
      origin: 'meteors',
      errorStop: abortedByErrors,
      isNewPb: !abortedByErrors && res.isNewPb,
      celebrate: !abortedByErrors && meteor.wave >= 4,
      title: abortedByErrors ? ERROR_STOP_MSG : `Wave ${meteor.wave} Reached`,
      subtitle: abortedByErrors ? `Meteors · Auto-ended at ${meteor.errorCount} mistakes` : `Falling Meteors • ${meteor.diff.toUpperCase()}`,
      kpis: [
        { label: 'Score', val: meteor.score },
        { label: 'WPM', val: wpm },
        { label: 'Wave', val: meteor.wave },
        { label: 'XP Earned', val: `+${res.totalXpEarned}` }
      ],
      meta: [`Accuracy: ${acc}%`, `Max Streak: ${meteor.maxStreak}`, `Errors: ${meteor.errorCount || 0}`],
      samples: meteor.samples
    });
  }

  function handleMeteorInput() {
    if (!meteor.running) return;
    const inp = $('meteor-input');
    const val = inp.value.replace(/\u00a0/g, ' ').trim().toLowerCase();

    // Ignore no-op IME composition events on mobile keyboards
    if (val === (meteor.prevVal || '')) return;

    if (!val) {
      meteor.prevInputLen = 0;
      meteor.prevVal = '';
      if (meteor.lockedId !== null) {
        const prev = meteor.items.find((m) => m.id === meteor.lockedId);
        if (prev) {
          prev.el.classList.remove('locked');
          prev.el.innerHTML = `<span class="pending">${prev.word}</span>`;
        }
        meteor.lockedId = null;
      }
      return;
    }

    let target = meteor.items.find((m) => m.id === meteor.lockedId);
    if (!target || !target.word.startsWith(val)) {
      target = meteor.items
        .filter((m) => m.word.startsWith(val))
        .sort((a, b) => b.y - a.y)[0];
      meteor.items.forEach((m) => {
        m.el.classList.remove('locked');
        m.el.innerHTML = `<span class="pending">${m.word}</span>`;
      });
      meteor.lockedId = target ? target.id : null;
    }

    if (!target) {
      if (val.length > (meteor.prevInputLen || 0)) {
        meteor.totalChars++;
        meteor.errorCount = (meteor.errorCount || 0) + 1;
        inp.classList.add('wrong-flash');
        setTimeout(() => inp.classList.remove('wrong-flash'), 160);
        SFX.playMistakeVoice(meteor.errorCount);
        if (meteor.errorCount > ERROR_STOP_LIMIT) {
          inp.value = '';
          meteor.prevVal = '';
          stopMeteors(true, { abortedByErrors: true });
          return;
        }
      }
      meteor.prevInputLen = val.length;
      meteor.prevVal = val;
      return;
    }

    if (val.length > (meteor.prevInputLen || 0)) {
      meteor.totalChars++;
      meteor.correctChars++;
      Store.recordKey(val[val.length - 1], true, 140);
      SFX.click(false);
      fireBulletTracer(target);
    }
    meteor.prevInputLen = val.length;
    meteor.prevVal = val;
    target.el.classList.add('locked');
    target.el.innerHTML = `<span class="typed">${target.word.slice(0, val.length)}</span><span class="pending">${target.word.slice(val.length)}</span>`;

    if (val === target.word) {
      const rect = $('meteor-arena').getBoundingClientRect();
      const burstColors = { normal: '#38bdf8', gold: '#fbbf24', ice: '#7dd3fc', heal: '#fb7185' };
      FX.burst(rect.left + target.x, rect.top + target.y + 12, burstColors[target.kind] || '#38bdf8', 22, 6);
      SFX.laser();

      meteor.streak++;
      if (meteor.streak > meteor.maxStreak) meteor.maxStreak = meteor.streak;
      const mult = target.kind === 'gold' ? 2 : 1;
      meteor.score += (target.word.length * 10 + meteor.wave * 5) * mult;

      if (target.kind === 'ice') {
        meteor.freezeUntil = performance.now() + 4500;
        showToast('Time freeze', 'Meteors slowed for 4.5s');
      } else if (target.kind === 'heal') {
        meteor.lives = Math.min(5, meteor.lives + 1);
        showToast('Shield restored', '+1 shield integrity');
      } else if (target.kind === 'gold') {
        showToast('Gold meteor', '2x score and bonus XP');
      }

      target.el.remove();
      meteor.items = meteor.items.filter((m) => m.id !== target.id);
      meteor.lockedId = null;
      inp.value = '';
      meteor.prevInputLen = 0;
      meteor.destroyedInWave++;
      const need = 5 + meteor.wave * 2;
      if (meteor.destroyedInWave >= need) {
        meteor.wave++;
        meteor.destroyedInWave = 0;
        SFX.crit();
        showToast(`Wave ${meteor.wave}`, 'Speed increased');
      }
      updateMeteorHUD();
    }
  }

  // ==================== 3. BOSS RAID RPG ====================
  const boss = {
    selectedIdx: 0,
    running: false,
    hp: 220,
    maxHp: 220,
    playerHp: 100,
    charge: 0,
    phrase: '',
    nextPhrase: '',
    streak: 0,
    maxStreak: 0,
    correctChars: 0,
    totalChars: 0,
    startTime: 0,
    tickId: null,
    samples: [],
    lastSampleSec: 0
  };

  function renderBossSelector() {
    const group = $('boss-select-group');
    const beaten = Store.get().bossesBeaten || [];
    group.innerHTML = '';
    DATA.bosses.forEach((b, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn' + (idx === boss.selectedIdx ? ' active' : '');
      const beatenMark = beaten.includes(b.id) ? ' · cleared' : '';
      btn.textContent = `${b.name}${beatenMark}`;
      btn.addEventListener('click', () => {
        if (boss.running) stopBossBattle(false);
        boss.selectedIdx = idx;
        renderBossSelector();
        loadBossPreview();
      });
      group.appendChild(btn);
    });
    loadBossPreview();
  }

  function loadBossPreview() {
    const b = DATA.bosses[boss.selectedIdx];
    $('boss-name').textContent = b.name;
    $('boss-tier').textContent = b.tier;
    $('boss-hp-fill').style.width = '100%';
    $('boss-hp-text').textContent = `${b.maxHp} / ${b.maxHp}`;
    $('boss-charge-fill').style.width = '0%';
    $('player-hp-fill').style.width = '100%';
    $('player-hp-text').textContent = '100 / 100';
    $('boss-combo-badge').textContent = 'x1';
    $('boss-wpm').textContent = '0';
  }

  function addBossLog(msg, cls = '') {
    const log = $('boss-log');
    const line = document.createElement('div');
    line.className = 'boss-log-line ' + cls;
    line.textContent = msg;
    log.prepend(line);
    while (log.children.length > 4) log.lastChild.remove();
  }

  function popBossDamage(amount, isCrit) {
    const layer = $('boss-dmg-layer');
    const el = document.createElement('div');
    el.className = 'dmg-pop' + (isCrit ? ' crit' : '');
    el.textContent = isCrit ? `CRIT -${amount}!` : `-${amount}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 820);
  }

  function renderBossPhrase(typed = '') {
    const disp = $('boss-word-display');
    let html = '';
    for (let i = 0; i < boss.phrase.length; i++) {
      const ch = boss.phrase[i];
      if (i < typed.length) {
        html += `<span class="${typed[i].toLowerCase() === ch.toLowerCase() ? 'correct' : 'wrong'}">${ch}</span>`;
      } else {
        html += `<span class="pending">${ch}</span>`;
      }
    }
    disp.innerHTML = html;
    $('boss-next-preview').textContent = `Next: ${boss.nextPhrase}`;
  }

  function startBossBattle() {
    SFX.stopVoice();
    const b = DATA.bosses[boss.selectedIdx];
    boss.running = true;
    boss.errorCount = 0;
    boss.hp = b.maxHp;
    boss.maxHp = b.maxHp;
    boss.playerHp = 100;
    boss.charge = 0;
    boss.streak = 0;
    boss.maxStreak = 0;
    boss.correctChars = 0;
    boss.totalChars = 0;
    boss.samples = [];
    boss.lastSampleSec = 0;
    boss.startTime = performance.now();
    boss.phrase = pick(b.phrases);
    boss.nextPhrase = pick(b.phrases);

    $('boss-log').innerHTML = '';
    addBossLog(`Battle started against ${b.name}.`);
    renderBossPhrase('');

    const inp = $('boss-input');
    inp.disabled = false;
    inp.value = '';
    boss.prevInputLen = 0;
    boss.prevVal = '';
    inp.placeholder = 'Type the phrase above to strike!';
    inp.focus();

    $('boss-start-label').textContent = 'Restart';

    if (boss.tickId) clearInterval(boss.tickId);
    boss.tickId = setInterval(() => {
      if (!boss.running) return;
      boss.charge += 100 / (b.chargeSeconds * 10);
      if (boss.charge >= 100) {
        boss.charge = 0;
        boss.playerHp = Math.max(0, boss.playerHp - b.damage);
        boss.streak = 0;
        SFX.error();
        const pc = $('player-card');
        pc.classList.remove('hit');
        void pc.offsetWidth;
        pc.classList.add('hit');
        addBossLog(`${b.name} struck you for ${b.damage} damage.`, 'hurt');
        updateBossHUD();
        if (boss.playerHp <= 0) finishBossBattle(false);
      } else {
        $('boss-charge-fill').style.width = `${Math.min(100, boss.charge)}%`;
      }

      const sec = Math.floor((performance.now() - boss.startTime) / 1000);
      if (sec > boss.lastSampleSec) {
        boss.lastSampleSec = sec;
        const wpm = Math.round((boss.correctChars / 5) / (Math.max(1, sec) / 60));
        boss.samples.push({ t: sec, wpm, errors: 0 });
      }
      updateBossHUD();
    }, 100);
  }

  function updateBossHUD() {
    const elapsed = Math.max(1, (performance.now() - boss.startTime) / 1000);
    const wpm = boss.running ? Math.round((boss.correctChars / 5) / (elapsed / 60)) : 0;
    $('boss-hp-fill').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    $('boss-hp-text').textContent = `${Math.max(0, Math.round(boss.hp))} / ${boss.maxHp}`;
    $('boss-charge-fill').style.width = `${Math.min(100, boss.charge)}%`;
    $('player-hp-fill').style.width = `${boss.playerHp}%`;
    $('player-hp-text').textContent = `${boss.playerHp} / 100`;
    $('boss-combo-badge').textContent = `x${Math.min(4, 1 + Math.floor(boss.streak / 2))}`;
    $('boss-wpm').textContent = wpm;
  }

  function stopBossBattle(showModal = false) {
    boss.running = false;
    if (boss.tickId) {
      clearInterval(boss.tickId);
      boss.tickId = null;
    }
    $('boss-input').disabled = true;
    $('boss-start-label').textContent = 'Fight';
    if (showModal) finishBossBattle(false);
  }

  function finishBossBattle(won, opts = {}) {
    const abortedByErrors = !!opts.abortedByErrors;
    const b = DATA.bosses[boss.selectedIdx];
    boss.running = false;
    if (boss.tickId) {
      clearInterval(boss.tickId);
      boss.tickId = null;
    }
    $('boss-input').disabled = true;
    $('boss-start-label').textContent = 'Fight Again';

    const elapsed = Math.max(1, (performance.now() - boss.startTime) / 1000);
    const wpm = Math.round((boss.correctChars / 5) / (elapsed / 60));
    const acc = boss.totalChars > 0 ? Math.min(100, Math.round((boss.correctChars / boss.totalChars) * 100)) : 100;
    const words = Math.round(boss.correctChars / 5);
    const xp = abortedByErrors ? Math.round(words * 0.5) : (won ? b.xpReward + Math.round(wpm * 1.5) : Math.round(words * 2));

    const res = Store.recordRun({
      mode: 'boss',
      modeLabel: `Boss: ${b.name}`,
      wpm,
      acc,
      words,
      maxStreak: boss.maxStreak,
      xp,
      detail: abortedByErrors ? `Stopped (${boss.errorCount} err)` : (won ? 'VICTORY!' : 'Defeated'),
      bossDefeated: (!abortedByErrors && won) ? b.id : null
    });
    handleRunProgression(res);

    if (won && !abortedByErrors) {
      SFX.fanfare();
      addBossLog(`${b.name} defeated!`, 'win');
      renderBossSelector();
    } else if (abortedByErrors) {
      addBossLog(ERROR_STOP_MSG, 'hurt');
    }

    showResultsModal({
      origin: 'boss',
      errorStop: abortedByErrors,
      isNewPb: !abortedByErrors && res.isNewPb,
      celebrate: !abortedByErrors && won,
      title: abortedByErrors ? ERROR_STOP_MSG : (won ? `${b.name} Defeated` : `Defeated by ${b.name}`),
      subtitle: abortedByErrors ? `Boss Raid · Auto-ended at ${boss.errorCount} mistakes` : `Boss Raid • ${b.tier}`,
      kpis: [
        { label: 'Result', val: abortedByErrors ? 'STOP' : (won ? 'WIN' : 'KO') },
        { label: 'WPM', val: wpm },
        { label: 'Accuracy', val: `${acc}%` },
        { label: 'XP Earned', val: `+${res.totalXpEarned}` }
      ],
      meta: [`HP Remaining: ${boss.playerHp}`, `Errors: ${boss.errorCount || 0}`, `Max Streak: ${boss.maxStreak}`],
      samples: boss.samples
    });
  }

  function handleBossInput() {
    if (!boss.running) return;
    const b = DATA.bosses[boss.selectedIdx];
    const inp = $('boss-input');
    const val = inp.value.replace(/\u00a0/g, ' ');
    const prevVal = boss.prevVal || '';

    // Ignore no-op IME composition events from mobile keyboards
    if (val === prevVal) return;

    const isAdding = val.length > prevVal.length;
    boss.prevInputLen = val.length;
    boss.prevVal = val;
    if (isAdding) {
      const startPos = val.slice(0, prevVal.length).toLowerCase() === prevVal.toLowerCase()
        ? prevVal.length
        : Math.max(0, val.length - 1);
      for (let i = startPos; i < val.length; i++) {
        const ch = val[i];
        const expected = boss.phrase[i];
        boss.totalChars++;
        if (expected && ch.toLowerCase() === expected.toLowerCase()) {
          boss.correctChars++;
          SFX.click(ch === ' ');
          Store.recordKey(expected, true, 130);
        } else {
          boss.errorCount = (boss.errorCount || 0) + 1;
          SFX.playMistakeVoice(boss.errorCount);
          if (expected) Store.recordKey(expected, false, 150);
          if (boss.errorCount > ERROR_STOP_LIMIT) {
            inp.value = '';
            boss.prevVal = '';
            finishBossBattle(false, { abortedByErrors: true });
            return;
          }
        }
      }
    }

    renderBossPhrase(val);

    if (val.toLowerCase() === boss.phrase.toLowerCase()) {
      boss.streak++;
      if (boss.streak > boss.maxStreak) boss.maxStreak = boss.streak;
      const elapsed = Math.max(1, (performance.now() - boss.startTime) / 1000);
      const liveWpm = Math.round((boss.correctChars / 5) / (elapsed / 60));
      const isCrit = boss.streak >= 3;
      const dmg = Math.round((24 + boss.phrase.length * 2.2 + liveWpm * 0.35) * (isCrit ? 1.55 : 1));
      boss.hp = Math.max(0, boss.hp - dmg);
      boss.charge = Math.max(0, boss.charge - 38);

      const bc = $('boss-card');
      bc.classList.remove('hit');
      void bc.offsetWidth;
      bc.classList.add('hit');
      popBossDamage(dmg, isCrit);

      const rect = $('boss-card').getBoundingClientRect();
      FX.burst(rect.left + 50, rect.top + 50, isCrit ? '#fbbf24' : '#38bdf8', isCrit ? 28 : 16, 6);
      if (isCrit) SFX.crit();
      else SFX.wordPop(boss.streak);

      addBossLog(`${isCrit ? 'CRIT! ' : ''}You hit ${b.name} for ${dmg} dmg.`, isCrit ? 'crit' : '');
      inp.value = '';
      boss.prevInputLen = 0;
      boss.prevVal = '';
      boss.phrase = boss.nextPhrase;
      boss.nextPhrase = pick(b.phrases);
      renderBossPhrase('');
      updateBossHUD();

      if (boss.hp <= 0) {
        finishBossBattle(true);
      }
    }
  }

  // ==================== 4. SKILL LAB & STATS ====================
  function renderSkillLab() {
    Store.ensureDailyReset();
    const st = Store.get();
    $('lab-best-wpm').textContent = st.bestWpm;
    $('lab-avg-wpm').textContent = st.totalRuns > 0 ? Math.round(st.sumWpm / st.totalRuns) : 0;
    $('lab-avg-acc').textContent = st.totalRuns > 0 ? `${Math.round(st.sumAcc / st.totalRuns)}%` : '0%';
    $('lab-total-words').textContent = st.totalWords.toLocaleString();
    $('lab-total-runs').textContent = st.totalRuns;

    const pct = Math.min(100, (st.dailyWords / Store.DAILY_GOAL) * 100);
    $('lab-daily-text').textContent = `${st.dailyWords} / ${Store.DAILY_GOAL} words`;
    $('lab-daily-fill').style.width = `${pct}%`;
    $('lab-streak-inline').textContent = `${st.streak}-day streak`;

    const weak = Store.getWeakKeys(6);
    const weakEl = $('lab-weak-keys');
    if (weak.length === 0) {
      weakEl.innerHTML = '<span class="muted">Play a sprint to unlock personalized weak-key diagnostics.</span>';
    } else {
      weakEl.innerHTML = weak
        .map((w) => `<span class="weak-chip">${w.key.toUpperCase()} <small>${Math.round(w.missRate * 100)}% miss · ${w.avgMs}ms</small></span>`)
        .join('');
    }

    labKbCtrl = KB.render($('lab-keyboard'), { heatmap: true, keyStats: st.keyStats });

    // Achievements
    $('lab-ach-count').textContent = `${st.achievements.length} / ${DATA.achievements.length} unlocked`;
    $('lab-achievements').innerHTML = DATA.achievements
      .map((a) => {
        const unlocked = st.achievements.includes(a.id);
        return `
          <div class="ach-item ${unlocked ? 'unlocked' : ''}">
            <span class="ach-dot" aria-hidden="true"></span>
            <div>
              <div class="ach-title">${a.title}</div>
              <div class="ach-desc">${a.desc}</div>
            </div>
          </div>`;
      })
      .join('');

    // History table
    const tbody = $('lab-history-body');
    if (!st.history.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted center">No runs yet — finish a game to start tracking!</td></tr>';
    } else {
      tbody.innerHTML = st.history
        .map((r) => `
          <tr>
            <td>${r.mode}</td>
            <td><strong>${r.wpm}</strong></td>
            <td>${r.acc}%</td>
            <td>${r.detail || '—'}</td>
            <td style="color:var(--good)">+${r.xp}</td>
            <td class="muted">${timeAgo(r.ts)}</td>
          </tr>`)
        .join('');
    }
  }

  function launchWeakKeyDrill() {
    closeResultsModal();
    sprint.pool = 'weak';
    document.querySelectorAll('#sprint-pool-group .opt-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pool === 'weak');
    });
    if (activeMode !== 'sprint') switchMode('sprint');
    else {
      resetSprint();
      focusSprint();
    }
    showToast('Weak-key drill', 'Built from your slowest or missed keys.');
  }

  // ==================== 5. DEVELOPER LANGUAGE MODE ====================
  const dev = {
    langId: 'js',
    style: 'tokens', // 'tokens' | 'snippets'
    duration: 30,
    words: [],
    wordIndex: 0,
    typed: '',
    wordResults: [],
    started: false,
    finished: false,
    startTime: 0,
    lastKeyTime: 0,
    timerId: null,
    elapsed: 0,
    correctChars: 0,
    totalChars: 0,
    errorCount: 0,
    secErrors: 0,
    streak: 0,
    maxStreak: 0,
    samples: [],
    runMissMap: {}
  };

  function currentDevLang() {
    return DATA.devLanguages.find((l) => l.id === dev.langId) || DATA.devLanguages[0];
  }

  function closeDevDropdowns() {
    ['dev-lang-dropdown', 'dev-time-dropdown'].forEach((id) => {
      const dd = $(id);
      if (dd) dd.classList.remove('open');
    });
    ['dev-lang-trigger', 'dev-time-trigger'].forEach((id) => {
      const btn = $(id);
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  function renderDevLanguages() {
    const menu = $('dev-lang-menu');
    const triggerText = $('dev-lang-trigger-text');
    const lang = currentDevLang();
    if (triggerText) triggerText.textContent = `Language: ${lang.name}`;
    if (!menu) return;
    menu.innerHTML = '';
    DATA.devLanguages.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = item.id === dev.langId;
      btn.className = 'rival-option' + (active ? ' active' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.textContent = item.name;
      btn.addEventListener('click', () => {
        dev.langId = item.id;
        renderDevLanguages();
        closeDevDropdowns();
        resetDev();
        focusDev();
      });
      menu.appendChild(btn);
    });
  }

  function renderDevSymbols() {
    const lang = currentDevLang();
    $('dev-lang-label').textContent = `${lang.name} keys`;
    $('dev-symbols-list').innerHTML = lang.symbols
      .map((s) => `<span class="dev-sym-chip">${s.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`)
      .join('');
  }

  function generateDevWords(count = 90) {
    const lang = currentDevLang();
    if (dev.style === 'snippets') {
      const text = shuffle(lang.snippets).concat(shuffle(lang.snippets)).join(' ');
      return text.split(/\s+/).filter(Boolean).slice(0, count);
    }
    return Array.from({ length: count }, () => pick(lang.tokens));
  }

  function appendDevWords(extraCount = 40) {
    const extra = generateDevWords(extraCount);
    const flow = $('dev-words-flow');
    extra.forEach((word) => {
      const wi = dev.words.length;
      dev.words.push(word);
      const wEl = document.createElement('span');
      wEl.className = 'word';
      wEl.dataset.wi = wi;
      for (let ci = 0; ci < word.length; ci++) {
        const ch = document.createElement('span');
        ch.className = 'ch';
        ch.textContent = word[ci];
        wEl.appendChild(ch);
      }
      flow.appendChild(wEl);
    });
  }

  function renderDevWords() {
    const flow = $('dev-words-flow');
    flow.innerHTML = '';
    flow.style.transform = 'translateY(0px)';
    dev.words.forEach((word, wi) => {
      const wEl = document.createElement('span');
      wEl.className = 'word' + (wi === 0 ? ' active-word' : '');
      wEl.dataset.wi = wi;
      for (let ci = 0; ci < word.length; ci++) {
        const ch = document.createElement('span');
        ch.className = 'ch';
        ch.textContent = word[ci];
        wEl.appendChild(ch);
      }
      flow.appendChild(wEl);
    });
    updateDevCaret();
  }

  function updateDevWordDOM(wi) {
    const flow = $('dev-words-flow');
    const wEl = flow.children[wi];
    if (!wEl) return;
    const target = dev.words[wi];
    const isCurrent = wi === dev.wordIndex;
    const val = isCurrent ? dev.typed : (dev.wordResults[wi] || '');

    wEl.className = 'word' + (isCurrent ? ' active-word' : '');
    if (!isCurrent && val !== target) wEl.classList.add('error-word');
    wEl.innerHTML = '';
    for (let i = 0; i < target.length; i++) {
      const sp = document.createElement('span');
      sp.className = 'ch';
      sp.textContent = target[i];
      if (i < val.length) sp.classList.add(val[i] === target[i] ? 'correct' : 'wrong');
      wEl.appendChild(sp);
    }
    if (val.length > target.length) {
      for (let i = target.length; i < val.length; i++) {
        const sp = document.createElement('span');
        sp.className = 'ch extra';
        sp.textContent = val[i];
        wEl.appendChild(sp);
      }
    }
  }

  function updateDevCaret() {
    const flow = $('dev-words-flow');
    const viewport = $('dev-viewport');
    const caret = $('dev-caret');
    const wEl = flow.children[dev.wordIndex];
    if (!wEl) return;

    const rowH = parseFloat(getComputedStyle(viewport).lineHeight) || wEl.offsetHeight || 52;
    const caretH = caret.offsetHeight || 30;
    const rowTop = wEl.offsetTop;
    const shiftLines = Math.max(0, Math.round(rowTop / rowH) - 1);
    flow.style.transform = `translateY(${-shiftLines * rowH}px)`;

    const chars = wEl.children;
    let x = wEl.offsetLeft;
    const y = rowTop - shiftLines * rowH + (rowH - caretH) / 2;
    if (dev.typed.length === 0) x = wEl.offsetLeft;
    else if (dev.typed.length <= chars.length) {
      const t = chars[dev.typed.length - 1];
      x = wEl.offsetLeft + t.offsetLeft + t.offsetWidth;
    } else {
      const last = chars[chars.length - 1];
      x = wEl.offsetLeft + (last ? last.offsetLeft + last.offsetWidth : 0);
    }
    caret.style.transform = `translate(${x}px, ${y}px)`;
  }

  function updateDevHUD() {
    const mins = Math.max(1 / 60, dev.elapsed / 60);
    const wpm = dev.started ? Math.round((dev.correctChars / 5) / mins) : 0;
    const acc = dev.totalChars > 0 ? Math.max(0, Math.min(100, Math.round(((dev.totalChars - dev.errorCount) / dev.totalChars) * 100))) : 100;
    $('dev-wpm').textContent = wpm;
    $('dev-timer').textContent = Math.max(0, Math.ceil(dev.duration - dev.elapsed));
    $('dev-acc').textContent = `${acc}%`;
    $('dev-combo').innerHTML = `x${comboMultiplier(dev.streak)} <small>(${dev.streak})</small>`;
    $('dev-errors').textContent = dev.errorCount;
  }

  function startDevTimer() {
    if (dev.started) return;
    dev.started = true;
    dev.startTime = performance.now();
    dev.lastKeyTime = dev.startTime;
    $('dev-stage').classList.add('typing');

    dev.timerId = setInterval(() => {
      dev.elapsed = (performance.now() - dev.startTime) / 1000;
      const mins = Math.max(1 / 60, dev.elapsed / 60);
      const wpm = Math.round((dev.correctChars / 5) / mins);
      dev.samples.push({ t: Math.round(dev.elapsed), wpm, errors: dev.secErrors });
      dev.secErrors = 0;
      updateDevHUD();
      if (dev.elapsed >= dev.duration) finishDev();
    }, 1000);
  }

  function finishDev(opts = {}) {
    if (dev.finished) return;
    dev.finished = true;
    const abortedByErrors = !!opts.abortedByErrors;
    if (dev.timerId) {
      clearInterval(dev.timerId);
      dev.timerId = null;
    }
    const inp = $('dev-input');
    if (inp) inp.blur();

    const lang = currentDevLang();
    const totalSec = Math.max(1, dev.elapsed || (performance.now() - dev.startTime) / 1000);
    const mins = totalSec / 60;
    const wpm = Math.round((dev.correctChars / 5) / mins);
    const rawWpm = Math.round((dev.totalChars / 5) / mins);
    const acc = dev.totalChars > 0 ? Math.max(0, Math.min(100, Math.round(((dev.totalChars - dev.errorCount) / dev.totalChars) * 100))) : 100;
    const consistency = computeConsistency(dev.samples);
    const wordsTyped = Math.max(dev.wordIndex, Math.round(dev.correctChars / 5));
    const xp = abortedByErrors ? Math.round(wordsTyped * 0.5) : Math.round(wordsTyped * 2.5 + wpm * 1.2 + (acc >= 96 ? 40 : 0));

    const runWeakKeys = Object.entries(dev.runMissMap)
      .map(([key, misses]) => ({ key, misses }))
      .sort((a, b) => b.misses - a.misses)
      .slice(0, 4);

    const res = Store.recordRun({
      mode: 'dev',
      modeLabel: `Dev: ${lang.name}`,
      wpm,
      acc,
      words: wordsTyped,
      maxStreak: dev.maxStreak,
      xp,
      detail: abortedByErrors ? `Stopped (${dev.errorCount} err)` : `${dev.style === 'snippets' ? 'Real Code' : 'Syntax'} • ${dev.duration}s`,
      isCodeRun: !abortedByErrors
    });
    handleRunProgression(res);

    showResultsModal({
      origin: 'dev',
      errorStop: abortedByErrors,
      isNewPb: !abortedByErrors && res.isNewPb,
      celebrate: !abortedByErrors && wpm >= 45,
      title: abortedByErrors ? ERROR_STOP_MSG : `${lang.name} Complete`,
      subtitle: abortedByErrors
        ? `Developer · Auto-ended at ${dev.errorCount} mistakes`
        : `${lang.name} · ${dev.style === 'snippets' ? 'Real Code' : 'Syntax Keys'} · ${dev.duration}s`,
      kpis: [
        { label: 'WPM', val: wpm },
        { label: 'Accuracy', val: `${acc}%` },
        { label: 'Consistency', val: `${consistency}%` },
        { label: 'XP Earned', val: `+${res.totalXpEarned}` }
      ],
      meta: [`Raw WPM: ${rawWpm}`, `Max Combo: ${dev.maxStreak} chars`, `Errors: ${dev.errorCount}`],
      samples: dev.samples,
      weakKeys: runWeakKeys
    });
  }

  function resetDev() {
    SFX.stopVoice();
    if (dev.timerId) {
      clearInterval(dev.timerId);
      dev.timerId = null;
    }
    dev.words = generateDevWords(90);
    dev.wordIndex = 0;
    dev.typed = '';
    dev.wordStart = 0;
    dev.wordResults = [];
    dev.started = false;
    dev.finished = false;
    dev.elapsed = 0;
    dev.correctChars = 0;
    dev.totalChars = 0;
    dev.errorCount = 0;
    dev.secErrors = 0;
    dev.streak = 0;
    dev.maxStreak = 0;
    dev.samples = [];
    dev.runMissMap = {};
    const inp = $('dev-input');
    if (inp) inp.value = '';
    $('dev-stage').classList.remove('typing');
    renderDevSymbols();
    renderDevWords();
    updateDevHUD();
  }

  function focusDev() {
    const inp = $('dev-input');
    if (inp) {
      inp.focus({ preventScroll: true });
      try {
        const len = inp.value.length;
        inp.setSelectionRange(len, len);
      } catch {}
    }
  }

  function handleDevInput() {
    if (dev.finished || activeMode !== 'dev') return;
    if (!dev.started) startDevTimer();

    const inp = $('dev-input');
    const fullVal = inp.value.replace(/\u00a0/g, ' ');

    // Non-destructive buffer: never clear input.value mid-run on Space so mobile IME stays in sync
    if (fullVal.length < (dev.wordStart || 0)) {
      dev.wordStart = fullVal.length;
      dev.typed = '';
      updateDevWordDOM(dev.wordIndex);
      updateDevCaret();
      return;
    }

    // Skip accidental leading spaces so the code token never shifts off by 1 character
    while ((dev.wordStart || 0) < fullVal.length && fullVal[dev.wordStart || 0] === ' ') {
      dev.wordStart = (dev.wordStart || 0) + 1;
    }

    const val = fullVal.slice(dev.wordStart || 0);
    const prev = dev.typed;

    // Ignore no-op IME composition events from mobile keyboards
    if (val === prev) return;

    const now = performance.now();
    const latency = now - dev.lastKeyTime;
    dev.lastKeyTime = now;

    if (val.length < prev.length) {
      dev.typed = val;
      updateDevWordDOM(dev.wordIndex);
      updateDevCaret();
      return;
    }

    const target = dev.words[dev.wordIndex] || '';

    const spaceIdx = val.indexOf(' ');
    if (spaceIdx !== -1) {
      const submitted = val.slice(0, spaceIdx);
      if (!submitted.length) {
        dev.wordStart = (dev.wordStart || 0) + 1;
        dev.typed = '';
        return;
      }
      SFX.click(true);
      dev.wordResults[dev.wordIndex] = submitted;
      dev.totalChars++;
      if (submitted === target) {
        dev.correctChars++;
        SFX.wordPop(comboMultiplier(dev.streak));
      } else {
        dev.errorCount++;
        dev.secErrors++;
        dev.streak = 0;
        SFX.playMistakeVoice(dev.errorCount);
        if (dev.errorCount > ERROR_STOP_LIMIT) {
          finishDev({ abortedByErrors: true });
          return;
        }
      }
      updateDevWordDOM(dev.wordIndex);
      dev.wordIndex++;
      dev.wordStart = (dev.wordStart || 0) + spaceIdx + 1;
      dev.typed = '';
      if (dev.wordIndex >= dev.words.length - 15) appendDevWords(40);
      const remainder = fullVal.slice(dev.wordStart);
      if (remainder && !remainder.includes(' ')) dev.typed = remainder;
      updateDevWordDOM(dev.wordIndex);
      updateDevCaret();
      updateDevHUD();
      return;
    }

    if (val.length === prev.length) {
      dev.typed = val;
      updateDevWordDOM(dev.wordIndex);
      updateDevCaret();
      return;
    }

    const startPos = val.startsWith(prev) ? prev.length : Math.max(0, val.length - 1);
    for (let pos = startPos; pos < val.length; pos++) {
      const ch = val[pos];
      const expected = target[pos];
      dev.totalChars++;
      if (expected && ch === expected) {
        dev.correctChars++;
        dev.streak++;
        if (dev.streak > dev.maxStreak) dev.maxStreak = dev.streak;
        SFX.click(false);
        Store.recordKey(expected, true, latency);
      } else {
        dev.errorCount++;
        dev.secErrors++;
        dev.streak = 0;
        SFX.playMistakeVoice(dev.errorCount);
        const stage = $('dev-stage');
        stage.classList.remove('shake');
        void stage.offsetWidth;
        stage.classList.add('shake');
        if (expected) {
          Store.recordKey(expected, false, latency);
          const ek = expected.toLowerCase();
          dev.runMissMap[ek] = (dev.runMissMap[ek] || 0) + 1;
        }
        if (dev.errorCount > ERROR_STOP_LIMIT) {
          updateDevWordDOM(dev.wordIndex);
          updateDevHUD();
          finishDev({ abortedByErrors: true });
          return;
        }
      }
    }

    dev.typed = val;
    updateDevWordDOM(dev.wordIndex);
    updateDevCaret();
    updateDevHUD();
  }

  // ==================== EVENT WIRING ====================
  function bindEvents() {
    // 3D Adaptive collapsing nav pill (hover on desktop, tap toggle on mobile/touch)
    const modeNav = $('mode-nav');
    const pillCollapsedView = modeNav ? modeNav.querySelector('.pill-collapsed-view') : null;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let pillCollapseTimer = null;

    function expandNavPill() {
      if (pillCollapseTimer) {
        clearTimeout(pillCollapseTimer);
        pillCollapseTimer = null;
      }
      if (!modeNav) return;
      modeNav.classList.add('expanded');
      modeNav.setAttribute('aria-expanded', 'true');
    }

    function collapseNavPill(delayMs = 0) {
      if (pillCollapseTimer) clearTimeout(pillCollapseTimer);
      const run = () => {
        if (!modeNav) return;
        modeNav.classList.remove('expanded');
        modeNav.setAttribute('aria-expanded', 'false');
        // Always reset horizontal scroll so the collapsed active pill stays perfectly centered
        modeNav.scrollLeft = 0;
        const row = modeNav.querySelector('.pill-expanded-row');
        if (row) row.scrollLeft = 0;
      };
      if (delayMs > 0) pillCollapseTimer = setTimeout(run, delayMs);
      else run();
    }

    if (modeNav) {
      if (canHover) {
        // Desktop: smooth hover open / close
        modeNav.addEventListener('mouseenter', expandNavPill);
        modeNav.addEventListener('mouseleave', () => collapseNavPill(100));
        modeNav.addEventListener('focusin', expandNavPill);
        modeNav.addEventListener('focusout', (e) => {
          if (!modeNav.contains(e.relatedTarget)) collapseNavPill(250);
        });
      }

      // Mobile & desktop fallback: tap the collapsed active pill (e.g. "Home") to open all tabs
      if (pillCollapsedView) {
        pillCollapsedView.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!modeNav.classList.contains('expanded')) {
            expandNavPill();
          }
        });
      }

      modeNav.addEventListener('click', (e) => {
        if (!modeNav.classList.contains('expanded') && !e.target.closest('.nav-tab')) {
          e.stopPropagation();
          expandNavPill();
        }
      });

      // Tap / click outside collapses the pill cleanly
      document.addEventListener('click', (e) => {
        if (modeNav.classList.contains('expanded') && !modeNav.contains(e.target)) {
          collapseNavPill(0);
        }
      });
    }

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        // Ignore accidental tap if pill is still collapsed
        if (modeNav && !modeNav.classList.contains('expanded')) {
          e.stopPropagation();
          expandNavPill();
          return;
        }
        const targetMode = btn.dataset.mode;
        if (modeNav) {
          modeNav.classList.add('is-transitioning');
          setTimeout(() => modeNav.classList.remove('is-transitioning'), 400);
        }
        switchMode(targetMode);
        // Smoothly collapse back to only the active mode button
        collapseNavPill(0);
        btn.blur();
      });
    });
    $('btn-open-profile').addEventListener('click', () => {
      closeSidebar();
      switchMode('lab');
    });

    // Right settings sidebar toggle
    $('btn-open-sidebar').addEventListener('click', () => {
      const isOpen = $('settings-drawer').classList.contains('open');
      if (isOpen) closeSidebar();
      else openSidebar();
    });
    $('btn-close-sidebar').addEventListener('click', closeSidebar);
    $('drawer-backdrop').addEventListener('click', closeSidebar);

    // Subtle click ripple delegation
    document.addEventListener('click', (e) => {
      const target = e.target.closest('.btn, .opt-btn, .nav-tab');
      if (target && !target.disabled) spawnRipple(target, e);
    });

    // Scroll progress & sticky header border
    window.addEventListener('scroll', updateScrollUI, { passive: true });

    // Theme toggle with zero-flash synchronized circular View Transition
    let themeAnimating = false;
    $('btn-theme').addEventListener('click', () => {
      if (themeAnimating) return;
      const btn = $('btn-theme');
      const idx = DATA.themes.findIndex((t) => t.id === Store.get().theme);
      const nextTheme = DATA.themes[(idx + 1) % DATA.themes.length];
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const swapAndAnimateIcon = () => {
        applyTheme(nextTheme.id);
        const iconSvg = $('theme-icon-svg');
        if (iconSvg && !reduced) {
          iconSvg.classList.remove('theme-icon-to-sun', 'theme-icon-to-moon');
          void iconSvg.getBoundingClientRect();
          iconSvg.classList.add(nextTheme.isLight ? 'theme-icon-to-sun' : 'theme-icon-to-moon');
        }
      };

      if (!document.startViewTransition || reduced) {
        swapAndAnimateIcon();
        return;
      }

      const { left, top, width, height } = btn.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const maxDistance = Math.hypot(
        Math.max(centerX, window.innerWidth - centerX),
        Math.max(centerY, window.innerHeight - centerY)
      );

      // Set exact origin & radius BEFORE snapshot so frame 0 starts at 0px
      const root = document.documentElement;
      root.style.setProperty('--vt-x', `${centerX}px`);
      root.style.setProperty('--vt-y', `${centerY}px`);
      root.style.setProperty('--vt-r', `${maxDistance}px`);

      themeAnimating = true;
      const transition = document.startViewTransition(() => {
        // Freeze CSS transitions so old & new snapshots are crisp final colors
        root.classList.add('theme-vt-active');
        swapAndAnimateIcon();
        // Force synchronous style/layout flush for the new snapshot
        void root.offsetHeight;
      });

      transition.finished.finally(() => {
        root.classList.remove('theme-vt-active');
        themeAnimating = false;
      });
    });
    $('btn-sound').addEventListener('click', () => {
      const next = SFX.cycleMode();
      applySoundIcon(next);
      SFX.click(false);
    });

    // Sprint submode (time vs words)
    document.querySelectorAll('#sprint-submode-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sprint.type = btn.dataset.sprintType;
        document.querySelectorAll('#sprint-submode-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const amtGroup = $('sprint-amount-group');
        const options = sprint.type === 'time' ? [15, 30, 60, 120] : [15, 25, 50, 100];
        sprint.amount = options[1];
        amtGroup.innerHTML = options
          .map((n) => `<button type="button" class="opt-btn ${n === sprint.amount ? 'active' : ''}" data-amount="${n}">${n}${sprint.type === 'time' ? 's' : ''}</button>`)
          .join('');
        amtGroup.querySelectorAll('.opt-btn').forEach((ab) => {
          ab.addEventListener('click', () => {
            sprint.amount = Number(ab.dataset.amount);
            amtGroup.querySelectorAll('.opt-btn').forEach((x) => x.classList.toggle('active', x === ab));
            resetSprint();
            focusSprint();
          });
        });
        resetSprint();
        focusSprint();
      });
    });

    // Sprint initial amount buttons
    document.querySelectorAll('#sprint-amount-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sprint.amount = Number(btn.dataset.amount);
        document.querySelectorAll('#sprint-amount-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
        resetSprint();
        focusSprint();
      });
    });

    // Sprint pool buttons
    document.querySelectorAll('#sprint-pool-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sprint.pool = btn.dataset.pool;
        document.querySelectorAll('#sprint-pool-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
        resetSprint();
        focusSprint();
      });
    });

    // Rival select (synced hidden select + custom rounded bordered dropdown)
    const rivalDropdown = $('rival-dropdown');
    const rivalTrigger = $('rival-trigger');
    const rivalTriggerText = $('rival-trigger-text');
    const rivalSelect = $('sprint-rival-select');

    function closeRivalMenu() {
      if (!rivalDropdown) return;
      rivalDropdown.classList.remove('open');
      if (rivalTrigger) rivalTrigger.setAttribute('aria-expanded', 'false');
    }

    if (rivalTrigger && rivalDropdown) {
      rivalTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = rivalDropdown.classList.toggle('open');
        rivalTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      document.querySelectorAll('#rival-menu .rival-option').forEach((opt) => {
        opt.addEventListener('click', () => {
          const val = opt.dataset.value;
          rivalSelect.value = val;
          rivalTriggerText.textContent = opt.textContent;
          document.querySelectorAll('#rival-menu .rival-option').forEach((o) => {
            const on = o === opt;
            o.classList.toggle('active', on);
            o.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          sprint.rival = val;
          updateRivalUI();
          closeRivalMenu();
        });
      });

      document.addEventListener('click', (e) => {
        if (!rivalDropdown.contains(e.target)) closeRivalMenu();
      });
    }

    rivalSelect.addEventListener('change', (e) => {
      sprint.rival = e.target.value;
      updateRivalUI();
      focusSprint();
    });

    // Toggle guide keyboard
    $('btn-toggle-kb').addEventListener('click', () => {
      Store.get().showGuideKb = !Store.get().showGuideKb;
      Store.save();
      syncGuideKeyboard();
      focusSprint();
    });

    // Sprint input focus & events
    const stage = $('sprint-stage');
    const sInput = $('sprint-input');
    stage.addEventListener('click', focusSprint);
    sInput.addEventListener('focus', () => stage.classList.add('focused'));
    sInput.addEventListener('blur', () => stage.classList.remove('focused'));
    sInput.addEventListener('input', handleSprintInput);

    $('btn-sprint-restart').addEventListener('click', () => {
      resetSprint();
      focusSprint();
    });
    $('btn-sprint-newtext').addEventListener('click', () => {
      resetSprint();
      focusSprint();
    });

    // Meteor events
    document.querySelectorAll('#meteor-diff-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        meteor.diff = btn.dataset.mdiff;
        document.querySelectorAll('#meteor-diff-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.querySelectorAll('#meteor-pool-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        meteor.pool = btn.dataset.mpool;
        document.querySelectorAll('#meteor-pool-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    $('btn-meteor-start').addEventListener('click', startMeteors);
    $('btn-meteor-stop').addEventListener('click', () => {
      if (meteor.running) stopMeteors(true);
    });
    $('meteor-input').addEventListener('input', handleMeteorInput);

    // Boss events
    $('btn-boss-start').addEventListener('click', startBossBattle);
    $('boss-input').addEventListener('input', handleBossInput);

    // Developer events (Language & Time custom dropdowns + Practice style)
    const devLangDd = $('dev-lang-dropdown');
    const devLangTrigger = $('dev-lang-trigger');
    const devTimeDd = $('dev-time-dropdown');
    const devTimeTrigger = $('dev-time-trigger');

    if (devLangTrigger && devLangDd) {
      devLangTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !devLangDd.classList.contains('open');
        closeDevDropdowns();
        if (willOpen) {
          devLangDd.classList.add('open');
          devLangTrigger.setAttribute('aria-expanded', 'true');
        }
      });
    }

    if (devTimeTrigger && devTimeDd) {
      devTimeTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !devTimeDd.classList.contains('open');
        closeDevDropdowns();
        if (willOpen) {
          devTimeDd.classList.add('open');
          devTimeTrigger.setAttribute('aria-expanded', 'true');
        }
      });
    }

    document.querySelectorAll('#dev-time-menu .rival-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        dev.duration = Number(btn.dataset.devTime);
        $('dev-time-trigger-text').textContent = `Time: ${dev.duration}s`;
        document.querySelectorAll('#dev-time-menu .rival-option').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        closeDevDropdowns();
        resetDev();
        focusDev();
      });
    });

    document.addEventListener('click', (e) => {
      if (devLangDd && !devLangDd.contains(e.target) && devTimeDd && !devTimeDd.contains(e.target)) {
        closeDevDropdowns();
      }
    });

    document.querySelectorAll('#dev-style-group .opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        dev.style = btn.dataset.devStyle;
        document.querySelectorAll('#dev-style-group .opt-btn').forEach((b) => b.classList.toggle('active', b === btn));
        resetDev();
        focusDev();
      });
    });
    $('dev-stage').addEventListener('click', focusDev);
    $('dev-input').addEventListener('focus', () => $('dev-stage').classList.add('focused'));
    $('dev-input').addEventListener('blur', () => $('dev-stage').classList.remove('focused'));
    $('dev-input').addEventListener('input', handleDevInput);
    $('btn-dev-restart').addEventListener('click', () => {
      resetDev();
      focusDev();
    });
    $('btn-dev-shuffle').addEventListener('click', () => {
      resetDev();
      focusDev();
    });

    // Skill Lab buttons
    $('btn-lab-drill').addEventListener('click', launchWeakKeyDrill);
    let resetArmed = false;
    let resetTimer = null;
    $('btn-reset-data').addEventListener('click', () => {
      const btn = $('btn-reset-data');
      const lbl = $('reset-label');
      if (!resetArmed) {
        resetArmed = true;
        lbl.textContent = 'Confirm reset?';
        btn.classList.add('btn-danger-ghost');
        resetTimer = setTimeout(() => {
          resetArmed = false;
          lbl.textContent = 'Reset stats';
          btn.classList.remove('btn-danger-ghost');
        }, 4000);
        return;
      }
      clearTimeout(resetTimer);
      resetArmed = false;
      lbl.textContent = 'Reset stats';
      btn.classList.remove('btn-danger-ghost');
      Store.resetAll();
      updateHud();
      renderSkillLab();
      showToast('Stats reset', 'Fresh start ready.');
    });

    // Results modal buttons
    $('btn-close-results').addEventListener('click', () => {
      closeResultsModal();
      SFX.stopVoice();
      if (lastRunOrigin === 'dev') {
        resetDev();
        focusDev();
      } else if (lastRunOrigin === 'meteors') {
        meteor.errorCount = 0;
        meteor.items.forEach((m) => m.el.remove());
        meteor.items = [];
        meteor.lockedId = null;
        meteor.score = 0;
        meteor.wave = 1;
        meteor.streak = 0;
        meteor.lives = 5;
        meteor.correctChars = 0;
        meteor.totalChars = 0;
        $('meteor-input').value = '';
        meteor.prevInputLen = 0;
        meteor.prevVal = '';
        updateMeteorHUD();
      } else if (lastRunOrigin === 'boss') {
        boss.errorCount = 0;
        boss.running = false;
        boss.streak = 0;
        boss.correctChars = 0;
        boss.totalChars = 0;
        loadBossPreview();
        $('boss-input').value = '';
        boss.prevInputLen = 0;
        boss.prevVal = '';
        $('boss-input').disabled = true;
        $('boss-start-label').textContent = 'Fight';
        $('boss-word-display').innerHTML = '<span class="prompt-idle">Select a boss and press Fight to begin</span>';
        $('boss-next-preview').textContent = '';
      } else {
        resetSprint();
        focusSprint();
      }
    });
    $('btn-res-practice').addEventListener('click', launchWeakKeyDrill);
    $('btn-res-lab').addEventListener('click', () => {
      closeResultsModal();
      switchMode('lab');
    });
    $('btn-res-retry').addEventListener('click', () => {
      closeResultsModal();
      if (lastRunOrigin === 'meteors') startMeteors();
      else if (lastRunOrigin === 'boss') startBossBattle();
      else if (lastRunOrigin === 'dev') {
        resetDev();
        focusDev();
      } else {
        resetSprint();
        focusSprint();
      }
    });

    // Global keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const drawerOpen = $('settings-drawer').classList.contains('open');
      if (e.key === 'Tab' && (activeMode === 'sprint' || activeMode === 'dev') && !drawerOpen) {
        e.preventDefault();
        closeResultsModal();
        if (activeMode === 'dev') {
          resetDev();
          focusDev();
        } else {
          resetSprint();
          focusSprint();
        }
      } else if (e.key === 'Escape') {
        if (drawerOpen) closeSidebar();
        closeDevDropdowns();
        closeResultsModal();
      } else if (
        (activeMode === 'sprint' || activeMode === 'dev') &&
        !drawerOpen &&
        $('results-modal').classList.contains('hidden') &&
        document.activeElement.tagName !== 'SELECT' &&
        !e.ctrlKey && !e.metaKey && !e.altKey &&
        e.key.length === 1
      ) {
        if (activeMode === 'dev' && document.activeElement !== $('dev-input')) focusDev();
        else if (activeMode === 'sprint' && document.activeElement !== $('sprint-input')) focusSprint();
      }
    });

    window.addEventListener('resize', () => {
      updateNavIndicator();
      updateScrollUI();
      if (activeMode === 'sprint') updateSprintCaret();
      if (activeMode === 'dev') updateDevCaret();
    });
  }

  function syncGuideKeyboard() {
    const show = !!Store.get().showGuideKb;
    $('sprint-kb-wrapper').classList.toggle('hidden', !show);
    $('btn-toggle-kb').classList.toggle('active', show);
    $('btn-toggle-kb').setAttribute('aria-pressed', show ? 'true' : 'false');
    if (show && !sprintKbCtrl) {
      sprintKbCtrl = KB.render($('sprint-keyboard'));
    }
    if (show) updateSprintCaret();
  }

  // ==================== INIT ====================
  function init() {
    const st = Store.get();
    FX.initFX();
    applyTheme(st.theme);
    SFX.setMode(st.sound);
    applySoundIcon(st.sound);
    updateHud();
    bindEvents();
    syncGuideKeyboard();
    resetSprint();
    renderBossSelector();
    requestAnimationFrame(() => {
      syncPillCollapsedWidth();
      updateNavIndicator();
      updateScrollUI();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncPillCollapsedWidth);
    }
    setTimeout(() => {
      updateNavIndicator();
      focusSprint();
    }, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
