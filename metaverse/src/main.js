import * as THREE from 'three';
import { C } from './data/palette.js';
import { WHEN, TARGET, NONE, modsFor, modText, needsMod, isComplete, headOf, compose, total, randomPick, wordsOf, indicesOf } from './data/words.js';
import { supportsWebGL2, createRenderer, createScene, applySceneTheme, mat } from './core/renderer.js';
import { getTheme, themeForDate, THEME_ORDER, THEMES } from './data/theme.js';
import { OrbitCam } from './core/camera.js';
import { buildStage, buildProps, drawBoard, applyTheme, updateBirds, PODIUM, WALL } from './world/stage.js';
import { makeCharacter, applyOutfit, clapTick, awardTick, useModel, useFrames, showFrame, bakeHandClap, useHandsClap, addAltModel, useAltModel, awaitModel, cancelModel, bakeWalk, useWalk, walkTick } from './world/character.js';
import { loadFitted } from './world/models.js';
import { Confetti } from './world/confetti.js';
import { Snow } from './world/snow.js';
import { Presence, HOLD_SECONDS } from './net/presence.js';
import { initAudio, resumeAudio, playClap, playClapBurst, playCheer, playChirp, playBell, playWhoosh, setMuted, isMuted, setMusicTheme } from './audio/synth.js';

const $ = (id) => document.getElementById(id);

// ── 초기화 순서 1. WebGL2 지원 확인 ──
// 순서가 틀리면 흰 화면이 뜬다. 이게 가장 먼저다.
if (!supportsWebGL2()) {
  $('loading').hidden = true;
  $('sc06').hidden = false;
  throw new Error('WebGL2 unsupported');
}

const steps = [];
const setProgress = (p, label) => {
  $('bar').style.width = Math.round(p * 100) + '%';
  $('phase').textContent = label;
};

let themeName = themeForDate();
let theme = getTheme(themeName);

const renderer = createRenderer($('cv'));
const scene = createScene(theme);
const orbit = new OrbitCam($('cv'));
setProgress(0.15, '무대 세우는 중');

const stage = buildStage(scene);
setProgress(0.35, '관객 부르는 중');

// ── 관객 ──
// 관객은 개별 Group 이다. InstancedMesh 로 묶으면 각자 다른 타이밍에 박수를 못 친다.
// 인스턴싱은 움직이지 않는 것에만 쓴다 — 의자 · 기둥 · 화분.
const audience = [];
const chairSpots = [];
for (let row = 0; row < 3; row++) {
  const n = 6 + row;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.5;
    const z = 3.2 + row * 2.0;
    if (Math.abs(x) < 1.1) continue;      // 중앙 통로는 비운다
    chairSpots.push([x, z + 0.46]);
    const c = makeCharacter(false);
    c.g.position.set(x, 0, z);
    c.g.rotation.y = Math.PI + (x > 0 ? -0.16 : 0.16);
    c.g.scale.setScalar(0.94);
    stage.indoor.add(c.g);
    // 셋 중 하나만 설날에 양이 된다. 전부 양이면 졸업식으로 안 보인다
    c.canSheep = (audience.length % 3 === 0);
    audience.push(c);
  }
}
// 만든 모델로 갈아끼운다. 못 받으면 코드로 만든 몸이 그대로 보인다.
const MODEL_H = 1.42;
// 관객 박수는 두 가지를 모두 두고 이 한 줄로 고른다.
//   'hands'  모델 한 장에서 손만 돌린다. 몸·모자가 고정이라 흔들림이 없다
//   'frames' 자세 세 장을 바꿔 끼운다. 어깨까지 움직이지만 추출 차이로 몸이 흔들린다
const CLAP_STYLE = 'hands';

// 이게 다 끝난 다음에 가린 막을 치운다. 먼저 치우면 캐릭터가 깜빡인다.
const modelsReady = [];

