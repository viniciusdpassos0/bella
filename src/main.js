import './style.css';
import { start } from './audio/engine.js';
import { DEGREE_LABELS, NOTE_NAMES, SCALE_NAMES, chordFromDegree, chordName } from './audio/theory.js';
import { PRESETS } from './audio/presets.js';
import { handle, state, onChange } from './mapper.js';
import { initPointer } from './input/pointer.js';
import { initKeyboard } from './input/keyboard.js';
import { initScope } from './visual/scope.js';

const $ = (id) => document.getElementById(id);
const padsEl = $('pads');

// Controles
NOTE_NAMES.forEach((n, i) => $('key').add(new Option(n, i)));
Object.entries(SCALE_NAMES).forEach(([v, n]) => $('scale').add(new Option(n, v)));
Object.entries(PRESETS).forEach(([id, p]) => {
  const b = document.createElement('button');
  b.dataset.timbre = id;
  b.setAttribute('role', 'radio');
  b.textContent = p.name;
  b.onclick = () => handle({ type: 'setTimbre', value: id });
  $('timbres').appendChild(b);
});
$('key').onchange = (e) => handle({ type: 'setKey', value: Number(e.target.value) });
$('scale').onchange = (e) => handle({ type: 'setScale', value: e.target.value });
$('octDown').onclick = () => handle({ type: 'octave', delta: -1 });
$('octUp').onclick = () => handle({ type: 'octave', delta: 1 });

// Pads
for (let degree = 0; degree < 7; degree++) {
  const pad = document.createElement('button');
  pad.className = 'pad';
  pad.dataset.degree = degree;
  pad.innerHTML = '<span class="deg"></span><span class="name"></span>';
  padsEl.appendChild(pad);
}

function render(s) {
  $('key').value = s.key;
  $('scale').value = s.scale;
  $('octLabel').textContent = `Oitava ${s.octave}`;
  document.querySelectorAll('[data-timbre]').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.timbre === s.timbre)));
  padsEl.querySelectorAll('.pad').forEach((pad) => {
    const d = Number(pad.dataset.degree);
    const deg = DEGREE_LABELS[s.scale][d];
    const name = chordName(chordFromDegree(d, s));
    pad.querySelector('.deg').textContent = deg;
    pad.querySelector('.name').textContent = name;
    pad.setAttribute('aria-label', `Acorde ${name}, grau ${deg}, tecla ${d + 1}`);
    pad.classList.remove('active');
  });
}
onChange(render);
render(state);

// O navegador só libera o áudio depois de uma ação do usuário
$('start').addEventListener('click', async () => {
  await start(state.timbre);
  $('start').hidden = true;
  $('controls').hidden = false;
  initPointer(padsEl, handle);
  initKeyboard(handle);
  initScope($('scope'));
});
