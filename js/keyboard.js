// Interactive on-screen keyboard: guide highlight + Skill Lab heatmap
window.KeyboardUI = (function () {
  function render(container, options = {}) {
    if (!container) return;
    container.innerHTML = '';
    const rows = window.KEYRUSH_DATA.keyboardRows;
    const keyMap = {};

    rows.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';
      row.forEach((k) => {
        const btn = document.createElement('div');
        btn.className = 'kb-key' + (k.cls ? ' ' + k.cls : '');
        btn.dataset.code = k.code;
        btn.textContent = k.label;
        rowEl.appendChild(btn);
        keyMap[k.code] = btn;
      });
      container.appendChild(rowEl);
    });

    if (options.heatmap) {
      applyHeatmap(keyMap, options.keyStats || {});
    }

    return {
      highlightNext(char) {
        Object.values(keyMap).forEach((el) => el.classList.remove('next-hint'));
        if (!char) return;
        const k = char.toLowerCase();
        if (keyMap[k]) keyMap[k].classList.add('next-hint');
      },
      flashKey(char) {
        if (!char) return;
        const k = char.toLowerCase();
        const el = keyMap[k];
        if (!el) return;
        el.classList.add('pressed');
        setTimeout(() => el.classList.remove('pressed'), 100);
      },
      updateHeatmap(keyStats) {
        applyHeatmap(keyMap, keyStats || {});
      }
    };
  }

  function applyHeatmap(keyMap, stats) {
    Object.entries(keyMap).forEach(([code, el]) => {
      el.classList.remove('hm-fast', 'hm-ok', 'hm-slow', 'hm-miss');
      const oldSub = el.querySelector('.kb-sub');
      if (oldSub) oldSub.remove();

      const s = stats[code];
      if (!s || s.hits + s.misses < 2) return;
      const total = s.hits + s.misses;
      const acc = (s.hits / total) * 100;
      const avgMs = s.countMs > 0 ? s.totalMs / s.countMs : 0;

      if (acc < 88) el.classList.add('hm-miss');
      else if (avgMs > 250) el.classList.add('hm-slow');
      else if (avgMs > 0 && avgMs < 155 && acc >= 95) el.classList.add('hm-fast');
      else el.classList.add('hm-ok');

      const sub = document.createElement('span');
      sub.className = 'kb-sub';
      sub.textContent = `${Math.round(acc)}%`;
      el.appendChild(sub);
    });
  }

  return { render };
})();
