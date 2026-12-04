import './style.css';
import { start } from './audio/engine.js';
import { DEGREE_LABELS, NOTE_NAMES, SCALE_NAMES, chordFromDegree, chordName, melodyNote, noteName } from './audio/theory.js';
import { PRESETS } from './audio/presets.js';
import { handle, state, onChange, onGuitarChord } from './mapper.js';
import { initPointer } from './input/pointer.js';
import { initKeyboard } from './input/keyboard.js';
import { initScope } from './visual/scope.js';
import * as looper from './audio/looper.js';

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
  document.body.classList.toggle('guitar', s.instrument === 'guitar');
  document.querySelectorAll('[data-inst]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.inst === s.instrument)));
  $('guitarHint').hidden = s.instrument !== 'guitar';
  queueMicrotask(() => showGuitarChord(s.instrument === 'guitar' ? s.guitarDegree : null));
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
document.querySelectorAll('[data-inst]').forEach((b) => (b.onclick = () => handle({ type: 'setInstrument', value: b.dataset.inst })));
function showGuitarChord(d) {
  padsEl.querySelectorAll('.pad').forEach((p) => p.classList.toggle('selected', Number(p.dataset.degree) === d));
}
onGuitarChord(showGuitarChord);
render(state);

// O navegador só libera o áudio depois de uma ação do usuário
$('start').addEventListener('click', async () => {
  await start(state.timbre);
  $('start').hidden = true;
  $('controls').hidden = false;
  initPointer(padsEl, handle);
  initKeyboard(handle);
  initScope($('scope'));
  $('looper').hidden = false;
  window.addEventListener('keydown', (e) => {
    if (e.repeat || ['INPUT', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'c') toggleCamera();
    else if (k === 'r') looper.record();
    else if (e.key === 'Backspace') { e.preventDefault(); looper.undo(); }
    else if (state.instrument === 'guitar' && (e.key === ' ' || k === 'b')) {
      e.preventDefault();
      document.activeElement?.blur?.();
      handle({ type: 'strum', dir: e.key === ' ' ? 'down' : 'up', vel: e.shiftKey ? 1 : 0.7 });
    }
  });
});

// v2: câmera e gestos (o módulo só é baixado quando a câmera é ativada)
let camOn = false, camModule = null;
const zoneEls = [...document.querySelectorAll('.zones span')];
function showZone(z) {
  zoneEls.forEach((el, i) => el.classList.toggle('on', i === z));
  padsEl.querySelectorAll('.pad').forEach((p) => p.classList.toggle('zone', Number(p.dataset.degree) === z));
}
const camStatus = (msg) => { $('camStatus').textContent = msg; };

async function toggleCamera() {
  const btn = $('camBtn');
  if (camOn) {
    camModule?.stopCamera($('camVideo'));
    showZone(null);
    camOn = false;
    btn.textContent = 'Ativar câmera';
    btn.setAttribute('aria-pressed', 'false');
    $('camWrap').hidden = true;
    return;
  }
  camOn = true;
  btn.textContent = 'Desativar câmera';
  btn.setAttribute('aria-pressed', 'true');
  $('camWrap').hidden = false;
  try {
    camModule ??= await import('./input/camera.js');
    await camModule.startCamera({
      video: $('camVideo'), overlay: $('camOverlay'),
      emit: handle, onZone: showZone, onStatus: camStatus,
      getInstrument: () => state.instrument,
      onStrum: (dir) => { const f = $('strumFlash'); f.className = 'strum-flash'; void f.offsetWidth; f.className = 'strum-flash ' + dir; },
      onMode: (dual) => {
        $('camView').classList.toggle('dual', dual);
        camStatus(dual
          ? 'Duas mãos: esquerda escolhe e toca o acorde, direita toca a melodia (altura = nota, lados = reverb).'
          : 'Uma mão: lados escolhem o acorde, pinça toca, altura controla o filtro.');
      },
      onNote: (step) => {
        $('melodyNote').textContent = step === null ? '' : noteName(melodyNote(step, state));
        $('melodyNote').hidden = step === null;
      },
    });
  } catch (err) {
    console.error(err);
    camStatus(err.name === 'NotAllowedError'
      ? 'Acesso à câmera negado. Libere nas permissões do navegador.'
      : 'Não foi possível iniciar a câmera neste navegador.');
    camOn = false;
    btn.textContent = 'Ativar câmera';
    btn.setAttribute('aria-pressed', 'false');
  }
}
$('camBtn').addEventListener('click', toggleCamera);

// v3: loop station
const LOOP_TEXT = {
  idle: () => 'Loop vazio. Aperte Gravar (R): 1 compasso de contagem e 4 de gravação.',
  countin: () => 'Contagem…',
  recording: (s) => `Gravando · compasso ${s.bar} de 4`,
  playing: (s) => `Tocando ${s.layers} camada${s.layers > 1 ? 's' : ''} · compasso ${s.bar}. Grave de novo para somar.`,
};
looper.init((s) => {
  $('loopStatus').textContent = LOOP_TEXT[s.state](s);
  $('recBtn').classList.toggle('on', s.state === 'recording' || s.state === 'countin');
  $('recBtn').textContent = s.state === 'idle' ? 'Gravar loop' : s.state === 'playing' ? 'Gravar camada' : 'Gravando…';
  $('undoBtn').disabled = $('clearBtn').disabled = s.layers === 0;
  $('metroBtn').setAttribute('aria-pressed', String(s.metronome));
  $('beats').classList.toggle('rec', s.state === 'recording' || s.state === 'countin');
  [...$('beats').children].forEach((el, i) => el.classList.toggle('on', s.state !== 'idle' && i === s.beat - 1));
});
$('recBtn').onclick = () => looper.record();
$('undoBtn').onclick = () => looper.undo();
$('clearBtn').onclick = () => looper.clear();
$('metroBtn').onclick = () => looper.setMetronome($('metroBtn').getAttribute('aria-pressed') !== 'true');
$('bpm').onchange = (e) => looper.setBpm(Number(e.target.value));
$('loopStatus').textContent = LOOP_TEXT.idle();
