import * as THREE from 'three';
import { C, OUTFIT } from '../data/palette.js';
import { mat } from '../core/renderer.js';

// 캐릭터는 1종만 만든다. 테마별 복장은 형상을 다시 만들지 않고
// 미리 다 세워둔 뒤 visible 과 머티리얼만 갈아끼운다.
// 런타임에 지오메트리를 만들거나 버리면 프레임이 튄다.
// 03 디자인 기획서 — 오브젝트 치환표

function box(w, h, d, m, x, y, z, parent, shadow) {
  const n = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  n.position.set(x, y, z);
  n.castShadow = shadow !== false;
  n.receiveShadow = true;
  parent.add(n);
  return n;
}

function cyl(rt, rb, h, seg, m, x, y, z, parent, shadow) {
  const n = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  n.position.set(x, y, z);
  n.castShadow = shadow !== false;
  n.receiveShadow = true;
  parent.add(n);
  return n;
}

function group(y, parent) {
  const n = new THREE.Group();
  if (y) n.position.y = y;
  parent.add(n);
  return n;
}

// 졸업 스톨 — 어깨에 걸치는 조각 2개 + 앞으로 내려오는 띠 2줄.
// 가운데를 비워야 목에서 V 로 갈라져 보인다.
function makeStole(g) {
  const root = new THREE.Group();
  g.add(root);

  const shoulderL = box(0.14, 0.06, 0.28, mat(C.gold), -0.115, 0.805, 0, root);
  const shoulderR = box(0.14, 0.06, 0.28, mat(C.gold),  0.115, 0.805, 0, root);

  // 가운이 아래로 벌어지므로 띠도 같이 눕혀야 밑단이 몸에 파묻히지 않는다
  const bandL = box(0.095, 0.58, 0.035, mat(C.gold), -0.082, 0.535, 0.265, root);
  const bandR = box(0.095, 0.58, 0.035, mat(C.gold),  0.082, 0.535, 0.265, root);
  bandL.rotation.x = -0.145;
  bandR.rotation.x = -0.145;

  return { root: root, parts: [shoulderL, shoulderR, bandL, bandR] };
}

// 동정 + 고름 — 저고리 앞섶에 V 로 겹치는 흰 깃과 아래로 내려오는 매듭
function makeDongjeong(g) {
  const root = new THREE.Group();
  g.add(root);

  const lapelL = box(0.055, 0.19, 0.04, mat(C.ivory), -0.055, 0.78, 0.245, root);
  const lapelR = box(0.055, 0.19, 0.04, mat(C.ivory),  0.055, 0.78, 0.245, root);
  lapelL.rotation.z = -0.45;
  lapelR.rotation.z =  0.45;

  const knot = box(0.085, 0.055, 0.04, mat(C.gold), 0, 0.62, 0.285, root);
  const tail = box(0.045, 0.16, 0.035, mat(C.gold), 0, 0.50, 0.315, root);

  return { root: root, white: [lapelL, lapelR], ribbon: [knot, tail] };
}

// 학사모 — 작은 크라운 + 넓은 판. 판이 머리 꼭대기보다 위에 있어야 모자로 읽힌다.
function makeMortarboard(g) {
  const root = new THREE.Group();
  g.add(root);

  const crown = box(0.2, 0.14, 0.2, mat(C.black), 0, 1.3, 0, root, false);
  const plate = box(0.54, 0.045, 0.54, mat(C.black), 0, 1.38, 0, root);
  const tassel = box(0.04, 0.26, 0.04, mat(C.black), 0.25, 1.26, 0, root, false);

  return { root: root, shell: [crown, plate], tassel: tassel };
}

// 복건 — 네모난 검정 모자에 뒤로 늘어지는 천
function makeHanbokHat(g) {
  const root = new THREE.Group();
  g.add(root);

  const crown = box(0.36, 0.16, 0.36, mat(C.black), 0, 1.345, 0, root);
  const top = box(0.24, 0.08, 0.24, mat(C.black), 0, 1.455, 0, root);
  const flap = box(0.26, 0.3, 0.055, mat(C.black), 0, 1.18, -0.245, root);
  const cord = box(0.035, 0.17, 0.035, mat(C.black), 0.185, 1.26, 0, root, false);

  return { root: root, shell: [crown, top, flap], tassel: cord };
}