audience.forEach(function (p) {
  awaitModel(p);
  if (CLAP_STYLE === 'hands') {
    modelsReady.push(loadFitted('./src/assets/audience_clap1.glb', MODEL_H, bakeHandClap)
      .then(function (m) {
        useHandsClap(p, m);
        // 설날에 양이 될 사람만 양 모델도 같이 받아 둔다. 같은 주소라 받는 건 한 번뿐이다
        if (!p.canSheep) return null;
        return loadFitted('./src/assets/audience_sheep.glb', MODEL_H, bakeHandClap)
          .then(function (s) { addAltModel(p, s); useAltModel(p, themeName === 'newyear'); });
      })
      .catch(function (e) { cancelModel(p); console.warn('관객 모델을 못 불러왔습니다.', e); }));
    return;
  }
  // 박수 전 · 박수 후 · 손 붙음 순서다. 자세 파일이 없으면 지금처럼 뼈로 움직인다.
  modelsReady.push(Promise.all([
    loadFitted('./src/assets/audience.glb', MODEL_H),
    loadFitted('./src/assets/audience_clap1.glb', MODEL_H).catch(function () { return null; }),
    loadFitted('./src/assets/audience_clap2.glb', MODEL_H).catch(function () { return null; })
  ]).then(function (mo) {
    const f = mo.filter(function (m) { return m; });
    if (f.length > 1) useFrames(p, f); else useModel(p, mo[0]);
  }).catch(function (e) { cancelModel(p); console.warn('관객 모델을 못 불러왔습니다.', e); }));
});

setProgress(0.6, '의자 놓는 중');

buildProps(scene, chairSpots);
setProgress(0.78, '꽃가루 푸는 중');

const confetti = new Confetti(scene, 250);
// 눈은 크리스마스에만 내린다. 테마를 바꿀 때 같이 켜고 끈다.
const snow = new Snow(scene, 900);

// ── 내 캐릭터 ──
const me = makeCharacter(false);
awaitModel(me);
// 걷기도 두 가지를 모두 두고 이 한 줄로 고른다.
//   'legs'   서있는 모델 한 장에서 다리·팔만 돌린다. 몸이 고정이고 파일 두 개가 준다
//   'frames' 걷기 자세 두 장을 바꿔 끼운다. 추출 차이로 몸이 흔들리고 다리가 안 바뀐다
const WALK_STYLE = 'legs';
// 서있음 · 걷기A · 걷기B 순서다. 걷기 파일이 없으면 서있는 자세만 쓴다.
if (WALK_STYLE === 'legs') {
  modelsReady.push(loadFitted('./src/assets/winner.glb', 1.42, bakeWalk)
    .then(function (m) { useWalk(me, m); })
    .catch(function (e) { cancelModel(me); console.warn('수상자 모델을 못 불러왔습니다.', e); }));
} else {
modelsReady.push(Promise.all([
  loadFitted('./src/assets/winner.glb', 1.42),
  loadFitted('./src/assets/winner_walkA.glb', 1.42).catch(function () { return null; }),
  loadFitted('./src/assets/winner_walkB.glb', 1.42).catch(function () { return null; })
]).then(function (mo) {
  if (mo[1] && mo[2]) useFrames(me, mo); else useModel(me, mo[0]);
}).catch(function (e) { cancelModel(me); console.warn('수상자 모델을 못 불러왔습니다.', e); }));
}
// 시작 지점. 나가기 버튼도 여기로 돌아온다 — 두 곳에 따로 적으면 서로 어긋난다.
const START = { x: 0.8, z: 27, yaw: 0.40, pitch: 0.21, dist: 8.2, face: Math.PI };
me.g.position.set(START.x, 0, START.z);
me.g.rotation.y = Math.PI;
scene.add(me.g);

