// SFX chiptune synth original via WebAudio.
// BUKAN lagu BANANAS resmi — semua bunyi dibuat dari oscillator.

let ctx: AudioContext | null = null;
let muted = false;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicStep = 0;

// Melodi ceria sederhana (C mayor pentatonik), loop.
const MELODY = [523, 659, 784, 659, 587, 659, 784, 880, 784, 659, 587, 523];

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  dur = 0.12,
  type: OscillatorType = "square",
  vol = 0.05,
  when = 0,
) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function setMuted(m: boolean) {
  muted = m;
  if (m) stopMusic();
}

export function playClick() {
  tone(700, 0.06, "square", 0.04);
}
export function playCatch() {
  tone(660, 0.09, "square", 0.05);
  tone(880, 0.12, "square", 0.05, 0.07);
}
export function playCoin() {
  tone(988, 0.08, "triangle", 0.06);
  tone(1319, 0.1, "triangle", 0.06, 0.06);
  tone(1568, 0.14, "triangle", 0.06, 0.12);
}
export function playBomb() {
  tone(160, 0.3, "sawtooth", 0.07);
  tone(90, 0.35, "sawtooth", 0.07, 0.05);
}
export function playSpin() {
  for (let i = 0; i < 5; i++) tone(500 + i * 120, 0.05, "square", 0.035, i * 0.05);
}
export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.06, i * 0.12));
}
export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, "triangle", 0.06, i * 0.13));
}

export function startMusic() {
  if (muted || musicTimer || typeof window === "undefined") return;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(MELODY[musicStep % MELODY.length], 0.16, "square", 0.018);
    musicStep++;
  }, 210);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
