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
  // 브라우저는 사람이 누르기 전에는 소리를 못 내게 한다. 여기가 그 첫 지점이다.
  startMusic();
}

export function setMuted(v) {
  muted = v;
  if (master) master.gain.value = v ? 0 : 0.5;
}

export function isMuted() { return muted; }

// ── 울림 ──
// 강당인데 손뼉이 마른 소리로 뚝 끊기면 야외처럼 들린다.
// 짧은 잔향을 한 번만 만들어 두고 모든 소리가 같이 쓴다.
let verb = null;
function getVerb() {
  if (verb || !ctx) return verb;
  const len = Math.floor(ctx.sampleRate * 0.85);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
  }
  const cv = ctx.createConvolver();
  cv.buffer = buf;
  const wet = ctx.createGain();
  // '큰 강당' 으로 고른 값이다. 울림을 크게 둔다
  wet.gain.value = 0.62;
  cv.connect(wet);
  wet.connect(master);
  verb = cv;
  return verb;
}

// ── 박수 ──
// 사람 수만큼 재생하지 않는다. 동시에 다섯까지만 겹치고 나머지는 버린다.
// 20명이 동시에 치면 소리가 뭉개지고 모바일에서 프레임이 끊긴다.
//
// 손뼉은 두 겹이다. 손바닥이 부딪히는 '딱' 과 그 뒤에 남는 '퍽' 울림.
// 한 겹만 쓰면 쉿 소리처럼 얇게 들린다. 사람마다 손 크기가 달라
// 울림의 높이가 다르므로 재생할 때마다 주파수를 흔든다.
let clapVoices = 0;

export function playClap(gain) {
  if (!ctx || muted) return;
  if (clapVoices >= 5) return;
  clapVoices++;

  const n = 0.16;
  const len = Math.floor(ctx.sampleRate * n);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const hit = Math.floor(ctx.sampleRate * 0.004);
  for (let i = 0; i < len; i++) {
    const k = i / len;
    // 앞의 몇 밀리초는 그대로 두고, 알맹이는 빨리 울림은 천천히 깎는다
    const env = i < hit ? 1 : Math.pow(1 - k, 11) + Math.pow(1 - k, 2.4) * 0.2;
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  // 아래 — 손바닥이 만드는 몸통
  const body = ctx.createBiquadFilter();
  body.type = 'bandpass';
  body.frequency.value = 760 * (0.8 + Math.random() * 0.45);
  body.Q.value = 1.1;
  const bodyG = ctx.createGain();
  bodyG.gain.value = 1;

  // 위 — 부딪히는 순간의 알맹이
  const snap = ctx.createBiquadFilter();
  snap.type = 'bandpass';
  snap.frequency.value = 2400 * (0.82 + Math.random() * 0.42);
  snap.Q.value = 0.8;
  const snapG = ctx.createGain();
  snapG.gain.value = 0.5;

  // 너무 높은 쪽은 깎아야 쉿 소리가 안 난다
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 6500;

  const g = ctx.createGain();
  g.gain.value = (gain === undefined ? 0.5 : gain) * (0.72 + Math.random() * 0.5);

  src.connect(body); body.connect(bodyG); bodyG.connect(lp);
  src.connect(snap); snap.connect(snapG); snapG.connect(lp);
  lp.connect(g);
  g.connect(master);
  const rv = getVerb();
  if (rv) g.connect(rv);

  src.start();
  src.onended = () => { clapVoices = Math.max(0, clapVoices - 1); };
}

// ── 박수 연타 ──
// 한 번만 치면 혼자 치는 소리다. 박수는 몰아쳐야 박수로 들린다.
// 간격을 조금씩 흔들어야 기계가 치는 것처럼 안 들린다.
export function playClapBurst(gain, times) {
  if (!ctx || muted) return;
  const n = times || 7;
  const g0 = gain === undefined ? 0.55 : gain;
  let at = 0;
  for (let i = 0; i < n; i++) {
    const d = at;
    setTimeout(function () { playClap(g0 * (0.85 + Math.random() * 0.3)); }, d * 1000);
    at += 0.085 + Math.random() * 0.05;
  }
}

// ── 함성 ──
// "와아~" 한 번. 사람 목소리는 바람 소리(숨)와 울림(성대) 두 겹이다.
// 숨만 쓰면 파도 소리가 되고, 울림만 쓰면 경적이 된다.
// 끝에서 음을 조금 내리면 함성이 잦아드는 느낌이 난다.
const CHEER_FORMANT = [760, 1180, 2600];
const CHEER_FORMANT_GAIN = [0.5, 0.36, 0.14];

export function playCheer(gain, seconds) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const dur = seconds || 1.7;
  const g0 = gain === undefined ? 0.58 : gain;

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, t);
  bus.gain.exponentialRampToValueAtTime(g0, t + 0.24);
  bus.gain.setValueAtTime(g0, t + dur * 0.46);
  bus.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  bus.connect(master);
  const rv = getVerb();
  if (rv) {
    const w = ctx.createGain();
    w.gain.value = 0.9;
    bus.connect(w);
    w.connect(rv);
  }

  // 숨 — 사람이 많을수록 쉭 소리가 깔린다
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  for (let k = 0; k < CHEER_FORMANT.length; k++) {
    const f = CHEER_FORMANT[k];
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f, t);
    bp.frequency.exponentialRampToValueAtTime(f * 0.82, t + dur);
    bp.Q.value = k === 2 ? 1.2 : 3.4;
    const g = ctx.createGain();
    g.gain.value = CHEER_FORMANT_GAIN[k];
    src.connect(bp); bp.connect(g); g.connect(bus);
  }
  src.start(t);
  src.stop(t + dur + 0.05);

  // 목소리 — 높이가 제각각이어야 여러 사람으로 들린다
  for (let i = 0; i < 7; i++) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const f0 = 150 + Math.random() * 190;
    o.frequency.setValueAtTime(f0 * 0.88, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.2 + Math.random() * 0.12);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1500 + Math.random() * 900;
    const g = ctx.createGain();
    g.gain.value = 0.042;
    o.connect(lp); lp.connect(g); g.connect(bus);
    o.start(t + Math.random() * 0.12);
    o.stop(t + dur + 0.05);
  }
}