// 똑같이 생긴 사람이 열일곱이라 내가 누군지 알 수 없다. 발밑에 고리를 둔다.
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.52, 24),
  new THREE.MeshBasicMaterial({ color: 0x5B6EA6, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.08;   // 보도 판석 윗면이 0.06 이다. 그보다 위여야 보인다
scene.add(ring);

const moveTo = new THREE.Vector3(START.x, 0, START.z);

// 학사모 던지기 — 디자인 담당이 만드는 중이라 없으면 조용히 건너뛴다
let capToss = null;
try {
  const m = await import('./world/captoss.js');
  capToss = new m.CapToss(scene, 40);
} catch (e) {
  console.info('captoss.js 아직 없음 — 학사모 던지기 생략');
}
let onPodium = false;
// 초대 링크는 들어간 뒤 잠시 있다가 단상에 올린다. 그 사이에 나가면 취소해야 한다.
let inviteTimer = null;
let myName = '나';        // 초대 링크로 열면 받는 사람 이름으로 바뀐다
let pendingFace = null;   // 다 걸어간 뒤에 돌려세울 방향
let awardClock = -1;

setProgress(0.92, '상 이름 고르는 중');

// ── 상 이름 고르기 ──
let pick = randomPick();
function fillSelect(el, arr) {
  el.innerHTML = arr.map((w, i) => '<option value="' + i + '">' + w + '</option>').join('');
}
fillSelect($('s1'), WHEN.map(function (x) { return x.t; }));
fillSelect($('s3'), TARGET.map(function (x) { return x.t; }));

// 수식어 모양은 대상과 기간이 같이 정한다.
//   대상 — 사람이면 관형형(야무진), 행위면 부사(야무지게)
//   기간 — 지나간 때면 과거꼴(어젯밤 웃겼던 / 우주에서 가장 웃기는)
// 둘 중 하나라도 바뀌면 목록을 새로 만들고, 쓰던 말이 없으면 '선택 안 함'으로 돌린다.
function fillMods() {
  const t = +$('s3').value;
  const keep = $('s2').value;
  const list = modsFor(t, +$('s1').value);
  const opts = ['<option value="">선택 안 함</option>'];
  for (let i = 0; i < list.length; i++) {
    opts.push('<option value="' + list[i].i + '">' + list[i].t + '</option>');
  }
  $('s2').innerHTML = opts.join('');
  $('s2').value = list.some(function (x) { return String(x.i) === keep; }) ? keep : '';
}
function refreshTotal() {
  const n = total().toLocaleString();
  $('total').textContent = n;
  $('shuffle').title = '아무거나 고르기 — 모두 ' + n + '가지';
}
fillMods();
refreshTotal();

function syncPreview() {
  const mv = $('s2').value;
  pick = [+$('s1').value, mv === '' ? NONE : +mv, +$('s3').value];
  $('preview').textContent = '“' + compose(pick[0], pick[1], pick[2]) + '”';
}
// 대상이나 기간이 바뀌면 수식어 모양이 달라지므로 목록을 다시 만든다
['s1', 's3'].forEach(function (id) {
  $(id).addEventListener('change', function () { fillMods(); syncPreview(); });
});
$('s2').addEventListener('change', syncPreview);
$('s1').value = pick[0]; $('s3').value = pick[2]; fillMods(); $('s2').value = pick[1];
syncPreview();

$('shuffle').onclick = () => {
  pick = randomPick();
  $('s1').value = pick[0]; $('s3').value = pick[2]; fillMods(); $('s2').value = pick[1];
  syncPreview();
};

// ── 가짜 서버 ──
const net = new Presence();
let viewers = audience.length + 1;

net.on('podium_state', (st) => {
  const name = compose(st.award[0], st.award[1], st.award[2]);
  const h1 = headOf(st.award[0], st.award[1]);
  drawBoard(stage.boardCanvas, stage.boardTex, h1, name.slice(h1.length + 1));
  $('nowName').textContent = name;
  $('nowWho').textContent = st.who;
  $('nowBar').hidden = false;
  $('clapBtn').disabled = false;
  $('count').textContent = '0';

  if (st.who === myName) {
    onPodium = true;
    awardClock = 0;
    me.g.position.set(PODIUM.x, PODIUM.top, PODIUM.z);
    me.g.rotation.y = 0;   // 관객 쪽을 본다
    me.tassel.material = mat(C.gold);      // 금색은 단상 위 한 명에게만
    orbit.lookAt(PODIUM.x, 1.6, PODIUM.z + 1.5);
    orbit.distWant = Math.min(6.4, orbit.MAX_D);
    // 관객이 박수치는 걸 보려면 뒤까지 돌아야 한다. 벽은 카메라가 넘어간다.
    orbit.yawMin = null; orbit.yawMax = null;
    $('picker').hidden = true;
    $('claimBtn').hidden = true;
  }
  confetti.burst();
  if (capToss) capToss.burst();
  playBell();
  playWhoosh();
  // 종이 울린 뒤에 함성이 올라와야 순서가 맞다
  setTimeout(playCheer, 260);
  audience.forEach((p) => { p.excited = 1.4; });
});

net.on('clap_count', (p) => { $('count').textContent = p.count.toLocaleString(); });

net.on('podium_end', (p) => {
  $('nowBar').hidden = true;
  $('clapBtn').disabled = true;
  drawBoard(stage.boardCanvas, stage.boardTex, '다음 수상자를', '기다리는 중');
  if (onPodium) {
    onPodium = false;
    orbit.yawMin = null; orbit.yawMax = null;
    awardClock = -1;
    me.tassel.material = mat(C.black);
    me.g.position.set(0, 0, 7.4);
    moveTo.set(0, 0, 6.0);
    orbit.yawWant = 0;
    orbit.pitchWant = 0.30;
    orbit.distWant = 4.6;
    $('picker').hidden = false;
    $('claimBtn').hidden = false;
    $('toast').textContent = '박수 ' + p.count + '번 받았습니다.';
    $('toast').hidden = false;
    setTimeout(() => { $('toast').hidden = true; }, 4000);
  }
});

net.on('queued', (p) => {
  $('toast').textContent = '단상에 다른 분이 올라가 있습니다. 대기 ' + p.position + '번째.';
  $('toast').hidden = false;
  setTimeout(() => { $('toast').hidden = true; }, 3500);
});

// ── 조작 ──
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();

$('cv').addEventListener('pointerdown', resumeAudio, { once: true });

$('cv').addEventListener('click', (e) => {
  resumeAudio();
  if (!orbit.wasClick()) return;       // 드래그였으면 무시
  if (onPodium) return;
  ndc.x = (e.clientX / innerWidth) * 2 - 1;
  ndc.y = -(e.clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, orbit.cam);

  // 실외에서는 출입문만 본다. 산사처럼 밖에서 걸어 들어간다.
  if (hasOutdoor && zone === 'out') {
    if (stage.door) {
      const hitD = ray.intersectObject(stage.door, true);
      if (hitD.length) { enterHall(); return; }
    }
    const hitO = ray.intersectObject(stage.navOut || stage.nav, false);
    if (hitO.length) { moveTo.copy(hitO[0].point); moveTo.y = 0; }
    return;
  }

  // 단상을 먼저 본다
  const hitP = ray.intersectObject(stage.podium, true);
  if (hitP.length) { claim(); return; }

  // 걷기 영역 메시로만 이동한다. 보이는 바닥으로 하면 바깥으로도 걸어간다.
  const hit = ray.intersectObject(stage.nav, false);
  if (hit.length) {
    moveTo.copy(hit[0].point);
    moveTo.y = 0;
  }
});

// ── 실외 ↔ 실내 ──
// stage.js 가 아직 실외를 안 만들었으면 실내에서 시작한다.
const hasOutdoor = !!(stage.outdoor && stage.indoor);
let zone = hasOutdoor ? 'out' : 'in';

function setZone(z) {
  zone = z;
  // 커튼벽은 실내에만 있다. 밖에서는 넘을 벽이 없다.
  orbit.wallZ = (z === 'in') ? WALL.z : null;
  orbit.wallTop = WALL.top;
  if (stage.outdoor) stage.outdoor.visible = (z === 'out');
  if (stage.indoor)  stage.indoor.visible  = (z === 'in');
  $('exitBtn').hidden = (z === 'out') || !hasOutdoor;
  $('picker').hidden = (z === 'out');
  $('clapWrap').hidden = (z === 'out');
  $('enterHint').hidden = (z === 'in') || !hasOutdoor;
}
setZone(zone);

// 강당은 깊이가 10m 남짓이다. 실외 거리(8.2)를 그대로 쓰면
// 카메라가 뒤쪽 벽을 뚫고 나가 벽 안쪽만 보인다. 실내는 따로 잡는다.
function enterHall() {
  resumeAudio();
  setZone('in');
  // 순간이동하지 않는다. 문 안쪽에 세우고 자리까지 걸어가게 한다.
  me.g.position.set(0, 0, 9.2);
  moveTo.set(0, 0, 6.0);
  pendingFace = null;
  orbit.yawWant = 0;
  orbit.pitchWant = 0.30;
  orbit.MAX_D = 7.0;
  orbit.distWant = 4.6;
  playBell();
}

function leaveHall() {
  if (inviteTimer) { clearTimeout(inviteTimer); inviteTimer = null; }
  // 단상 위에서 눌러도 똑같이 처음으로 돌아가야 한다. 단상 상태부터 푼다.
  if (onPodium) {
    onPodium = false;
    awardClock = -1;
    me.tassel.material = mat(C.black);
    $('nowBar').hidden = true;
    $('picker').hidden = false;
  }
  setZone('out');
  // 처음 들어왔을 때와 똑같은 자리·방향·시선으로 돌려놓는다.
  // 처음 자리로 순간이동하지 않는다. 정문 밖에 세우고 걸어서 돌아가게 한다.
  me.g.position.set(START.x, 0, START.z - 3.4);
  moveTo.set(START.x, 0, START.z);
  pendingFace = START.face;   // 다 걸은 뒤에 정문 쪽으로 돌아선다
  orbit.yawWant = START.yaw;
  orbit.pitchWant = START.pitch;
  orbit.MAX_D = 22;
  orbit.distWant = START.dist;
  orbit.yawMin = null; orbit.yawMax = null;
}
$('exitBtn').onclick = leaveHall;

// 테마가 바뀌면 사람들 옷을 갈아입힌다. 형상은 그대로 두고 색과 visible 만 바꾼다.
// 새해에는 저고리 색을 번갈아 주고 몇 명에게 양머리를 씌운다 — 2026 양의 해.
function reskin() {
  // 양은 코드로 만든 모자가 아니라 모델 자체가 다르다. 여기서는 옷만 갈아입힌다.
  applyOutfit(me, themeName, 0, false);
  for (let i = 0; i < audience.length; i++) {
    applyOutfit(audience[i], themeName, i % 2, false);
    useAltModel(audience[i], themeName === 'newyear');
  }
}

// ── 테마 ──
$('themeSel').innerHTML = THEME_ORDER
  .map((k) => '<option value="' + k + '">' + THEMES[k].label + '</option>').join('');
$('themeSel').value = themeName;
$('themeSel').onchange = () => {
  themeName = $('themeSel').value;
  theme = getTheme(themeName);
  applySceneTheme(scene, theme);
  applyTheme2();
  $('greet').textContent = theme.greeting;
};

// 테마에 딸린 것을 한자리에서 맞춘다 — 장식 · 복장 · 눈 · 배경음.
// 처음 들어올 때도 똑같이 불러야 한다. 전에는 고르기를 손으로 바꿔야만 불려서,
// 12월에 들어와도 장식이 기본 그대로였다.
function applyTheme2() {
  applyTheme(themeName);
  reskin();
  snow.setVisible(themeName === 'christmas');
  setMusicTheme(themeName);
}
applyTheme2();
$('greet').textContent = theme.greeting;

function claim() {
  // 밖에 있는데 올라가면 공중에 뜬 채로 단상 상태가 되어 아무것도 못 누른다
  if (zone !== 'in') return;
  resumeAudio();
  net.claimPodium(myName, pick.slice());
}
$('claimBtn').onclick = claim;

$('clapBtn').onclick = () => {
  resumeAudio();
  // 서버 왕복을 기다리면 누른 느낌이 늦다. 소리와 모션을 먼저 재생한다.
  playClapBurst(0.55, 7);
  audience.forEach((p) => { if (Math.random() < 0.5) p.excited = 1.2; });
  if (!net.clap('me')) {
    $('toast').textContent = '이미 박수를 보내셨습니다. 한 분당 한 번입니다.';
    $('toast').hidden = false;
    setTimeout(() => { $('toast').hidden = true; }, 2500);
  }
};

$('muteBtn').onclick = () => {
  setMuted(!isMuted());
  const mi = $('muteIcon');
  if (mi) mi.setAttribute('href', isMuted() ? '#i-sound-off' : '#i-sound-on');
  $('muteBtn').setAttribute('aria-label', isMuted() ? '소리 켜기' : '소리 끄기');
  $('muteBtn').title = isMuted() ? '소리 켜기' : '소리 끄기';
};
$('creditsBtn').onclick = () => { $('credits').hidden = false; };
$('creditsClose').onclick = () => { $('credits').hidden = true; };

addEventListener('resize', () => {
  orbit.resize();
  renderer.setSize(innerWidth, innerHeight);
});

// ── 루프 ──
// 잔디밭을 뛰어다니는 까치 옆을 지나면 운다. 까치는 설날 테마에만 나온다.
// 새마다 따로 센다. 가까워지는 순간 한 번만 울고, 멀어졌다 다시 와야 또 운다.
// 들어오는 거리(2.6)보다 나가는 거리(3.3)를 넓게 둔 것은, 새가 제자리에서
// 통통 뛸 때 들어왔다 나갔다로 읽혀 연달아 우는 걸 막기 위해서다.
const CHIRP_IN = 2.6, CHIRP_OUT = 3.3, CHIRP_REST = 2.5;

function birdTick(t) {
  if (onPodium || themeName !== 'newyear') return;
  const list = zone === 'in' ? stage.birds.indoor : stage.birds.outdoor;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.chirpAt === undefined) b.chirpAt = -99;
    const dx = b.g.position.x - me.g.position.x;
    const dz = b.g.position.z - me.g.position.z;
    const dd = dx * dx + dz * dz;
    if (b.chirpIn) {
      if (dd > CHIRP_OUT * CHIRP_OUT) b.chirpIn = false;
      continue;
    }
    if (dd < CHIRP_IN * CHIRP_IN) {
      b.chirpIn = true;
      if (t - b.chirpAt > CHIRP_REST) { b.chirpAt = t; playChirp(); }
    }
  }
}

