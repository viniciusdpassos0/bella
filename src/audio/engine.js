import * as Tone from 'tone';
import { PRESETS } from './presets.js';

// O engine só recebe comandos; não sabe de onde vem a entrada
let synth, filter, reverb, waveform;

export async function start(preset = 'pad') {
  await Tone.start();
  const limiter = new Tone.Limiter(-1).toDestination();
  waveform = new Tone.Waveform(1024);
  limiter.connect(waveform);
  reverb = new Tone.Reverb({ decay: 4, wet: 0.25 }).connect(limiter);
  filter = new Tone.Filter(1200, 'lowpass').connect(reverb);
  setTimbre(preset);
}

export function setTimbre(name) {
  if (!filter) return;
  const old = synth;
  synth = PRESETS[name].create().connect(filter);
  if (old) {
    old.releaseAll();
    setTimeout(() => old.dispose(), 3000); // deixa o release terminar
  }
}

const toFreq = (midi) => Tone.Frequency(midi, 'midi').toFrequency();

export function noteOn(notes) { synth?.triggerAttack(notes.map(toFreq)); }
export function noteOff(notes) { synth?.triggerRelease(notes.map(toFreq)); }
export function allOff() { synth?.releaseAll(); }

// y de 0 a 1 -> 200 Hz a 8000 Hz em escala exponencial
export function setFilter(value) {
  filter?.frequency.rampTo(200 * Math.pow(40, value), 0.05);
}

// x de 0 a 1 -> reverb de 5% a 70%
export function setReverb(value) {
  reverb?.wet.rampTo(0.05 + value * 0.65, 0.1);
}

// Amostras da onda que está saindo (valores de -1 a 1)
export function getWaveform() {
  return waveform ? waveform.getValue() : null;
}