// ── 양 울음 ──
// "매~" 는 떨림이 전부다. 음을 그냥 길게 내면 경적이 되고,
// 20Hz 안팎으로 소리 크기를 떨어야 양으로 들린다. 끝에서 음을 떨어뜨린다.
export function playBaa(gain) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const dur = 0.62;
  const g0 = gain === undefined ? 0.3 : gain;
  const f0 = 360 + Math.random() * 90;

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, t);
  bus.gain.exponentialRampToValueAtTime(g0, t + 0.05);
  bus.gain.setValueAtTime(g0, t + dur * 0.55);
  bus.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  bus.connect(master);
  const rv = getVerb();
  if (rv) {
    const w = ctx.createGain();
    w.gain.value = 0.5;
    bus.connect(w);
    w.connect(rv);
  }

  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.setValueAtTime(f0, t + dur * 0.6);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + dur);

  // 떨림 — 이게 없으면 양이 아니다
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 19 + Math.random() * 7;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.45;
  const trem = ctx.createGain();
  trem.gain.value = 0.55;
  lfo.connect(lfoG);
  lfoG.connect(trem.gain);
  lfo.start(t);
  lfo.stop(t + dur + 0.05);

  // 입 모양 — 두 봉우리를 세워야 "매" 에 가깝다
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = 2.4;
  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass'; f2.frequency.value = 1950; f2.Q.value = 2.0;
  const g2 = ctx.createGain();
  g2.gain.value = 0.45;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 3600;

  o.connect(trem);
  trem.connect(f1); f1.connect(lp);
  trem.connect(f2); f2.connect(g2); g2.connect(lp);
  lp.connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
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