const clock = new THREE.Clock();
let acc = 0, frames = 0, fps = 0, botTimer = 0;

function tick() {
  const d = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // 1. 내 캐릭터 이동 — 물리 엔진 없이 직접 보간
  if (!onPodium) {
    const dx = moveTo.x - me.g.position.x;
    const dz = moveTo.z - me.g.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) {
      const sp = Math.min(dist, 3.4 * d);
      me.g.position.x += (dx / dist) * sp;
      me.g.position.z += (dz / dist) * sp;
      me.g.rotation.y = Math.atan2(dx, dz);
      me.g.position.y = Math.abs(Math.sin(t * 9)) * 0.045;   // 걸을 때 살짝 들썩
      me.armL.rotation.z =  0.18 + Math.sin(t * 9) * 0.3;
      me.armR.rotation.z = -0.18 - Math.sin(t * 9) * 0.3;
      // 걸음 박자 그대로 다리를 앞뒤로 넘긴다. 들썩임과 박자가 어긋나지 않게 같은 값을 쓴다
      walkTick(me, Math.sin(t * 9));
    } else {
      if (pendingFace !== null) { me.g.rotation.y = pendingFace; pendingFace = null; }
      me.g.position.y = 0;
      me.armL.rotation.z = 0.18;
      me.armR.rotation.z = -0.18;
      walkTick(me, 0);
    }
    // 산사처럼 3인칭으로 바짝 붙는다. 방 전체를 내려다보면 모형처럼 보인다.
    orbit.lookAt(me.g.position.x, 1.05, me.g.position.z - 0.6);
    ring.visible = true;
    ring.position.x = me.g.position.x;
    ring.position.z = me.g.position.z;
  } else {
    ring.visible = false;
    if (awardClock >= 0) {
      awardClock += d;
      if (awardClock > 2.6) awardClock = -1;
    }
    awardTick(me, PODIUM.top, awardClock, t);
  }

  // 2. 관객 박수
  clapTick(audience, t, d);
  updateBirds(d);
  birdTick(t);

  // 3. 꽃가루와 학사모
  confetti.update(d, t);
  snow.update(d, t, me.g.position.x, me.g.position.z);
  if (capToss) capToss.update(d, t);

  // 4. 가짜 접속자들이 알아서 치는 박수
  net.tick(d);
  if (net.state) {
    botTimer -= d;
    if (botTimer <= 0) {
      botTimer = 0.35 + Math.random() * 0.9;
      const id = (Math.random() * 40) | 0;
      if (net.ambientClap(id)) {
        playClap(0.22);
        audience[(Math.random() * audience.length) | 0].excited = 1.1;
      }
    }
    $('timer').textContent = Math.max(0, Math.ceil(net.state.left)) + '초';
  }

  stage.trophy.rotation.y += d * 0.5;
  if (orbit.distWant > orbit.MAX_D) orbit.distWant = orbit.MAX_D;
  orbit.update(d);

  acc += d; frames++;
  if (acc > 0.5) {
    fps = Math.round(frames / acc); acc = 0; frames = 0;
    $('stat').textContent = fps + ' fps · 드로우콜 ' + renderer.info.render.calls +
      ' · 삼각형 ' + renderer.info.render.triangles.toLocaleString() +
      ' · 함께 있는 사람 ' + viewers + '명';
  }

  renderer.render(scene, orbit.cam);
  requestAnimationFrame(tick);
}

