import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { OneEuroFilter } from '../utils/oneEuro.js';

// Emite as mesmas intenções que o mouse e o teclado:
// - posição horizontal da mão escolhe o grau (7 zonas)
// - pinça (polegar + indicador) dispara e solta o acorde
// - altura da mão controla o filtro
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const PINCH_ON = 0.35;   // fecha a pinça abaixo disso
const PINCH_OFF = 0.5;   // abre só acima disso (histerese)
const ZONE_HOLD_MS = 150; // zona precisa ficar estável antes de trocar o acorde
const ZONES = 7;

const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];

let landmarker, stream, raf, running = false;

export async function startCamera({ video, overlay, emit, onZone, onStatus }) {
  onStatus?.('Carregando modelo da mão…');
  if (!landmarker) {
    const files = await FilesetResolver.forVisionTasks(WASM);
    landmarker = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 1,
    });
  }
  onStatus?.('Pedindo acesso à câmera…');
  stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
  video.srcObject = stream;
  await video.play();
  onStatus?.('Câmera ativa. Faça pinça com polegar e indicador para tocar.');

  const ctx = overlay.getContext('2d');
  const fx = new OneEuroFilter(), fy = new OneEuroFilter();
  let pinched = false, zone = null, candidate = null, candidateSince = 0, playing = null, lastVideoTime = -1;

  const release = () => {
    if (playing !== null) emit({ type: 'chordOff', degree: playing });
    playing = null;
  };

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
    const hand = res.landmarks?.[0];

    if (!hand) {
      release(); pinched = false; zone = null; onZone?.(null);
      fx.reset(); fy.reset();
      return;
    }

    // Centro da palma suavizado. Vídeo é espelhado, então x é invertido.
    const cx = fx.filter(1 - (hand[0].x + hand[9].x) / 2, now);
    const cy = fy.filter((hand[0].y + hand[9].y) / 2, now);

    // Pinça normalizada pelo tamanho da mão (pulso até a base do dedo médio)
    const d = (a, b) => Math.hypot(hand[a].x - hand[b].x, hand[a].y - hand[b].y);
    const ratio = d(4, 8) / Math.max(d(0, 9), 1e-3);
    if (!pinched && ratio < PINCH_ON) pinched = true;
    else if (pinched && ratio > PINCH_OFF) pinched = false;

    // Zona com estabilidade mínima
    const z = Math.min(ZONES - 1, Math.max(0, Math.floor(cx * ZONES)));
    if (z !== candidate) { candidate = z; candidateSince = now; }
    if (zone === null || (z !== zone && now - candidateSince >= ZONE_HOLD_MS)) { zone = z; onZone?.(zone); }

    emit({ type: 'expression', y: 1 - Math.min(1, Math.max(0, cy)) });

    if (pinched && playing !== zone) { release(); playing = zone; emit({ type: 'chordOn', degree: zone }); }
    if (!pinched) release();

    drawHand(ctx, hand, overlay.width, overlay.height, pinched);
  };
  loop();

  return () => { running = false; cancelAnimationFrame(raf); release(); onZone?.(null); };
}

export function stopCamera(video) {
  running = false;
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (video) video.srcObject = null;
}

function drawHand(ctx, hand, w, h, pinched) {
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7c5cff';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.beginPath();
  for (const [a, b] of BONES) {
    ctx.moveTo(hand[a].x * w, hand[a].y * h);
    ctx.lineTo(hand[b].x * w, hand[b].y * h);
  }
  ctx.stroke();
  hand.forEach((p, i) => {
    ctx.fillStyle = (i === 4 || i === 8) ? (pinched ? accent : '#fff') : 'rgba(255,255,255,.8)';
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, i === 4 || i === 8 ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  });
}