// ── 배경음 ──
// 음원 파일 없이 코드로 만든다. 고른 것은 "대기실 보사" 다.
// 우쿨렐레로 코드를 뜯고 셰이커를 깐다. 멜로디는 5음계에서 고른다.
// 마디마다 씨앗을 고정하므로 한 바퀴 돌면 똑같은 가락이 돌아온다.
const MUS_BPM = 92;
const MUS_SEED = 52;
const MUS_GAIN = 0.26;
const MUS_CHORDS = [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 61, 64, 67]];
const MUS_SCALE = [62, 64, 65, 67, 69, 72, 74];
const MUS_MELODY = 0.45;

let musVerb = null;
let musBus = null;
let musTimer = null;

function getMusVerb() {
  if (musVerb || !ctx) return musVerb;
  const len = Math.floor(ctx.sampleRate * 1.8);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  }
  const cv = ctx.createConvolver();
  cv.buffer = buf;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  cv.connect(wet);
  wet.connect(master);
  musVerb = cv;
  return musVerb;
}

function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// 마디 번호만 넣으면 늘 같은 값이 나오는 난수
function seeded(s) {
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function musTone(t, m, dur, gain) {
  const f = hz(m);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(musBus);
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.value = f;
  o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  // 2배음을 먼저 꺼뜨려야 뜯는 소리가 난다
  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = f * 2;
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.exponentialRampToValueAtTime(gain * 0.22, t + 0.006);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.28);
  o2.connect(g2); g2.connect(musBus);
  o2.start(t); o2.stop(t + dur + 0.05);
}

function musBass(t, m, dur, gain) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = hz(m);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.05);
}

function musShaker(t, gain) {
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6200;
  const g = ctx.createGain();
  g.gain.value = gain;
  s.connect(hp); hp.connect(g); g.connect(musBus); s.start(t);
}

export function startMusic() {
  if (!initAudio() || musBus) return;
  musBus = ctx.createGain();
  musBus.gain.value = MUS_GAIN;
  musBus.connect(master);
  const wet = ctx.createGain();
  wet.gain.value = 0.2;
  musBus.connect(wet);
  const rv = getMusVerb();
  if (rv) wet.connect(rv);

  const spb = 60 / MUS_BPM;
  const step = spb / 2;
  const bars = MUS_CHORDS.length * 2;
  const loopSec = bars * 4 * spb;
  let at = ctx.currentTime + 0.2;

  function layBar(t0, bar) {
    const rnd = seeded(MUS_SEED + bar * 101);
    const ch = MUS_CHORDS[bar % MUS_CHORDS.length];
    musBass(t0, ch[0] - 24, spb * 1.6, 0.26);
    musBass(t0 + spb * 2, ch[0] - 24 + (rnd() < 0.35 ? 7 : 0), spb * 1.4, 0.2);
    for (let s = 0; s < 8; s++) {
      const t = t0 + s * step;
      musShaker(t, s % 2 ? 0.035 : 0.06);
      if (s === 0 || s === 3 || s === 6) {
        for (let c = 0; c < ch.length; c++) musTone(t + c * 0.01, ch[c], spb * 0.8, 0.095);
      }
      if (rnd() < MUS_MELODY) {
        musTone(t, MUS_SCALE[(rnd() * MUS_SCALE.length) | 0] + 12, spb * (rnd() < 0.3 ? 1.6 : 0.9), 0.17);
      }
    }
  }
  function round() {
    if (!musBus) return;
    for (let b = 0; b < bars; b++) layBar(at + b * 4 * spb, b);
    at += loopSec;
    musTimer = setTimeout(round, Math.max(200, (at - ctx.currentTime - 0.4) * 1000));
  }
  round();
}

export function stopMusic() {
  if (musTimer) clearTimeout(musTimer);
  musTimer = null;
  if (musBus) {
    const b = musBus;
    musBus = null;
    b.gain.setValueAtTime(b.gain.value, ctx.currentTime);
    b.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    setTimeout(function () { b.disconnect(); }, 800);
  }
}