drawBoard(stage.boardCanvas, stage.boardTex, '다음 수상자를', '기다리는 중');
initAudio();
setProgress(1, '완료');
// 캐릭터 모델이 다 올라온 뒤에 막을 치운다. 오래 걸리면 그냥 들어간다.
let entered = false;
const enter = () => {
  if (entered) return;
  entered = true;
  setTimeout(() => {
    $('loading').hidden = true;
    $('app').hidden = false;
  }, 200);
};
Promise.all(modelsReady).then(enter, enter);
setTimeout(enter, 6000);
tick();


// ── 초대 링크 ──
// 서버가 없으므로 주소에 전부 담는다. 상 이름은 번호가 아니라 단어로 담는다.
// 번호로 담으면 단어 목록이 바뀔 때 이미 보낸 링크가 다른 상으로 변한다.
function buildLink(from, to, p) {
  const w = wordsOf(p[0], p[1], p[2]);
  const q = new URLSearchParams();
  if (from) q.set('f', from);
  if (to) q.set('t', to);
  q.set('a', w.join('|'));
  // 카톡 미리보기에 받는 사람 이름을 띄우려면 주소마다 og 태그가 달라야 한다.
  // GitHub Pages 는 그걸 못 하니 작은 중계(Cloudflare Worker)를 거친다. 사람은 바로 여기로 되돌아온다.
  return 'https://sisang.leejuhee090.workers.dev/?' + q.toString();
}