// 양머리 후드 — 2026 양의 해. 둥근 흰 후드에 작은 말린 뿔과 늘어진 귀.
// 구 하나를 phi 로 잘라 앞을 열어두면 얼굴이 그 틈으로 보인다.
// 양 모자 — 학사모 자리에 얹는다.
// 재본 값(캐릭터 기준): 머리 1.05~1.30 폭 0.63 · 학사모 1.20~1.30 폭 0.72 · 눈 1.18.
//
// 머리를 통째로 감싸면 모자가 너무 커져 얼굴이 묻힌다.
// 학사모가 있던 자리(1.20~1.30)를 조금 파고들어 그 위에 얹는 쪽이 자연스럽다.
// 아래끝을 1.20 에 두는 것이 핵심 — 눈(1.18)보다 위라 얼굴을 안 가린다.
const HOOD_R = 0.36;        // 반지름 — 밑동 폭 0.72, 학사모와 같다
const HOOD_Y = 1.22;        // 중심 높이 — 학사모 안쪽
const HOOD_DEEP = 1.62;     // 아래로 내려오는 각. 여기가 1.20 — 학사모 밑동
const HOOD_SMALL = 0.8;     // 코드로 만든 몸은 머리가 작다. 그때만 줄인다

// 매끈한 공 하나면 헬멧으로 보인다. 니트는 울퉁불퉁해야 니트다.
// 작은 털뭉치를 표면에 흩뿌리고, 밑단에 뜨개 코를 두르고, 꼭대기에 방울을 단다.
// 뭉치와 코는 수가 많으므로 인스턴스로 묶는다 — 사람이 열일곱이라 그리기 호출이 늘면 안 된다.
const PUFF = new THREE.SphereGeometry(1, 6, 5);
const KNIT_RINGS = [[0.38, 6], [0.76, 9], [1.12, 11], [1.45, 12]];
const KNIT_RIB = 16;

// 같은 자리에 늘 같은 크기가 나오게 하는 작은 해시. 매번 달라지면 깜빡인다
function wobble(i) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function knitPieces(root, cy, cz) {
  const items = [];
  for (let r = 0; r < KNIT_RINGS.length; r++) {
    const th = KNIT_RINGS[r][0];
    const cnt = KNIT_RINGS[r][1];
    for (let k = 0; k < cnt; k++) {
      const ph = (k / cnt) * Math.PI * 2 + r * 0.4;
      const rr = HOOD_R * (0.97 + wobble(r * 31 + k) * 0.08);
      const sc = 0.085 + wobble(r * 57 + k * 7) * 0.05;
      items.push([
        Math.sin(th) * Math.cos(ph) * rr,
        cy + Math.cos(th) * rr,
        cz + Math.sin(th) * Math.sin(ph) * rr,
        sc
      ]);
    }
  }
  const im = new THREE.InstancedMesh(PUFF, mat(C.ivory), items.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pv = new THREE.Vector3();
  const sv = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < items.length; i++) {
    pv.set(items[i][0], items[i][1], items[i][2]);
    sv.setScalar(items[i][3]);
    m4.compose(pv, q, sv);
    im.setMatrixAt(i, m4);
    // 흰색 두 가지를 섞어야 결이 보인다. 한 가지면 다시 매끈해 보인다
    col.setHex(i % 2 ? 0xF7F1E2 : 0xE9DECA);
    im.setColorAt(i, col);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true;
  root.add(im);

  // 밑단 뜨개 코 — 높낮이를 번갈아 두면 짜인 것처럼 보인다
  const rim = [];
  const ry = cy + Math.cos(HOOD_DEEP) * HOOD_R;
  const rr = Math.sin(HOOD_DEEP) * HOOD_R;
  for (let k = 0; k < KNIT_RIB; k++) {
    const ph = (k / KNIT_RIB) * Math.PI * 2;
    rim.push([Math.cos(ph) * rr, ry + (k % 2 ? 0.012 : -0.012), cz + Math.sin(ph) * rr, ph]);
  }
  const rb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xF2E9D6), rim.length);
  for (let i = 0; i < rim.length; i++) {
    pv.set(rim[i][0], rim[i][1], rim[i][2]);
    q.setFromEuler(new THREE.Euler(0, -rim[i][3], 0));
    sv.set(0.085, 0.13, 0.075);
    m4.compose(pv, q, sv);
    rb.setMatrixAt(i, m4);
  }
  rb.instanceMatrix.needsUpdate = true;
  rb.castShadow = true;
  root.add(rb);

  return [im, rb];
}

