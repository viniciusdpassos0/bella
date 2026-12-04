import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { OneEuroFilter } from '../utils/oneEuro.js';

// Emite as mesmas intenções que o mouse e o teclado.
// Uma mão: lados escolhem o acorde, pinça toca, altura controla o filtro.
// Duas mãos (v3):
//  - esquerda: acorde (zonas na metade esquerda), pinça toca, altura = filtro
//  - direita: altura escolhe a nota da melodia, pinça toca, lados = reverb
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const PINCH_ON = 0.35;    // fecha a pinça abaixo disso
const PINCH_OFF = 0.5;    // abre só acima disso (histerese)
const HOLD_MS = 150;      // zona/nota precisa ficar estável antes de trocar
const LOST_MS = 250;      // tolerância quando a mão some por um instante
const ZONES = 7;
const STEPS = 8;          // notas da melodia (uma oitava da escala)

const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];

let landmarker, stream, raf, running = false;

// Valor discreto que só muda depois de ficar estável por HOLD_MS
function stable() {
  let value = null, candidate = null, since = 0;
  return {
    update(v, now) {
      if (v !== candidate) { candidate = v; since = now; }
      if (value === null || (v !== value && now - since >= HOLD_MS)) value = v;
      return value;
    },
    reset() { value = null; candidate = null; },
  };
}

function makeHand() {
  return { fx: new OneEuroFilter(), fy: new OneEuroFilter(), pinched: false, sel: stable(), playing: null, lastSeen: 0 };
}

