import * as Tone from 'tone';

// Cada timbre devolve um PolySynth pronto para conectar
export const PRESETS = {
  pad: {
    name: 'Pad suave',
    create: () => {
      const s = new Tone.PolySynth(Tone.AMSynth, {
        harmonicity: 1.5,
        oscillator: { type: 'fatsine', count: 3, spread: 20 },
        envelope: { attack: 0.6, decay: 0.4, sustain: 0.8, release: 2.5 },
        modulationEnvelope: { attack: 0.8, release: 2 },
      });
      s.volume.value = -12;
      return s;
    },
  },
  synth: {
    name: 'Synth clássico',
    create: () => {
      const s = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'fatsawtooth', count: 3, spread: 25 },
        envelope: { attack: 0.02, decay: 0.3, sustain: 0.6, release: 0.8 },
      });
      s.volume.value = -18;
      return s;
    },
  },
  epiano: {
    name: 'Teclado elétrico',
    create: () => {
      const s = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 3,
        modulationIndex: 8,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.005, decay: 1.2, sustain: 0.25, release: 1.2 },
        modulation: { type: 'sine' },
        modulationEnvelope: { attack: 0.005, decay: 0.5, sustain: 0.1, release: 0.5 },
      });
      s.volume.value = -10;
      return s;
    },
  },
};