function makeSheepHood(g) {
  const root = new THREE.Group();
  g.add(root);

  // 속 껍데기 — 털뭉치 사이로 머리가 비치지 않게 받쳐 준다
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(HOOD_R * 0.96, 14, 8, 0, Math.PI * 2, 0, HOOD_DEEP),
    mat(C.ivory)
  );
  dome.position.set(0, HOOD_Y, -0.015);
  dome.castShadow = true;
  dome.receiveShadow = true;
  root.add(dome);

  const knit = knitPieces(root, HOOD_Y, -0.015);

  // 꼭대기 방울
  const pom = new THREE.Mesh(PUFF, mat(0xF7F1E2));
  pom.position.set(0, HOOD_Y + HOOD_R + 0.06, -0.015);
  pom.scale.setScalar(0.13);
  pom.castShadow = true;
  root.add(pom);

  // 귀는 피부색으로 빼야 흰 털에서 떨어져 보인다
  const earL = box(0.09, 0.22, 0.11, mat(C.skin), -0.38, 1.19, -0.01, root);
  const earR = box(0.09, 0.22, 0.11, mat(C.skin),  0.38, 1.19, -0.01, root);
  earL.rotation.z = -0.55;
  earR.rotation.z =  0.55;

  // 뿔 — 작은 원기둥 2개를 그룹째 꺾어 말린 느낌만 낸다
  const horns = [];
  for (const sd of [-1, 1]) {
    const base = new THREE.Group();
    base.position.set(sd * 0.26, 1.42, -0.06);
    base.rotation.z = -sd * 0.6;
    base.rotation.x = 0.25;
    root.add(base);

    horns.push(cyl(0.05, 0.072, 0.11, 6, mat(C.black), 0, 0.055, 0, base));

    const curl = group(0.11, base);
    curl.rotation.z = -sd * 0.85;
    curl.rotation.x = -0.35;
    horns.push(cyl(0.032, 0.052, 0.095, 6, mat(C.black), 0, 0.048, 0, curl));
  }

  const cord = box(0.045, 0.18, 0.045, mat(C.black), 0, 1.12, -0.33, root, false);

  return {
    root: root,
    shell: [dome, pom].concat(knit),
    ears: [earL, earR],
    horns: horns,
    tassel: cord
  };
}

// 모델 머리에 맞춰 만들었다. 모델을 못 받아 코드 몸이 보일 때만 줄여 끼운다.
function fitHood(ch) {
  const h = ch.parts && ch.parts.sheepHood;
  if (!h) return;
  const big = !!(ch.model || ch.frames);
  h.scale.setScalar(big ? 1 : HOOD_SMALL);
  h.position.y = big ? 0 : (1.16 - HOOD_Y * HOOD_SMALL);
}

export function makeCharacter(goldTassel, opts) {
  const o = opts || {};
  const g = new THREE.Group();

  // 몸통 — 기본/겨울은 가운, 한복은 이게 치마 역할을 한다
  const body = cyl(0.2, 0.34, 0.84, 14, mat(C.black), 0, 0.42, 0, g);

  const collar = box(0.34, 0.07, 0.3, mat(C.ivory), 0, 0.86, 0, g, false);

  // 저고리 — 몸통보다 굵은 짧은 통. 깃이 보이도록 목 아래에서 끝낸다.
  const jacket = cyl(0.225, 0.3, 0.35, 14, mat(C.black), 0, 0.67, 0, g);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), mat(C.skin));
  head.position.y = 1.12;
  head.castShadow = true;
  g.add(head);

  box(0.052, 0.052, 0.052, mat(C.black), -0.09, 1.16, 0.21, g, false);
  box(0.052, 0.052, 0.052, mat(C.black),  0.09, 1.16, 0.21, g, false);

  const stole = makeStole(g);
  const dongjeong = makeDongjeong(g);
  const cap = makeMortarboard(g);
  const hat = makeHanbokHat(g);
  const hood = makeSheepHood(g);

  // 어깨 피벗 — 본이 없으므로 빈 그룹을 끼워 어깨에서 돌린다.
  // 이게 없으면 팔이 팔 중심으로 돌아 몸통을 뚫는다.
  const arms = [];
  const sleeves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.33, 0.8, 0.1);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.32, 4, 8), mat(C.black));
    arm.position.y = -0.21;
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), mat(C.skin));
    hand.position.y = -0.42;
    pivot.add(hand);

    g.add(pivot);
    arms.push(pivot);
    sleeves.push(arm);
  }

  const ch = {
    g: g,
    armL: arms[0],
    armR: arms[1],
    tassel: cap.tassel,
    excited: 0,
    phase: Math.random() * 6.28,
    goldTassel: !!goldTassel,
    theme: 'default',
    variant: 0,
    sheep: false,
    parts: {
      body: body,
      collar: collar,
      head: head,
      jacket: jacket,
      armMeshL: sleeves[0],
      armMeshR: sleeves[1],
      stole: stole.root,
      stolePieces: stole.parts,
      dongjeong: dongjeong.root,
      dongjeongWhite: dongjeong.white,
      dongjeongRibbon: dongjeong.ribbon,
      cap: cap.root,
      capShell: cap.shell,
      capTassel: cap.tassel,
      hat: hat.root,
      hatShell: hat.shell,
      hatTassel: hat.tassel,
      sheepHood: hood.root,
      sheepShell: hood.shell,
      sheepEars: hood.ears,
      sheepHorns: hood.horns,
      sheepTassel: hood.tassel
    }
  };

  applyOutfit(ch, o.theme || 'default', o.variant || 0, !!o.sheep);
  return ch;
}

function paint(list, color) {
  const m = mat(color);
  for (let i = 0; i < list.length; i++) list[i].material = m;
}