function readLink() {
  const q = new URLSearchParams(location.search);
  const a = q.get('a');
  if (!a) return null;
  const part = a.split('|');
  if (part.length < 3) return null;
  return {
    from: (q.get('f') || '').slice(0, 12),
    to: (q.get('t') || '').slice(0, 12),
    award: indicesOf(part[0], part[1], part[2])
  };
}

// 링크 만들기 패널
$('shareBtn').onclick = () => {
  $('shAward').textContent = '“' + compose(pick[0], pick[1], pick[2]) + '”';
  $('share').hidden = false;
  updateLink();
};
$('shClose').onclick = () => { $('share').hidden = true; };
function updateLink() {
  $('shUrl').value = buildLink($('shFrom').value.trim(), $('shTo').value.trim(), pick);
}
['shFrom', 'shTo'].forEach((id) => $(id).addEventListener('input', updateLink));
$('shCopy').onclick = () => {
  $('shUrl').select();
  document.execCommand('copy');
  $('shCopy').textContent = '복사했습니다';
  setTimeout(() => { $('shCopy').textContent = '링크 복사'; }, 1500);
};

// 초대받아 들어온 경우
const invited = readLink();
if (invited) {
  const who = invited.to || '당신';
  const by = invited.from ? invited.from + '님이 ' : '';
  $('inviteLine').textContent = by + who + '님을 시상식에 초대했어요';
  $('inviteAward').textContent = '“' + compose(invited.award[0], invited.award[1], invited.award[2]) + '”';
  $('invite').hidden = false;
  $('inviteGo').onclick = () => {
    $('invite').hidden = true;
    myName = who;
    pick = invited.award.slice();
    $('s1').value = pick[0]; $('s3').value = pick[2]; fillMods(); $('s2').value = pick[1] === NONE ? '' : pick[1];
    syncPreview();
    enterHall();
    // 들어가서 자리를 잡은 뒤에 단상에 올린다. 바로 올리면 걸어가는 모습이 안 보인다.
    inviteTimer = setTimeout(claim, 2600);
  };
}

window.__app = { scene, renderer, orbit, net, audience, confetti, snow, capToss, me, claim, stage };

// 폰트가 늦게 뜨면 글자 폭 측정이 어긋나 현수막이 잘린다. 로딩 후 다시 그린다.
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(function () {
    const st = net.state;
    if (st) { const nm = compose(st.award[0], st.award[1], st.award[2]);
      const h1 = headOf(st.award[0], st.award[1]);
      drawBoard(stage.boardCanvas, stage.boardTex, h1, nm.slice(h1.length + 1)); }
    else drawBoard(stage.boardCanvas, stage.boardTex, '다음 수상자를', '기다리는 중');
  });
}
