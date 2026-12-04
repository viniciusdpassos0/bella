import * as Tone from 'tone';
import * as engine from './engine.js';
import * as guitar from './guitar.js';

// Loop station: grava 4 compassos (4/4) com contagem de 1 compasso e repete.
// Cada gravação vira uma camada nova por cima das anteriores (overdub).
const BARS = 4;
const LOOP = `${BARS}m`;

let click, layers = [], recording = null, state = 'idle', onState = () => {};
let metronomeOn = true, pending = [];

function ensureClick() {
  if (click) return;
  click = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.08, sustain: 0 } }).toDestination();
  click.volume.value = -14;
  Tone.getTransport().scheduleRepeat((time) => {
    if (!metronomeOn && state !== 'countin') return;
    const [, beat] = Tone.getTransport().position.split(':').map(Number);
    click.triggerAttackRelease(beat === 0 ? 'C6' : 'G5', '32n', time);
  }, '4n');
  Tone.getTransport().scheduleRepeat(() => Tone.getDraw().schedule(() => onState(status()), Tone.now()), '4n');
}

export function status() {
  const transport = Tone.getTransport();
  const barSec = Tone.Time('1m').toSeconds();
  const base = layers.length ? transport.loopStart : recording?.start ?? 0;
  const rel = Math.max(0, transport.seconds - Tone.Time(base).toSeconds());
  const pos = transport.position.split(':').map(Number);
  return { state, layers: layers.length, bar: (Math.floor(rel / barSec) % BARS) + 1, beat: pos[1] + 1, bpm: Math.round(transport.bpm.value), metronome: metronomeOn };
}

export function init(cb) { onState = cb; }
export function setBpm(bpm) { Tone.getTransport().bpm.value = Math.min(200, Math.max(50, bpm)); onState(status()); }
export function setMetronome(on) { metronomeOn = on; onState(status()); }

// Chamado pelo mapper a cada evento tocado ao vivo
export function capture(ev) {
  if (state !== 'recording' || !recording) return;
  const t = Tone.getTransport().seconds - recording.start;
  if (t < 0 || t >= recording.length) return;
  recording.events.push({ ...ev, time: t });
}

export async function record() {
  if (state === 'countin' || state === 'recording') return;
  ensureClick();
  const transport = Tone.getTransport();
  const barSec = Tone.Time('1m').toSeconds();
  if (transport.state !== 'started') {
    transport.position = 0;
    transport.loop = false;
    transport.start('+0.05');
  }
  // Começa a gravar no início do próximo compasso (o compasso atual é a contagem)
  state = 'countin'; onState(status());
  let startAt, endAt;
  if (layers.length) {
    // Overdub: começa no próximo início do loop
    startAt = Tone.Time(transport.loopStart).toSeconds();
    endAt = Tone.Time(transport.loopEnd).toSeconds() - 0.001;
  } else {
    // Primeira camada: próximo compasso, com pelo menos meio compasso de contagem
    const t = transport.seconds;
    startAt = Math.ceil((t + 0.01) / barSec) * barSec;
    if (startAt - t < barSec * 0.5) startAt += barSec;
    endAt = startAt + barSec * BARS;
  }
  recording = { start: startAt, length: barSec * BARS, events: [] };
  pending = [
    transport.scheduleOnce(() => { state = 'recording'; Tone.getDraw().schedule(() => onState(status()), Tone.now()); }, startAt),
    transport.scheduleOnce(() => { pending = []; finish(); }, endAt),
  ];
}

function finish() {
  const rec = recording; recording = null;
  if (!rec) return;
  // Fecha notas que ficaram presas no fim da gravação
  const open = new Map();
  for (const ev of rec.events) {
    if (ev.voice === 'guitar') continue;
    const key = ev.voice === 'lead' ? 'lead' : ev.notes.join(',');
    if (ev.kind === 'on') open.set(key, ev); else if (ev.kind === 'off') open.delete(key);
  }
  open.forEach((ev) => rec.events.push({ ...ev, kind: 'off', time: rec.length - 0.01 }));

  const transport = Tone.getTransport();
  if (!layers.length) {
    // Primeira camada define o loop: reinicia o transporte alinhado ao início da gravação
    transport.loopStart = rec.start;
    transport.loopEnd = rec.start + rec.length;
    transport.loop = true;
  }
  const part = new Tone.Part((time, ev) => play(ev, time), rec.events.map((e) => [e.time, e]));
  part.loop = true;
  part.loopEnd = rec.length;
  part.start(transport.loopStart);
  layers.push(part);
  state = 'playing';
  Tone.getDraw().schedule(() => onState(status()), Tone.now());
}

function play(ev, time) {
  if (ev.voice === 'guitar') { guitar.strum(ev.notes, ev.dir, ev.vel, time, true); return; }
  if (ev.voice === 'lead') {
    if (ev.kind === 'on') engine.leadOn(ev.notes[0], time, true);
    else if (ev.kind === 'glide') engine.leadGlide(ev.notes[0], time, true);
    else engine.leadOff(time, true);
  } else {
    if (ev.kind === 'on') engine.noteOn(ev.notes, time, true);
    else engine.noteOff(ev.notes, time, true);
  }
}

export function undo() {
  // Durante a contagem ou gravação, desfazer cancela a gravação em andamento
  if (state === 'countin' || state === 'recording') {
    pending.forEach((id) => Tone.getTransport().clear(id));
    pending = []; recording = null;
    if (!layers.length) return clear();
    state = 'playing'; onState(status());
    return;
  }
  const part = layers.pop();
  part?.dispose();
  engine.loopOff();
  if (!layers.length) clear(); else onState(status());
}

export function clear() {
  layers.forEach((p) => p.dispose());
  layers = []; recording = null; pending = [];
  const transport = Tone.getTransport();
  transport.stop(); transport.cancel(); transport.loop = false;
  click?.dispose(); click = null;
  engine.loopOff();
  state = 'idle'; onState(status());
}