// 테마가 바뀌면 이걸 부른다. 장면을 다시 세우지 않고 색과 visible 만 바꾼다.
export function applyOutfit(ch, themeName, variant, sheep) {
  const o = OUTFIT[themeName] || OUTFIT.default;
  const p = ch.parts;
  const v = variant ? 1 : 0;

  // 한복 테마만 OUTFIT 에 skirt/gown2 가 있다. 나머지 두 테마엔 그 키가 없다.
  const hanbok = o.skirt !== undefined && o.gown2 !== undefined;
  const hooded = hanbok && !!sheep;

  const jacketColor = (v && o.gown2) ? o.gown2 : o.gown;
  const sleeveColor = hanbok ? jacketColor : o.gown;

  p.body.material = mat(hanbok ? o.skirt : o.gown);
  p.jacket.material = mat(jacketColor);
  p.armMeshL.material = mat(sleeveColor);
  p.armMeshR.material = mat(sleeveColor);
  // variant 1 은 깃을 스톨 색으로 바꿔 같은 가운을 두 벌로 가른다
  p.collar.material = mat((!hanbok && v) ? o.stole : o.inner);

  paint(p.stolePieces, o.stole);
  paint(p.dongjeongWhite, o.stole);
  paint(p.dongjeongRibbon, o.tassel);
  paint(p.capShell, o.cap);
  paint(p.hatShell, o.cap);
  paint(p.sheepShell, o.inner);
  paint(p.sheepEars, C.skin);
  paint(p.sheepHorns, o.cap);

  p.stole.visible = !hanbok;
  p.jacket.visible = hanbok;
  p.dongjeong.visible = hanbok;
  p.cap.visible = !hanbok;
  p.hat.visible = hanbok && !hooded;
  p.sheepHood.visible = hooded;
  if (hooded) fitHood(ch);

  // 금색은 화면당 한 곳. 수상자만 금 태슬, 테마 태슬이 금색이면 관객은 소프트 블랙.
  const tasselColor = ch.goldTassel ? C.gold : (o.tassel === C.gold ? C.black : o.tassel);
  paint([p.capTassel, p.hatTassel, p.sheepTassel], tasselColor);

  // main.js 가 ch.tassel.material 에 대입하므로 항상 보이는 쪽을 가리켜야 한다
  ch.tassel.rotation.z = 0;
  ch.tassel = hooded ? p.sheepTassel : (hanbok ? p.hatTassel : p.capTassel);

  ch.theme = OUTFIT[themeName] ? themeName : 'default';
  ch.variant = v;
  ch.sheep = hooded;
  hideCodeBody(ch);
  return ch;
}

// ── 관객 박수 ──
// 전부 똑같이 치면 기계처럼 보인다. 위상과 속도를 어긋나게 하는 것이 핵심이다.
//
// 사인파로 z 만 흔들면 두 가지가 어색하다.
//  1) 팔이 옆으로만 왕복해서 손이 몸 앞에서 만나지 않는다. 어깨를 앞으로 들어야
//     손이 가슴 앞으로 온다
//  2) 모을 때와 벌릴 때 속도가 같아 부딪히는 순간이 없다. 실제 박수는 빠르게 모아서
//     멈췄다가 천천히 벌어진다
// 그래서 한 박자를 구간으로 나눈 곡선을 쓴다.
// 뼈 각도 — 손 사이 거리를 재서 맞춘 값이다. 모델을 바꾸면 다시 재야 한다.
// 손을 얼굴 앞에서 좌우로 부채질한다. 월드 수직축 기준 각도이고
// 손 사이 거리를 재서 맞춘 값이다(손 지름 0.17 에서 맞닿는다).
// 어깨를 축으로 좌우로만 부채질한다(넥카라·소매가 같이 움직이는 쪽).
// 손 사이 거리를 재서 맞춘 값이고 손 높이는 0.77 로 고정된다.
//   각 0    → 손 사이 0.341
//   각 0.42 → 손 사이 0.10 (손이 맞닿음)
const BONE_OPEN = 0;
const BONE_OPEN_HOT = -0.12;
const BONE_CLOSE = 0.42;
const BONE_CLOSE_HOT = 0.5;
const _dq = new THREE.Quaternion();

// ── 손만 돌리는 박수 ──
// 자세 파일을 바꿔 끼우면 추출마다 몸·모자 크기가 달라 장이 바뀔 때 몸이 흔들린다.
// 그래서 한 장만 쓰고 손목에서 손끝까지만 돌린다. 몸·모자는 손대지 않는다.
// 기준 각도를 한 번만 구워 모프로 얹고, 각도는 영향값으로만 조절한다.
// 다시 구우면 three 가 처음 구운 것을 계속 쓰므로 굽기는 한 번뿐이다.
const HAND_Z0 = 0.13, HAND_Z1 = 0.24, HAND_YLO = 0.42, HAND_YHI = 0.63;
const HAND_XR = 0.17, HAND_YMID = 0.515;
const HAND_REF = 0.6;
const HAND_OPEN = 0.12, HAND_CLOSE = 0.34;
const HAND_OPEN_HOT = 0.17, HAND_CLOSE_HOT = 0.44;

function sstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function bakeHandClap(src) {
  src.updateMatrixWorld(true);
  const meshes = [];
  src.traverse(function (o) { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return;

  // 키 1 로 맞춘 좌표계 — 기준값을 모델 크기와 상관없이 쓴다
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  meshes.forEach(function (m) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
    }
  });
  const size = new THREE.Vector3();
  const ctr = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(ctr);
  const S = 1 / (size.y || 1);
  const toN = function (p) { p.set((p.x - ctr.x) * S, (p.y - box.min.y) * S, (p.z - ctr.z) * S); return p; };
  const fromN = function (p) { p.set(p.x / S + ctr.x, p.y / S + box.min.y, p.z / S + ctr.z); return p; };

  // 손 좌우 중심 — 맨 앞으로 나온 정점들을 둘로 가른다
  const front = [];
  meshes.forEach(function (m) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      toN(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
      if (v.z > HAND_Z1 - 0.02 && v.y > HAND_YLO && v.y < HAND_YHI) front.push(v.x);
    }
  });
  if (!front.length) return;
  const mid = (Math.min.apply(null, front) + Math.max.apply(null, front)) / 2;
  let sl = 0, nl = 0, sr = 0, nr = 0;
  front.forEach(function (x) { if (x < mid) { sl += x; nl++; } else { sr += x; nr++; } });
  const cxL = nl ? sl / nl : mid;
  const cxR = nr ? sr / nr : mid;

  // 손목에서 손끝으로 갈수록 1 에 가까워지는 가중치. 경계가 없어 찢어지지 않는다
  meshes.forEach(function (m) {
    const p = m.geometry.attributes.position;
    m.geometry.userData.handBase = p.array.slice();
    const w = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      toN(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
      if (v.y < HAND_YLO || v.y > HAND_YHI) continue;
      const cx = v.x < mid ? cxL : cxR;
      const ww = sstep(HAND_Z0, HAND_Z1, v.z)
        * (1 - sstep(HAND_XR * 0.6, HAND_XR, Math.abs(v.x - cx)))
        * (1 - sstep(0.07, 0.11, Math.abs(v.y - HAND_YMID)));
      if (ww > 0.001) w[i] = ww;
    }
    m.userData.handW = w;
  });

  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pv = new THREE.Vector3();
  function bake(angle) {
    meshes.forEach(function (m) {
      const pos = m.geometry.attributes.position;
      const base = m.geometry.userData.handBase;
      const w = m.userData.handW;
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        if (!w[i]) { pos.setXYZ(i, base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); continue; }
        toN(v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).applyMatrix4(m.matrixWorld));
        const left = v.x < mid;
        pv.set(left ? cxL : cxR, v.y, HAND_Z0);
        q.setFromAxisAngle(up, (left ? 1 : -1) * angle * w[i]);
        v.sub(pv).applyQuaternion(q).add(pv);
        fromN(v).applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
  }

  bake(0);   // 이 모델은 법선이 없다. 한 번 돌려 법선부터 만든다
  const rest = meshes.map(function (m) { return m.geometry.userData.handBase.slice(); });
  const restN = meshes.map(function (m) { return m.geometry.attributes.normal.array.slice(); });
  bake(HAND_REF);
  meshes.forEach(function (m, k) {
    const pp = m.geometry.attributes.position.array;
    const nn = m.geometry.attributes.normal.array;
    const dp = new Float32Array(pp.length);
    const dn = new Float32Array(nn.length);
    for (let i = 0; i < pp.length; i++) dp[i] = pp[i] - rest[k][i];
    for (let i = 0; i < nn.length; i++) dn[i] = nn[i] - restN[k][i];
    m.geometry.setAttribute('position', new THREE.BufferAttribute(rest[k], 3));
    m.geometry.setAttribute('normal', new THREE.BufferAttribute(restN[k], 3));
    m.geometry.morphAttributes.position = [new THREE.BufferAttribute(dp, 3)];
    m.geometry.morphAttributes.normal = [new THREE.BufferAttribute(dn, 3)];
    m.geometry.morphTargetsRelative = true;
    m.updateMorphTargets();
  });
}

const CLAP_HIT = 0.4;
const CLAP_HOLD = 0.08;

// 0 = 벌림 · 1 = 붙음
function clapCurve(c) {
  if (c < CLAP_HIT) {
    const k = c / CLAP_HIT;
    return k * k;
  }
  if (c < CLAP_HIT + CLAP_HOLD) return 1;
  const k = (c - CLAP_HIT - CLAP_HOLD) / (1 - CLAP_HIT - CLAP_HOLD);
  return Math.pow(1 - k, 3);
}

