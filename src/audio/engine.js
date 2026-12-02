import * as Tone from 'tone';

// O engine só recebe comandos; não sabe de onde vem a entrada
let synth, filter;

export async function start() {
  await Tone.start();
  const limiter = new Tone.Limiter(-1).toDestination();
  const reverb = new Tone.Reverb({ decay: 3, wet: 0.25 }).connect(limiter);
  filter = new Tone.Filter(1200, 'lowpass').connect(reverb);
  synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.05, decay: 0.2, sustain: 0.7, release: 1.2 },
  }).connect(filter);
  synth.volume.value = -10;
}

const toFreq = (midi) => Tone.Frequency(midi, 'midi').toFrequency();

export function noteOn(notes) { synth?.triggerAttack(notes.map(toFreq)); }
export function noteOff(notes) { synth?.triggerRelease(notes.map(toFreq)); }

// value de 0 a 1 -> 200 Hz a 8000 Hz em escala exponencial
export function setFilter(value) {
  if (!filter) return;
  filter.frequency.rampTo(200 * Math.pow(40, value), 0.05);
}
