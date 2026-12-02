// 1 a 7: graus da escala | Z / X: oitava | Q W E: timbres
const TIMBRE_KEYS = { q: 'pad', w: 'synth', e: 'epiano' };

export function initKeyboard(emit) {
  const degreeOf = (key) => (/^[1-7]$/.test(key) ? Number(key) - 1 : null);
  const padEl = (d) => document.querySelector(`.pad[data-degree="${d}"]`);
  const typing = (e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName);

  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.repeat) return;
    const k = e.key.toLowerCase();
    const d = degreeOf(k);
    if (d !== null) {
      padEl(d)?.classList.add('active');
      emit({ type: 'chordOn', degree: d });
    } else if (k === 'z') emit({ type: 'octave', delta: -1 });
    else if (k === 'x') emit({ type: 'octave', delta: 1 });
    else if (TIMBRE_KEYS[k]) emit({ type: 'setTimbre', value: TIMBRE_KEYS[k] });
  });
  window.addEventListener('keyup', (e) => {
    const d = degreeOf(e.key);
    if (d === null) return;
    padEl(d)?.classList.remove('active');
    emit({ type: 'chordOff', degree: d });
  });
}