export function clapTick(people, t, d) {
  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    if (p.clapRate === undefined) {
      p.clapRate = 1.9 + (i % 5) * 0.14;
      p.clapAt = p.phase / 6.283;
    }

    const hot = p.excited > 0;
    if (hot) p.excited = Math.max(0, p.excited - d);

    p.clapAt = (p.clapAt + d * p.clapRate * (hot ? 1.55 : 1)) % 1;
    const k = clapCurve(p.clapAt);

    // 이 뼈대는 z 를 키울수록 팔이 안으로 모인다. 벌린 쪽이 작은 각이다
    const lift = hot ? 1.5 : 1.25;
    const apart = hot ? 0.2 : 0.34;
    const meet = hot ? 0.635 : 0.615;
    const swing = apart + (meet - apart) * k;

    if (p.handMeshes) {
      // 손만 돌리는 방식. 각도를 모프 영향값으로 바꾼다(음수면 벌어진다).
      const o = hot ? HAND_OPEN_HOT : HAND_OPEN;
      const c = hot ? HAND_CLOSE_HOT : HAND_CLOSE;
      const inf = (-o + (c + o) * k) / HAND_REF;
      for (let j = 0; j < p.handMeshes.length; j++) {
        p.handMeshes[j].morphTargetInfluences[0] = inf;
      }
    } else if (p.frames) {
      // 박자(0 벌림 ~ 1 붙음)를 자세 수로 나눈다. 두 장이든 세 장이든 그대로 돈다.
      const n = p.frames.length;
      showFrame(p, Math.min(n - 1, (k * n) | 0));
    } else if (!p.model) {
      p.armL.rotation.x = -lift;
      p.armR.rotation.x = -lift;
      p.armL.rotation.z = swing;
      p.armR.rotation.z = -swing;
    } else if (p.boneL && p.boneR) {
      // 손을 모을수록 각도가 커진다. 벌림/모음 값은 손 사이 거리를 재서 정한다.
      const o = hot ? BONE_OPEN_HOT : BONE_OPEN;
      const ang = o + ((hot ? BONE_CLOSE_HOT : BONE_CLOSE) - o) * k;
      _dq.setFromAxisAngle(p.fanL, ang);
      p.boneL.quaternion.copy(p.restL).premultiply(_dq);
      _dq.setFromAxisAngle(p.fanR, -ang);
      p.boneR.quaternion.copy(p.restR).premultiply(_dq);
    }

    const hit = k > 0.92 ? (k - 0.92) / 0.08 : 0;
    const bob = p.model ? (hot ? 0.045 : 0.022) : (hot ? 0.03 : 0);
    p.g.position.y = hit * bob;
  }
}

// ── 수상자 으쓱 + 손 흔들기 ──
// 0.00 으쓱 / 0.15 내려오기 / 0.70 손 흔들기 3회 / 2.20 복귀
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function awardTick(ch, baseY, aw, t) {
  let up = 0;
  let armR = 0.2;

  if (aw >= 0) {
    if (aw < 0.15) up = ease(aw / 0.15) * 0.08;
    else if (aw < 0.40) up = (1 - ease((aw - 0.15) / 0.25)) * 0.08;

    if (aw > 0.70 && aw < 2.20) {
      const k = Math.min(1, (aw - 0.70) / 0.18) * Math.min(1, (2.20 - aw) / 0.3);
      armR = 0.2 + k * (1.3 + Math.sin((aw - 0.70) * 9) * 0.45);
    }
  }

  ch.g.position.y = baseY + up;
  ch.armR.rotation.z = -armR;
  ch.armL.rotation.z = 0.2;
  ch.tassel.rotation.z = Math.sin(t * 2.1) * 0.12;
}


// ── 만든 모델로 갈아끼우기 ──
// 모델은 통짜 메시라 팔만 따로 돌릴 수 없다. 코드로 만든 몸은 숨기고 모델을 얹되,
// 어깨 피벗은 그대로 둔다(숨겨진 채 돌아가도 화면에는 영향이 없다).
// 여러 자세를 다 넣어 두고 한 번에 하나만 보여 준다.
// 박수 박자나 걸음 박자에 맞춰 바꾸면 움직이는 것처럼 보인다.
// 뼈대가 없어도 되고, 자세가 통짜로 바뀌어 찢어질 일이 없다.
// 모델을 쓰는 캐릭터는 코드로 만든 몸이 보이면 안 된다.
// applyOutfit 이 visible 을 다시 켜므로 옷을 갈아입힐 때마다 다시 숨겨야 한다.
function hideCodeBody(ch) {
  if (!ch.model && !ch.frames) return;
  const keep = ch.frames || [ch.model];
  for (let i = 0; i < ch.g.children.length; i++) {
    const kid = ch.g.children[i];
    if (keep.indexOf(kid) === -1) kid.visible = false;
  }
}

export function awaitModel(ch) {
  ch.pendingModel = true;
  ch.g.visible = false;
}

export function cancelModel(ch) {
  ch.pendingModel = false;
  ch.g.visible = true;
}

function modelArrived(ch) {
  ch.pendingModel = false;
  ch.g.visible = true;
}

