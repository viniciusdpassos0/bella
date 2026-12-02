import * as engine from './audio/engine.js';
import { chordFromDegree, melodyNote } from './audio/theory.js';

// Traduz intenções neutras da entrada em comandos de áudio
const SAVE_KEY = 'bella:prefs';
function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; }
}
function savePrefs() {
  const { key, scale, octave, timbre } = state;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ key, scale, octave, timbre })); } catch {}
}

export const state = { key: 0, scale: 'major', octave: 4, timbre: 'pad', ...loadPrefs(), held: new Map() };
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const notify = () => { savePrefs(); listeners.forEach((fn) => fn(state)); };

function releaseAll() {
  state.held.forEach((notes) => engine.noteOff(notes));
  state.held.clear();
  engine.allOff();
}

export function handle(intent) {
  switch (intent.type) {
    case 'chordOn': {
      if (state.held.has(intent.degree)) return;
      const notes = chordFromDegree(intent.degree, state);
      state.held.set(intent.degree, notes);
      engine.noteOn(notes);
      break;
    }
    case 'chordOff': {
      const notes = state.held.get(intent.degree);
      if (!notes) return;
      engine.noteOff(notes);
      state.held.delete(intent.degree);
      break;
    }
    case 'noteOn':
      engine.leadOn(melodyNote(intent.step, state)); break;
    case 'noteGlide':
      engine.leadGlide(melodyNote(intent.step, state)); break;
    case 'noteOff':
      engine.leadOff(); break;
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
