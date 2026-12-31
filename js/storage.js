// Persistent player progression, key telemetry, PB ghost, and run history
window.Storage = (function () {
  const KEY = 'keyrush_v1_state';
  const DAILY_GOAL = 250;

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function yesterdayStr() {
    const d = new Date(Date.now() - 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultState() {
    return {
      xp: 0,
      bestWpm: 0,
      totalWords: 0,
      totalRuns: 0,
      sumWpm: 0,
      sumAcc: 0,
      streak: 0,
      lastPlayDate: '',
      dailyDate: todayStr(),
      dailyWords: 0,
      dailyClaimed: false,
      theme: 'cloud',
      sound: 'mech',
      showGuideKb: false,
      pbGhost: null, // array of { t, progress, wpm }
      bossesBeaten: [],
      achievements: [],
      keyStats: {}, // { 'a': { hits, misses, totalMs, countMs } }
      history: [] // latest 30 runs
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = Object.assign(defaultState(), parsed);
      const themeMap = { cyber: 'obsidian', synth: 'obsidian', matrix: 'obsidian', ember: 'obsidian', emerald: 'obsidian', paper: 'cloud' };
      if (themeMap[merged.theme]) merged.theme = themeMap[merged.theme];
      if (!merged.cloudThemeApplied) {
        merged.theme = 'cloud';
        merged.cloudThemeApplied = true;
        try { localStorage.setItem(KEY, JSON.stringify(merged)); } catch {}
      }
      return merged;
    } catch {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function xpForLevel(lvl) {
    return Math.round(140 + (lvl - 1) * 95);
  }

  function getLevelInfo() {
    let level = 1;
    let remaining = state.xp;
    while (remaining >= xpForLevel(level)) {
      remaining -= xpForLevel(level);
      level++;
    }
    const needed = xpForLevel(level);
    const ranks = window.KEYRUSH_DATA.ranks;
    let rank = ranks[0].title;
    for (const r of ranks) {
      if (level >= r.minLevel) rank = r.title;
    }
    return { level, rank, current: remaining, needed, pct: Math.min(100, (remaining / needed) * 100) };
  }

  function ensureDailyReset() {
    const today = todayStr();
    if (state.dailyDate !== today) {
      state.dailyDate = today;
      state.dailyWords = 0;
      state.dailyClaimed = false;
    }
  }

  function recordKey(char, isHit, latencyMs) {
    if (!char || char.length !== 1) return;
    const k = char.toLowerCase();
    if (!state.keyStats[k]) {
      state.keyStats[k] = { hits: 0, misses: 0, totalMs: 0, countMs: 0 };
    }
    const entry = state.keyStats[k];
    if (isHit) entry.hits++;
    else entry.misses++;
    if (typeof latencyMs === 'number' && latencyMs > 25 && latencyMs < 2000) {
      entry.totalMs += latencyMs;
      entry.countMs++;
    }
  }

  function getWeakKeys(limit = 5) {
    const list = [];
    for (const [k, s] of Object.entries(state.keyStats)) {
      if (!/[a-z]/.test(k)) continue;
      const total = s.hits + s.misses;
      if (total < 3) continue;
      const missRate = s.misses / total;
      const avgMs = s.countMs > 0 ? s.totalMs / s.countMs : 180;
      const score = missRate * 100 + Math.max(0, (avgMs - 140) / 8);
      if (missRate > 0.03 || avgMs > 220) {
        list.push({ key: k, missRate, avgMs: Math.round(avgMs), total, score });
      }
    }
    return list.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  function recordRun(run) {
    ensureDailyReset();
    const today = todayStr();
    const prevLevel = getLevelInfo().level;

    // Streak handling
    if (state.lastPlayDate === yesterdayStr()) {
      state.streak++;
    } else if (state.lastPlayDate !== today) {
      state.streak = 1;
    }
    state.lastPlayDate = today;

    let bonusXp = 0;
    state.dailyWords += run.words || 0;
    let dailyCompletedNow = false;
    if (!state.dailyClaimed && state.dailyWords >= DAILY_GOAL) {
      state.dailyClaimed = true;
      bonusXp += 150;
      dailyCompletedNow = true;
    }

    const totalXpEarned = Math.round((run.xp || 0) + bonusXp);
    state.xp += totalXpEarned;
    state.totalWords += run.words || 0;
    state.totalRuns++;
    state.sumWpm += run.wpm || 0;
    state.sumAcc += run.acc || 0;

    let isNewPb = false;
    if ((run.wpm || 0) > state.bestWpm) {
      state.bestWpm = run.wpm;
      isNewPb = true;
      if (run.ghostTrace && run.ghostTrace.length >= 2) {
        state.pbGhost = run.ghostTrace;
      }
    }

    if (run.bossDefeated && !state.bossesBeaten.includes(run.bossDefeated)) {
      state.bossesBeaten.push(run.bossDefeated);
    }

    state.history.unshift({
      mode: run.modeLabel || run.mode,
      wpm: run.wpm || 0,
      acc: run.acc || 0,
      detail: run.detail || '',
      xp: totalXpEarned,
      ts: Date.now()
    });
    if (state.history.length > 30) state.history.length = 30;

    // Achievements
    const unlockedNow = [];
    function unlock(id) {
      if (!state.achievements.includes(id)) {
        state.achievements.push(id);
        unlockedNow.push(id);
      }
    }

    unlock('first_run');
    if ((run.wpm || 0) >= 40) unlock('wpm_40');
    if ((run.wpm || 0) >= 60) unlock('wpm_60');
    if ((run.wpm || 0) >= 85) unlock('wpm_85');
    if ((run.wpm || 0) >= 100) unlock('wpm_100');
    if ((run.acc || 0) >= 98 && (run.words || 0) >= 10) unlock('acc_98');
    if ((run.acc || 0) === 100 && (run.words || 0) >= 10) unlock('acc_100');
    if ((run.maxStreak || 0) >= 40) unlock('streak_40');
    if ((run.wave || 0) >= 5) unlock('meteor_wave5');
    if (run.bossDefeated) unlock('boss_slayer');
    if (run.isCodeRun) unlock('code_ninja');
    if (state.totalRuns >= 10) unlock('runs_10');

    const newLevel = getLevelInfo().level;
    save();

    return {
      isNewPb,
      totalXpEarned,
      dailyCompletedNow,
      leveledUp: newLevel > prevLevel,
      newLevel,
      unlockedNow
    };
  }

  function resetAll() {
    const keepTheme = state.theme;
    const keepSound = state.sound;
    state = defaultState();
    state.theme = keepTheme;
    state.sound = keepSound;
    save();
  }

  return {
    DAILY_GOAL,
    get: () => state,
    save,
    getLevelInfo,
    ensureDailyReset,
    recordKey,
    getWeakKeys,
    recordRun,
    resetAll
  };
})();
