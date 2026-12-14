// Stillwater Ledger — every sound is synthesized with WebAudio: no files,
// no network. A soft water-and-birds bed under small event cues (the cast
// whoosh, the splash, the bite plip, reel clicks, the catch chime).
// The context only starts after the player's first gesture.

let ctx = null;
let master = null;
let ambientStarted = false;

export function ensureAudio(muted) {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch {
    ctx = null;
  }
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startAmbient() {
  if (ambientStarted || !ctx) return;
  ambientStarted = true;
  // Water: looped noise through a slow-breathing lowpass.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  // Occasional distant bird: two soft descending chirps.
  const chirp = () => {
    if (!ctx) return;
    tone(2400 + Math.random() * 700, 0.09, 0.018, 'sine', -500);
    setTimeout(() => tone(2200 + Math.random() * 600, 0.11, 0.014, 'sine', -600), 160);
    setTimeout(chirp, 5000 + Math.random() * 9000);
  };
  setTimeout(chirp, 2600);
}

function tone(freq, seconds, volume, type = 'sine', slide = 0, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, volume, filterFreq, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.1, seconds));
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + seconds + 0.05);
}

export function playCue(cue) {
  if (!ctx) return;
  switch (cue) {
    case 'cast': noiseBurst(0.34, 0.10, 900); break;
    case 'splash': noiseBurst(0.28, 0.16, 640); tone(320, 0.16, 0.05, 'sine', -160); break;
    case 'nibble': tone(760, 0.07, 0.045, 'sine', -220); break;
    case 'bite': tone(980, 0.12, 0.11, 'triangle', 420); noiseBurst(0.2, 0.12, 800); break;
    case 'hook': tone(520, 0.14, 0.12, 'triangle', 300); noiseBurst(0.4, 0.18, 560); break;
    case 'surge': noiseBurst(0.45, 0.14, 480); break;
    case 'reelclick': tone(1900, 0.03, 0.02, 'square'); break;
    case 'reel': tone(660, 0.1, 0.05, 'triangle', -180); break;
    case 'escape': tone(420, 0.3, 0.08, 'sine', -240); noiseBurst(0.3, 0.1, 700); break;
    case 'catch':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 0.09, 'triangle', 0, i * 0.1));
      noiseBurst(0.5, 0.13, 620);
      break;
    case 'coins': [1319, 1568, 2093].forEach((f, i) => tone(f, 0.16, 0.06, 'sine', 0, i * 0.07)); break;
    case 'buy': tone(784, 0.14, 0.08, 'triangle'); tone(1175, 0.2, 0.08, 'triangle', 0, 0.1); break;
    case 'denied': tone(196, 0.18, 0.08, 'square'); break;
    case 'page': noiseBurst(0.12, 0.05, 1800); break;
    case 'bell': tone(880, 1.1, 0.1, 'sine'); tone(1320, 0.8, 0.045, 'sine', 0, 0.02); break;
    default: break;
  }
}
