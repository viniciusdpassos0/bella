import { start } from './audio/engine.js';
import { DEGREE_LABELS } from './audio/theory.js';
import { handle } from './mapper.js';
import { initPointer } from './input/pointer.js';
import { initKeyboard } from './input/keyboard.js';

const padsEl = document.getElementById('pads');
const startBtn = document.getElementById('start');

DEGREE_LABELS.major.forEach((label, degree) => {
  const pad = document.createElement('button');
  pad.className = 'pad';
  pad.dataset.degree = degree;
  pad.textContent = label;
  pad.setAttribute('aria-label', `Acorde grau ${label}, tecla ${degree + 1}`);
  padsEl.appendChild(pad);
});

// O navegador só libera o áudio depois de uma ação do usuário
startBtn.addEventListener('click', async () => {
  await start();
  startBtn.hidden = true;
  initPointer(padsEl, handle);
  initKeyboard(handle);
});
