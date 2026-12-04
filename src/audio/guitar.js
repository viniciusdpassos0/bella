import * as Tone from 'tone';

// Violão: 6 cordas, cada uma com sua própria voz de corda dedilhada (Karplus-Strong).
// Uma corda só soa uma nota por vez, como no instrumento real.
export const OPEN_STRINGS = [40, 45, 50, 55, 59, 64]; // Mi2 Lá2 Ré3 Sol3 Si3 Mi4

function makeGuitar(destination) {
  const body = new Tone.Filter(3200, 'lowpass').connect(destination);
  const strings = OPEN_STRINGS.map(() => {
    const s = new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.96, release: 1.4 }).connect(body);
    s.volume.value = -6;
    return s;
  });
  return { strings, body };
}

let live, loop;

export function init(destination) {
  live = makeGuitar(destination);
  loop = makeGuitar(destination);
}

const toFreq = (m) => Tone.Frequency(m, 'midi').toFrequency();

// voicing: 6 notas MIDI (null = corda abafada). dir: 'down' (grave→agudo) ou 'up'.
// vel: 0 a 1 (força da batida). A velocidade também deixa o rasgado mais rápido.
export function strum(voicing, dir = 'down', vel = 0.7, time, isLoop = false) {
  const g = isLoop ? loop : live;
  if (!g) return;
  const t0 = time ?? Tone.now();
  const order = dir === 'down' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
  const gap = 0.028 - 0.02 * vel; // 28 ms (lento) a 8 ms (rápido) entre cordas
  const db = -18 + 16 * Math.min(1, Math.max(0, vel));
  let k = 0;
  for (const i of order) {
    const note = voicing[i];
    if (note == null) continue;
    // Batida para cima costuma pegar menos os graves
    if (dir === 'up' && i < 2 && vel < 0.6) continue;
    const t = t0 + k * gap;
    g.strings[i].volume.setValueAtTime(db + (dir === 'up' ? -3 : 0), t);
    g.strings[i].triggerAttack(toFreq(note), t);
    k++;
  }
}

// Abafa as cordas (mão espalmada sobre as cordas)
export function mute(isLoop = false) {
  const g = isLoop ? loop : live;
  g?.strings.forEach((s) => s.triggerRelease());
}
