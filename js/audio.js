// Synthesized Web Audio API sound effects (zero external assets required)
window.SoundEngine = (function () {
  const MODES = ['mech', 'soft', 'off'];
  let mode = 'mech';
  let ctx = null;

  // Custom mistake voice clips copied from D:\voice
  const mistakeVoices = [1, 2, 3, 4, 5].map((n) => {
    const a = new Audio(`assets/voice/voice-${n}.mp3`);
    a.preload = 'auto';
    a.volume = 0.9;
    return a;
  });
  let activeVoice = null;

  function stopVoice() {
    if (activeVoice) {
      activeVoice.pause();
      activeVoice.currentTime = 0;
      activeVoice = null;
    }
  }

  function voiceIndexForErrors(errorCount) {
    if (errorCount <= 0) return -1;
    if (errorCount <= 3) return 0;  // 1 - 3: voice 1
    if (errorCount <= 6) return 1;  // 4 - 6: voice 2
    if (errorCount <= 12) return 2; // 7 - 9 & 10 - 12: voice 3
    if (errorCount <= 15) return 3; // 13 - 15: voice 4
    return 4;                       // > 15: voice 5
  }

  function playMistakeVoice(errorCount) {
    if (mode === 'off') return;
    const idx = voiceIndexForErrors(errorCount);
    if (idx < 0) return;
    const clip = mistakeVoices[idx];
    if (!clip) return;
    stopVoice();
    clip.currentTime = 0;
    activeVoice = clip;
    clip.play().catch(() => {});
  }

  function ensureCtx() {
    if (mode === 'off') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function click(isSpace) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    if (mode === 'mech') {
      // Crisp mechanical thock + subtle click transient
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      const base = isSpace ? 135 : 220 + (Math.random() - 0.5) * 40;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);

      gain.gain.setValueAtTime(isSpace ? 0.14 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (mode === 'soft') {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isSpace ? 320 : 520 + (Math.random() - 0.5) * 60, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.03);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  function error() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function wordPop(combo = 1) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    const pitch = Math.min(880, 440 + combo * 42);
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.28, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function laser() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function crit() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      gain.gain.setValueAtTime(0.09, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.16);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.18);
    });
  }

  function fanfare() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.09, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.34);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.36);
    });
  }

  function setMode(next) {
    if (MODES.includes(next)) {
      mode = next;
      if (mode === 'off') stopVoice();
    }
  }

  function cycleMode() {
    const idx = (MODES.indexOf(mode) + 1) % MODES.length;
    mode = MODES[idx];
    if (mode === 'off') stopVoice();
    return mode;
  }

  function getMode() {
    return mode;
  }

  return { click, error, wordPop, laser, crit, fanfare, playMistakeVoice, stopVoice, setMode, cycleMode, getMode };
})();
