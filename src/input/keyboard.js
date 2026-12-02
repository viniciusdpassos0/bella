// Teclas 1 a 7 disparam os graus da escala
export function initKeyboard(emit) {
  const degreeOf = (key) => (/^[1-7]$/.test(key) ? Number(key) - 1 : null);
  const padEl = (d) => document.querySelector(`.pad[data-degree="${d}"]`);

  window.addEventListener('keydown', (e) => {
    const d = degreeOf(e.key);
    if (d === null || e.repeat) return;
    padEl(d)?.classList.add('active');
    emit({ type: 'chordOn', degree: d });
  });
  window.addEventListener('keyup', (e) => {
    const d = degreeOf(e.key);
    if (d === null) return;
    padEl(d)?.classList.remove('active');
    emit({ type: 'chordOff', degree: d });
  });
}
