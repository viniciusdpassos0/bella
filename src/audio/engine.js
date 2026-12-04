import * as Tone from 'tone';
import { PRESETS } from './presets.js';
import * as guitar from './guitar.js';

// O engine só recebe comandos; não sabe de onde vem a entrada
let synth, filter, reverb, waveform, lead, loopSynth, loopLead, currentPreset = 'pad';

export async function start(preset = 'pad') {
  await Tone.start();
  const limiter = new Tone.Limiter(-1).toDestination();
  waveform = new Tone.Waveform(1024);
  limiter.connect(waveform);
  reverb = new Tone.Reverb({ decay: 4, wet: 0.25 }).connect(limiter);
  guitar.init(reverb);
  filter = new Tone.Filter(1200, 'lowpass').connect(reverb);
  setTimbre(preset);

  // Voz solista (melodia da mão direita), com glide entre notas
  lead = new Tone.MonoSynth({
    oscillator: { type: 'fattriangle', count: 2, spread: 12 },
    envelope: { attack: 0.03, decay: 0.2, sustain: 0.8, release: 0.6 },
    filterEnvelope: { attack: 0.02, decay: 0.3, sustain: 0.6, baseFrequency: 600, octaves: 3 },
    portamento: 0.06,
  }).connect(reverb);
  lead.volume.value = -14;

  // Vozes separadas para o loop, para não cortar o que se toca ao vivo
  loopSynth = PRESETS[currentPreset].create().connect(filter);
  loopLead = new Tone.MonoSynth(lead.get()).connect(reverb);
  loopLead.volume.value = -14;
}

export function setTimbre(name) {
  if (!filter) return;
  currentPreset = name;
  const old = synth;
  synth = PRESETS[name].create().connect(filter);
  if (old) {
    old.releaseAll();
    setTimeout(() => old.dispose(), 3000); // deixa o release terminar
  }
}

const toFreq = (midi) => Tone.Frequency(midi, 'midi').toFrequency();

const pad = (loop) => (loop ? loopSynth : synth);
const mono = (loop) => (loop ? loopLead : lead);

export function noteOn(notes, time, loop) { pad(loop)?.triggerAttack(notes.map(toFreq), time); }
export function noteOff(notes, time, loop) { pad(loop)?.triggerRelease(notes.map(toFreq), time); }
export function allOff() { synth?.releaseAll(); lead?.triggerRelease(); }
export function loopOff() { loopSynth?.releaseAll(); loopLead?.triggerRelease(); }

export function leadOn(midi, time, loop) { mono(loop)?.triggerAttack(toFreq(midi), time); }
export function leadGlide(midi, time, loop) { mono(loop)?.setNote(toFreq(midi), time); }
export function leadOff(time, loop) { mono(loop)?.triggerRelease(time); }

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