export async function startCamera({ video, overlay, emit, onZone, onNote, onMode, onStatus, getInstrument = () => 'pads', onStrum }) {
  onStatus?.('Carregando modelo da mão…');
  if (!landmarker) {
    const files = await FilesetResolver.forVisionTasks(WASM);
    landmarker = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 2,
    });
  }
  onStatus?.('Pedindo acesso à câmera…');
  stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
  video.srcObject = stream;
  await video.play();
  onStatus?.('Câmera ativa. Pinça com polegar e indicador toca. Use as duas mãos para acorde + melodia.');

  const ctx = overlay.getContext('2d');
  const left = makeHand(), right = makeHand();
  let dual = false, lastVideoTime = -1;
  const strummer = { prevY: null, prevT: 0, side: null, lastStrum: 0 };
  const neck = stable();

  const releaseChord = () => { if (left.playing !== null) emit({ type: 'chordOff', degree: left.playing }); left.playing = null; };
  const releaseNote = () => { if (right.playing !== null) emit({ type: 'noteOff' }); right.playing = null; onNote?.(null); };

  // Modo violão:
  // - mão esquerda (lado esquerdo da tela) = braço do violão: posição escolhe o acorde
  //   (faixas da esquerda para a direita = I a VII, como os pads)
  // - mão direita = batida: o dedo indicador cruzando a linha da "boca" toca as cordas
  const STRUM_Y = 0.55, BAND = 0.025, MIN_SPEED = 0.6, COOLDOWN = 70;
  function guitarFrame(hands, now) {
    const W = overlay.width, H = overlay.height;
    const strumHand = hands.length === 2 ? hands[1] : hands[0];
    const neckHand = hands.length === 2 ? hands[0] : null;

    // Linha da batida (metade direita da tela espelhada = lado esquerdo do vídeo cru)
    ctx.strokeStyle = 'rgba(255,200,87,.7)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(0, STRUM_Y * H); ctx.lineTo(W * 0.5, STRUM_Y * H); ctx.stroke(); ctx.setLineDash([]);

    if (neckHand) {
      const x = left.fx.filter(neckHand.x, now);
      const deg = Math.min(6, Math.max(0, Math.floor((x / 0.5) * 7))); // mesma ordem das faixas: esquerda = I
      const d = neck.update(deg, now);
      if (d !== left.playing) { left.playing = d; emit({ type: 'chordOn', degree: d }); onZone?.(d); }
      drawHand(ctx, neckHand.lm, W, H, false);
    }

    if (!strumHand) { strummer.prevY = null; return; }
    const tip = strumHand.lm[8];
    const y = tip.y;
    if (strummer.prevY !== null) {
      const dt = Math.max((now - strummer.prevT) / 1000, 1e-3);
      const speed = Math.abs(y - strummer.prevY) / dt; // alturas de tela por segundo
      const was = strummer.prevY < STRUM_Y - BAND ? 'above' : strummer.prevY > STRUM_Y + BAND ? 'below' : strummer.side;
      const is = y < STRUM_Y - BAND ? 'above' : y > STRUM_Y + BAND ? 'below' : was;
      // Cruzou a linha entre dois quadros (mesmo que nenhum quadro caia exatamente nela)
      if (was && is && was !== is && speed > MIN_SPEED && now - strummer.lastStrum > COOLDOWN) {
        const dir = is === 'below' ? 'down' : 'up';
        const vel = Math.min(1, (speed - MIN_SPEED) / 4 + 0.35);
        emit({ type: 'strum', dir, vel });
        onStrum?.(dir, vel);
        strummer.lastStrum = now;
      }
      strummer.side = is;
    }
    strummer.prevY = y; strummer.prevT = now;
    drawHand(ctx, strumHand.lm, W, H, false, true);
  }

  running = true;
  const loop = () => {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    const now = performance.now();
    const res = landmarker.detectForVideo(video, now);

    overlay.width = video.videoWidth; overlay.height = video.videoHeight;
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    // Mede cada mão: centro (espelhado) e pinça
    const hands = (res.landmarks || []).map((lm) => {
      const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
      // Posição = ponto da pinça (meio entre polegar e indicador), que é onde o usuário "aponta"
      return { lm, x: 1 - (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2, ratio: d(4, 8) / Math.max(d(0, 9), 1e-3) };
    }).sort((a, b) => a.x - b.x); // da esquerda para a direita na tela

    if (getInstrument() === 'guitar') {
      guitarFrame(hands, now);
      return;
    }

    // Uma mão ou duas: decide pela posição na tela (mais confiável que o rótulo do modelo)
    const nowDual = hands.length === 2;
    if (nowDual !== dual && hands.length) {
      dual = nowDual;
      left.sel.reset();
      onMode?.(dual);
      if (!dual) releaseNote();
    }
    const L = hands[0], R = dual ? hands[1] : null;

    // Mão esquerda (ou única): acordes
    if (L) {
      left.lastSeen = now;
      const cx = left.fx.filter(L.x, now), cy = left.fy.filter(L.y, now);
      if (!left.pinched && L.ratio < PINCH_ON) left.pinched = true;
      else if (left.pinched && L.ratio > PINCH_OFF) left.pinched = false;
      const span = dual ? 0.5 : 1; // no modo duplo, as zonas ocupam a metade esquerda
      const z = Math.min(ZONES - 1, Math.max(0, Math.floor((cx / span) * ZONES)));
      const zone = left.sel.update(z, now);
      onZone?.(zone);
      emit({ type: 'expression', y: 1 - clamp(cy) });
      if (left.pinched && left.playing !== zone) { releaseChord(); left.playing = zone; emit({ type: 'chordOn', degree: zone }); }
      if (!left.pinched) releaseChord();
      drawHand(ctx, L.lm, overlay.width, overlay.height, left.pinched);
    } else if (now - left.lastSeen > LOST_MS) {
      releaseChord(); left.pinched = false; left.sel.reset(); left.fx.reset(); left.fy.reset(); onZone?.(null);
    }

    // Mão direita: melodia e reverb
    if (R) {
      right.lastSeen = now;
      const cx = right.fx.filter(R.x, now), cy = right.fy.filter(R.y, now);
      if (!right.pinched && R.ratio < PINCH_ON) right.pinched = true;
      else if (right.pinched && R.ratio > PINCH_OFF) right.pinched = false;
      const s = Math.min(STEPS - 1, Math.max(0, Math.floor((1 - clamp(cy)) * STEPS)));
      const step = right.sel.update(s, now);
      emit({ type: 'expression', x: clamp((cx - 0.5) * 2) });
      if (right.pinched && right.playing !== step) {
        emit({ type: right.playing === null ? 'noteOn' : 'noteGlide', step });
        right.playing = step;
        onNote?.(step);
      }
      if (!right.pinched) releaseNote();
      drawHand(ctx, R.lm, overlay.width, overlay.height, right.pinched, true);
    } else if (now - right.lastSeen > LOST_MS) {
      releaseNote(); right.pinched = false; right.sel.reset(); right.fx.reset(); right.fy.reset();
    }
  };
  loop();
}

const clamp = (v) => Math.min(1, Math.max(0, v));

export function stopCamera(video) {
  running = false;
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (video) video.srcObject = null;
}

function drawHand(ctx, hand, w, h, pinched, melody = false) {
  const accent = getComputedStyle(document.documentElement).getPropertyValue(melody ? '--accent2' : '--accent').trim() || '#7c5cff';
  ctx.lineWidth = 3;
  ctx.strokeStyle = melody ? 'rgba(255,214,120,.75)' : 'rgba(255,255,255,.7)';
  ctx.beginPath();
  for (const [a, b] of BONES) {
    ctx.moveTo(hand[a].x * w, hand[a].y * h);
    ctx.lineTo(hand[b].x * w, hand[b].y * h);
  }
  ctx.stroke();
  // marcador no ponto que decide a zona/nota
  const px = (hand[4].x + hand[8].x) / 2 * w, py = (hand[4].y + hand[8].y) / 2 * h;
  ctx.strokeStyle = accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.stroke();
  hand.forEach((p, i) => {
    const tip = i === 4 || i === 8;
    ctx.fillStyle = tip ? (pinched ? accent : '#fff') : 'rgba(255,255,255,.8)';
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, tip ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  });
}
