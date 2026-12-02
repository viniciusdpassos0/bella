// Escalas e acordes em números MIDI (60 = Dó central)
export const NOTE_NAMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export const SCALE_NAMES = { major: 'Maior', minor: 'Menor' };

export const DEGREE_LABELS = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'],
};

const QUALITY = { '': '', m: 'm', '°': '°' };

// Monta a tríade de um grau (0 a 6) empilhando terças da escala
export function chordFromDegree(degree, { key = 0, octave = 4, scale = 'major' } = {}) {
  const root = 12 * (octave + 1) + key;
  const steps = SCALES[scale];
  return [0, 2, 4].map((offset) => {
    const i = degree + offset;
    return root + steps[i % 7] + 12 * Math.floor(i / 7);
  });
}

// Nome do acorde (ex.: "Lám") a partir das notas
export function chordName(notes) {
  const [r, t, f] = notes;
  const third = t - r, fifth = f - r;
  const q = third === 4 ? '' : fifth === 6 ? '°' : 'm';
  return NOTE_NAMES[r % 12] + QUALITY[q];
}

// Nota da melodia (passo 0 a 7 = uma oitava da escala), uma oitava acima dos acordes
export function melodyNote(step, { key = 0, octave = 4, scale = 'major' } = {}) {
  const root = 12 * (octave + 2) + key;
  return root + SCALES[scale][step % 7] + 12 * Math.floor(step / 7);
}

export function noteName(midi) {
  return NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
}
