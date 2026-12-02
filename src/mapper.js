import * as engine from './audio/engine.js';
import { chordFromDegree } from './audio/theory.js';

// Traduz intenções neutras da entrada em comandos de áudio
const state = { root: 60, scale: 'major', held: new Map() };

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
    case 'expression':
      if (intent.y !== undefined) engine.setFilter(intent.y);
      break;
  }
}
