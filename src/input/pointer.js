// Mouse e toque via Pointer Events
export function initPointer(padsEl, emit) {
  padsEl.addEventListener('pointerdown', (e) => {
    const pad = e.target.closest('.pad');
    if (!pad) return;
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('active');
    emit({ type: 'chordOn', degree: Number(pad.dataset.degree) });
  });
  const release = (e) => {
    const pad = e.target.closest('.pad');
    if (!pad) return;
    pad.classList.remove('active');
    emit({ type: 'chordOff', degree: Number(pad.dataset.degree) });
  };
  padsEl.addEventListener('pointerup', release);
  padsEl.addEventListener('pointercancel', release);

  // Y: em cima brilhante, embaixo abafado. X: mais à direita, mais reverb
  window.addEventListener('pointermove', (e) => {
    emit({
      type: 'expression',
      x: e.clientX / window.innerWidth,
      y: 1 - e.clientY / window.innerHeight,
    });
  });
}
