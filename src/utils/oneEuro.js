// Filtro One Euro: suaviza tremores quando a mão está parada
// sem atrasar quando ela se move rápido.
class LowPass {
  constructor() { this.y = null; }
  filter(x, a) { this.y = this.y === null ? x : a * x + (1 - a) * this.y; return this.y; }
}
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

export class OneEuroFilter {
  constructor({ minCutoff = 1.2, beta = 0.02, dCutoff = 1 } = {}) {
    Object.assign(this, { minCutoff, beta, dCutoff });
    this.x = new LowPass(); this.dx = new LowPass(); this.t = null;
  }
  filter(value, tMs) {
    const dt = this.t === null ? 1 / 30 : Math.max((tMs - this.t) / 1000, 1e-3);
    this.t = tMs;
    const prev = this.x.y ?? value;
    const edx = this.dx.filter((value - prev) / dt, alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.x.filter(value, alpha(cutoff, dt));
  }
  reset() { this.x.y = null; this.dx.y = null; this.t = null; }
}
