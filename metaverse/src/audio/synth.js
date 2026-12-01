// 소리는 전부 WebAudio 로 합성한다. 음원 파일 0개, 용량 0바이트.
// 산사는 공유마당 CC BY 4.0 음원을 쓰지만, 그건 출처 표기 의무가 따른다.
// 프로토 단계에서는 합성으로 둔다.

let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function setMuted(v) {
  muted = v;
  if (master) master.gain.value = v ? 0 : 0.5;
}

export function isMuted() { return muted; }

// ── 박수 ──
// 사람 수만큼 재생하지 않는다. 동시에 3개까지만 겹치고 나머지는 버린다.
// 20명이 동시에 치면 소리가 뭉개지고 모바일에서 프레임이 끊긴다.
let clapVoices = 0;

export function playClap(gain) {
  if (!ctx || muted) return;
  if (clapVoices >= 3) return;
  clapVoices++;

  const n = 0.055;
  const len = Math.floor(ctx.sampleRate * n);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    // 짧은 노이즈를 빠르게 감쇠 — 손뼉
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1400 + Math.random() * 900;
  bp.Q.value = 0.9;

  const g = ctx.createGain();
  g.gain.value = (gain === undefined ? 0.5 : gain) * (0.7 + Math.random() * 0.5);

  src.connect(bp); bp.connect(g); g.connect(master);
  src.start();
  src.onended = () => { clapVoices = Math.max(0, clapVoices - 1); };
}

// ── 종 (수상 시작) ──
export function playBell() {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  [523.25, 784.0, 1046.5].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.16 / (i + 1), now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2 - i * 0.4);
    o.connect(g); g.connect(master);
    o.start(now); o.stop(now + 2.4);
  });
}

// ── 팡파레 쏟아지는 소리 ──
export function playWhoosh() {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 1.1);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);

  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(400, now);
  hp.frequency.exponentialRampToValueAtTime(5200, now + 1.0);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.14, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

  src.connect(hp); hp.connect(g); g.connect(master);
  src.start(now);
}
