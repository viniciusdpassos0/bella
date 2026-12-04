import * as engine from './audio/engine.js';
import { chordFromDegree, melodyNote, guitarVoicing } from './audio/theory.js';
import * as guitar from './audio/guitar.js';
import { capture } from './audio/looper.js';

// Traduz intenções neutras da entrada em comandos de áudio
const SAVE_KEY = 'bella:prefs';
function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; }
}
function savePrefs() {
  const { key, scale, octave, timbre, instrument } = state;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ key, scale, octave, timbre, instrument })); } catch {}
}

export const state = { key: 0, scale: 'major', octave: 4, timbre: 'pad', instrument: 'pads', ...loadPrefs(), held: new Map(), guitarDegree: 0 };
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const chordListeners = new Set();
export const onGuitarChord = (fn) => chordListeners.add(fn);
const notify = () => { savePrefs(); listeners.forEach((fn) => fn(state)); };

function releaseAll() {
  state.held.forEach((notes) => engine.noteOff(notes));
  state.held.clear();
  engine.allOff();
}

export function handle(intent) {
  // No modo violão, os pads e teclas 1-7 só escolhem o acorde; quem toca é a batida
  if (state.instrument === 'guitar' && intent.type === 'chordOn') {
    state.guitarDegree = intent.degree; chordListeners.forEach((fn) => fn(intent.degree)); return;
  }
  if (state.instrument === 'guitar' && intent.type === 'chordOff') return;
  switch (intent.type) {
    case 'strum': {
      const voicing = guitarVoicing(chordFromDegree(state.guitarDegree, { ...state, octave: 3 }));
      guitar.strum(voicing, intent.dir, intent.vel);
      capture({ voice: 'guitar', kind: 'strum', notes: voicing, dir: intent.dir, vel: intent.vel });
      break;
    }
    case 'mute':
      guitar.mute(); break;
    case 'setInstrument':
      releaseAll(); state.instrument = intent.value; notify(); break;
    case 'chordOn': {
      if (state.held.has(intent.degree)) return;
      const notes = chordFromDegree(intent.degree, state);
      state.held.set(intent.degree, notes);
      engine.noteOn(notes);
      capture({ voice: 'pad', kind: 'on', notes });
      break;
    }
    case 'chordOff': {
      const notes = state.held.get(intent.degree);
      if (!notes) return;
      engine.noteOff(notes);
      capture({ voice: 'pad', kind: 'off', notes });
      state.held.delete(intent.degree);
      break;
    }
    case 'noteOn': {
      const m = melodyNote(intent.step, state);
      engine.leadOn(m); capture({ voice: 'lead', kind: 'on', notes: [m] }); break;
    }
    case 'noteGlide': {
      const m = melodyNote(intent.step, state);
      engine.leadGlide(m); capture({ voice: 'lead', kind: 'glide', notes: [m] }); break;
    }
    case 'noteOff':
      engine.leadOff(); capture({ voice: 'lead', kind: 'off', notes: [0] }); break;
    case 'expression':
      if (intent.y !== undefined) engine.setFilter(intent.y);
      if (intent.x !== undefined) engine.setReverb(intent.x);
      break;
    case 'setKey':
      releaseAll(); state.key = intent.value; notify(); break;
    case 'setScale':
      releaseAll(); state.scale = intent.value; notify(); break;
    case 'octave':
      releaseAll();
      state.octave = Math.min(6, Math.max(2, state.octave + intent.delta));
      notify(); break;
    case 'setTimbre':
      state.held.clear();
      state.timbre = intent.value;
      engine.setTimbre(intent.value);
      notify(); break;
  }
}