export function useFrames(ch, list) {
  const models = list.filter(Boolean);
  if (!models.length) return;
  models.forEach(function (m, i) { m.visible = (i === 0); ch.g.add(m); });
  ch.frames = models;
  hideCodeBody(ch);
  modelArrived(ch);
  ch.frame = 0;
  ch.model = models[0];
}

export function showFrame(ch, i) {
  if (!ch.frames || ch.frames.length < 2) return;
  const n = i < 0 ? 0 : (i >= ch.frames.length ? ch.frames.length - 1 : i | 0);
  if (n === ch.frame) return;
  ch.frames[ch.frame].visible = false;
  ch.frames[n].visible = true;
  ch.frame = n;
  ch.model = ch.frames[n];
}

export function useHandsClap(ch, model) {
  useModel(ch, model);
  const ms = [];
  model.traverse(function (o) { if (o.isMesh && o.morphTargetInfluences) ms.push(o); });
  ch.handMeshes = ms.length ? ms : null;
}

// 설날에는 양 모자를 쓴 모델로 갈아낀다. 모자를 덧씌우지 않고 모델 자체를 바꾼다.
// 둘 다 미리 얹어 두고 보이는 것만 바꾼다 — 테마를 오갈 때마다 다시 받으면 끊긴다.
export function addAltModel(ch, model) {
  ch.baseModel = ch.model;
  ch.baseHands = ch.handMeshes;
  model.visible = false;
  ch.g.add(model);
  const ms = [];
  model.traverse(function (o) {
    if (o.isMesh && o.morphTargetInfluences && o.morphTargetInfluences.length) ms.push(o);
  });
  ch.altModel = model;
  ch.altHands = ms.length ? ms : null;
}

export function useAltModel(ch, on) {
  if (!ch.altModel || !ch.baseModel) return;
  ch.altModel.visible = !!on;
  ch.baseModel.visible = !on;
  ch.model = on ? ch.altModel : ch.baseModel;
  ch.handMeshes = on ? ch.altHands : ch.baseHands;
}

export function useModel(ch, model) {
  ch.g.add(model);
  ch.model = model;
  hideCodeBody(ch);
  modelArrived(ch);
  // 뼈대가 들어 있는 모델이면 팔 뼈를 찾아 둔다. 없으면 몸 들썩임만 남는다.
  ch.boneL = model.getObjectByName('armL') || null;
  ch.boneR = model.getObjectByName('armR') || null;
  // three.js 기본 순서(XYZ)는 좌우(z)를 먼저 적용해서 팔이 옆으로 벌어진 뒤 앞으로 올라간다.
  // ZYX 로 두면 앞으로 먼저 올린(x) 다음 얼굴 앞에서 좌우로 부채꼴로 움직인다(z).
  // 뼈의 로컬 축은 모델마다 비스듬하다. 축을 골라 쓰지 말고
  // 월드 수직축을 뼈 부모 공간으로 옮겨서 그 축으로만 돌린다. 그래야 좌우 부채꼴이 된다.
  const up = new THREE.Vector3(0, 1, 0);
  const inv = new THREE.Quaternion();
  for (const side of ['L', 'R']) {
    const b = side === 'L' ? ch.boneL : ch.boneR;
    if (!b) continue;
    b.updateWorldMatrix(true, false);
    if (b.parent) b.parent.getWorldQuaternion(inv).invert(); else inv.identity();
    ch['fan' + side] = up.clone().applyQuaternion(inv).normalize();
    ch['rest' + side] = b.quaternion.clone();
  }
}

// ── 걷기 — 모델 한 장에서 다리와 팔만 ──
// 걷기 자세를 따로 뽑으면 추출마다 몸통 폭이 달라져(0.65 / 0.57 / 0.43) 걸을 때 몸이 커졌다 작아졌다 한다.
// 게다가 뽑힌 두 장이 둘 다 오른다리가 앞이라 다리가 아예 안 바뀌었다.
// 그래서 서있는 모델 하나만 쓰고 다리와 팔을 코드로 돌린다.
// 모프 영향값이 음수도 되므로, 한 번 구운 자세 하나로 양쪽 걸음이 다 나온다.
const WALK_LEG_FULL = 0.12, WALK_LEG_TOP = 0.20, WALK_LEG_PIVOT = 0.23;
const WALK_ARM_LO = 0.56, WALK_ARM_HI = 0.70, WALK_ARM_TOP = 0.80;
const WALK_ARM_XIN = 0.17, WALK_ARM_XOUT = 0.23;
const WALK_REF = 0.5;
const WALK_LEG = 0.3;
const WALK_ARM = 0.22;

