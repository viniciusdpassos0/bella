// Escalas e acordes em números MIDI (60 = Dó central)
export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export const DEGREE_LABELS = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'],
};

// Monta a tríade de um grau (0 a 6) empilhando terças da escala
export function chordFromDegree(degree, { root = 60, scale = 'major' } = {}) {
  const steps = SCALES[scale];
  return [0, 2, 4].map((offset) => {
    const i = degree + offset;
    return root + steps[i % 7] + 12 * Math.floor(i / 7);
  });
}
