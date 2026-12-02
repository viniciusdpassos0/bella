import { getWaveform } from '../audio/engine.js';

// Desenha a onda sonora em tempo real num canvas
export function initScope(canvas) {
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7c5cff';

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
  }
  window.addEventListener('resize', resize);
  resize();

  let last = 0, gain = 1;
  function draw(t) {
    requestAnimationFrame(draw);
    if (reduce.matches && t - last < 100) return; // ~10 fps com movimento reduzido
    last = t;
    const data = getWaveform();
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    if (!data) return;
    // Ganho automático: amplia sinais baixos para a onda ficar visível
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    gain += ((peak > 0.002 ? Math.min(12, 0.85 / peak) : gain) - gain) * 0.1;
    ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
    ctx.strokeStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = (i / (data.length - 1)) * w;
      const y = h / 2 - Math.max(-1, Math.min(1, data[i] * gain)) * (h / 2) * 0.95;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  requestAnimationFrame(draw);
}