export function bakeWalk(src) {
  src.updateMatrixWorld(true);
  const meshes = [];
  src.traverse(function (o) { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return;

  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  meshes.forEach(function (m) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
    }
  });
  const size = new THREE.Vector3();
  const ctr = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(ctr);
  const S = 1 / (size.y || 1);
  const toN = function (p) { p.set((p.x - ctr.x) * S, (p.y - box.min.y) * S, (p.z - ctr.z) * S); return p; };
  const fromN = function (p) { p.set(p.x / S + ctr.x, p.y / S + box.min.y, p.z / S + ctr.z); return p; };

  // 다리는 아래로 갈수록 1, 팔은 옆으로 갈수록 1. 경계가 없어 찢어지지 않는다
  meshes.forEach(function (m) {
    const p = m.geometry.attributes.position;
    m.geometry.userData.walkBase = p.array.slice();
    const wl = new Float32Array(p.count);
    const wa = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      toN(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
      const l = 1 - sstep(WALK_LEG_FULL, WALK_LEG_TOP, v.y);
      if (l > 0.001) wl[i] = l;
      const a = sstep(WALK_ARM_XIN, WALK_ARM_XOUT, Math.abs(v.x))
        * sstep(WALK_ARM_LO - 0.05, WALK_ARM_LO + 0.03, v.y)
        * (1 - sstep(WALK_ARM_HI, WALK_ARM_TOP, v.y));
      if (a > 0.001) wa[i] = a;
    }
    m.userData.walkWL = wl;
    m.userData.walkWA = wa;
  });

  const q = new THREE.Quaternion();
  const ax = new THREE.Vector3(1, 0, 0);
  const pv = new THREE.Vector3();
  // 다리와 팔을 따로 굽는다. 합쳐 구우면 나중에 팔 크기만 못 바꾼다
  function bake(angle, which) {
    meshes.forEach(function (m) {
      const pos = m.geometry.attributes.position;
      const base = m.geometry.userData.walkBase;
      const w = which === 'leg' ? m.userData.walkWL : m.userData.walkWA;
      const pivY = which === 'leg' ? WALK_LEG_PIVOT : WALK_ARM_TOP;
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        if (!w[i]) { pos.setXYZ(i, base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); continue; }
        toN(v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).applyMatrix4(m.matrixWorld));
        // 오른다리가 앞이면 왼팔이 앞이다. 같이 나가면 사람이 아니다
        const right = v.x >= 0;
        const dir = which === 'leg' ? (right ? -1 : 1) : (right ? 1 : -1);
        pv.set(0, pivY, 0);
        q.setFromAxisAngle(ax, dir * angle * w[i]);
        v.sub(pv).applyQuaternion(q).add(pv);
        fromN(v).applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
  }

  bake(0, 'leg');   // 법선이 없는 모델이라 한 번 돌려 만들어 둔다
  const rest = meshes.map(function (m) { return m.geometry.userData.walkBase.slice(); });
  const restN = meshes.map(function (m) { return m.geometry.attributes.normal.array.slice(); });
  function grab() {
    return meshes.map(function (m, k) {
      const pp = m.geometry.attributes.position.array;
      const nn = m.geometry.attributes.normal.array;
      const dp = new Float32Array(pp.length);
      const dn = new Float32Array(nn.length);
      for (let i = 0; i < pp.length; i++) dp[i] = pp[i] - rest[k][i];
      for (let i = 0; i < nn.length; i++) dn[i] = nn[i] - restN[k][i];
      return [dp, dn];
    });
  }
  bake(WALK_REF, 'leg');
  const legD = grab();
  bake(WALK_REF, 'arm');
  const armD = grab();
  meshes.forEach(function (m, k) {
    m.geometry.setAttribute('position', new THREE.BufferAttribute(rest[k], 3));
    m.geometry.setAttribute('normal', new THREE.BufferAttribute(restN[k], 3));
    m.geometry.morphAttributes.position = [
      new THREE.BufferAttribute(legD[k][0], 3), new THREE.BufferAttribute(armD[k][0], 3)];
    m.geometry.morphAttributes.normal = [
      new THREE.BufferAttribute(legD[k][1], 3), new THREE.BufferAttribute(armD[k][1], 3)];
    m.geometry.morphTargetsRelative = true;
    m.updateMorphTargets();
  });
}

export function useWalk(ch, model) {
  useModel(ch, model);
  const ms = [];
  model.traverse(function (o) {
    if (o.isMesh && o.morphTargetInfluences && o.morphTargetInfluences.length > 1) ms.push(o);
  });
  ch.walkMeshes = ms.length ? ms : null;
}

// s 는 -1(한쪽 다리 앞) ~ 1(반대쪽 다리 앞). 0 이면 선 자세다.
export function walkTick(ch, s) {
  if (ch.walkMeshes) {
    for (let i = 0; i < ch.walkMeshes.length; i++) {
      const inf = ch.walkMeshes[i].morphTargetInfluences;
      inf[0] = (WALK_LEG / WALK_REF) * s;
      inf[1] = (WALK_ARM / WALK_REF) * s;
    }
    return;
  }
  if (ch.frames) showFrame(ch, s === 0 ? 0 : (s > 0 ? 1 : 2));
}
