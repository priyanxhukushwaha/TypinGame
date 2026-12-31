// Particle FX Canvas & HiDPI Post-Run WPM Chart
window.ChartsFX = (function () {
  // === PARTICLE ENGINE ===
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  function initFX() {
    canvas = document.getElementById('fx-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeFX();
    window.addEventListener('resize', resizeFX);
  }

  function resizeFX() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y, color = '#38bdf8', count = 18, speed = 5.5) {
    if (!canvas) initFX();
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (0.4 + Math.random() * 0.9) * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.2,
        size: 3 + Math.random() * 4,
        color,
        life: 1,
        decay: 0.018 + Math.random() * 0.02,
        gravity: 0.14
      });
    }
    startLoop();
  }

  function confetti(count = 56) {
    if (!canvas) initFX();
    const colors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f472b6'];
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: w * (0.2 + Math.random() * 0.6),
        y: -10 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 2 + Math.random() * 4.5,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.007 + Math.random() * 0.006,
        gravity: 0.08
      });
    }
    startLoop();
  }

  function startLoop() {
    if (rafId) return;
    function tick() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  // === WPM & ERROR TIMELINE CHART ===
  function drawWpmChart(canvasEl, samples) {
    if (!canvasEl) return;
    const rect = canvasEl.parentElement.getBoundingClientRect();
    const width = Math.max(260, rect.width - 20);
    const height = Math.max(130, rect.height - 20);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvasEl.width = width * dpr;
    canvasEl.height = height * dpr;
    const c = canvasEl.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);

    const cs = getComputedStyle(document.documentElement);
    const accent = cs.getPropertyValue('--accent').trim() || '#38bdf8';
    const bad = cs.getPropertyValue('--bad').trim() || '#fb7185';
    const muted = cs.getPropertyValue('--text-muted').trim() || '#8b9bb8';
    const border = cs.getPropertyValue('--border').trim() || 'rgba(148,163,184,0.2)';

    const data = samples && samples.length > 1 ? samples : [{ t: 0, wpm: 0, errors: 0 }, { t: 1, wpm: 0, errors: 0 }];
    const padL = 36, padR = 14, padT = 14, padB = 24;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxWpm = Math.max(40, Math.ceil((Math.max(...data.map((d) => d.wpm)) * 1.15) / 10) * 10);
    const maxT = Math.max(1, data[data.length - 1].t);

    // Horizontal grid lines
    c.strokeStyle = border;
    c.lineWidth = 1;
    c.fillStyle = muted;
    c.font = '11px "Ubuntu", system-ui, sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'middle';

    for (let i = 0; i <= 3; i++) {
      const val = Math.round((maxWpm / 3) * i);
      const y = padT + plotH - (val / maxWpm) * plotH;
      c.beginPath();
      c.moveTo(padL, y);
      c.lineTo(width - padR, y);
      c.stroke();
      c.fillText(String(val), padL - 6, y);
    }

    // X-axis labels
    c.textAlign = 'center';
    c.textBaseline = 'top';
    const step = Math.max(1, Math.ceil(maxT / 6));
    for (let t = 0; t <= maxT; t += step) {
      const x = padL + (t / maxT) * plotW;
      c.fillText(`${Math.round(t)}s`, x, height - padB + 6);
    }

    // Points
    const pts = data.map((d) => ({
      x: padL + (d.t / maxT) * plotW,
      y: padT + plotH - (d.wpm / maxWpm) * plotH,
      errors: d.errors || 0
    }));

    // Gradient fill under line
    const grad = c.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, accent + '48');
    grad.addColorStop(1, accent + '04');
    c.beginPath();
    c.moveTo(pts[0].x, padT + plotH);
    pts.forEach((p) => c.lineTo(p.x, p.y));
    c.lineTo(pts[pts.length - 1].x, padT + plotH);
    c.closePath();
    c.fillStyle = grad;
    c.fill();

    // Line stroke
    c.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
    c.strokeStyle = accent;
    c.lineWidth = 2.5;
    c.lineJoin = 'round';
    c.stroke();

    // Error markers
    pts.forEach((p) => {
      if (p.errors > 0) {
        c.fillStyle = bad;
        c.beginPath();
        c.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = cs.getPropertyValue('--bg').trim() || '#0c0f14';
        c.lineWidth = 1.5;
        c.stroke();
      }
    });
  }

  return { initFX, burst, confetti, drawWpmChart };
})();
