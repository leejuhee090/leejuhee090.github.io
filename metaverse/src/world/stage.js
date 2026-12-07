import * as THREE from 'three';
import { C, ENV, CARPET, CURTAIN, CURTAIN_FOLD, NAVY_LIT, XMAS, OBANG, OBANG_ORDER } from '../data/palette.js';
import { mat } from '../core/renderer.js';

// 잔디밭 야외 시상식.
// 두 구역은 그대로 둔다 — 잔디 진입로(실외) → 시상식장(indoor). 다만 건물이 아니다.
// 천장·좌우 벽·뒤쪽 벽을 모두 없앴다. 3인칭 카메라가 플레이어 뒤 4.6~7m 에 앉고
// yaw 제한이 없어서, 걷는 영역을 둘러싼 구조물은 전부 시야를 막는다.
//
// 카메라 통로 규칙 — indoor 에서 지키는 선:
//   · 키 큰 것은 z <= -0.2 (무대, 항상 플레이어 앞) 또는 |x| >= 15 · z >= 24 (먼 잔디)
//   · 걷는 영역(z 3.0~13.4, x ±5.5) 안에는 0.6 보다 높은 것을 두지 않는다
//   · 의자는 1.0 로, 카메라 최저 눈높이(약 1.45) 아래

const STAGE_TOP = 0.56;                      // 무대 상판 Y. 무대 위 물건의 바닥 기준
const WALK = { x: 5.5, z0: 3.0, z1: 13.4 };  // 시상식장 걷기 영역
const GATE_Z = 15.0;                         // 입장 아치 — 두 구역 사이
const YARD = { z0: 16.4, z1: 34 };           // 진입로 걷기 영역 z 범위
const BACKDROP_Z = -4.9;                     // 무대 뒤 커튼벽

export const PODIUM = { x: 0, z: -1.2, top: 0.95 };
// 카메라가 뒤로 돌 때 넘어야 할 벽. 커튼벽 위쪽 띠가 5.1 에서 끝난다.
export const WALL = { z: -4.9, top: 5.6 };

// ── 작업 보조 ──

const UNIT = new THREE.BoxGeometry(1, 1, 1);
const BLOB = new THREE.SphereGeometry(1, 10, 7);     // 둥근 잎 덩어리
const m4 = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();

function box(w, h, d, m, x, y, z, parent) {
  const n = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  n.position.set(x, y, z);
  n.castShadow = true;
  n.receiveShadow = true;
  parent.add(n);
  return n;
}

function cyl(rTop, rBot, h, seg, m, x, y, z, parent) {
  const n = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m);
  n.position.set(x, y, z);
  n.castShadow = true;
  n.receiveShadow = true;
  parent.add(n);
  return n;
}

function flat(w, d, m, x, y, z, rx, parent) {
  const n = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  n.rotation.x = rx;
  n.position.set(x, y, z);
  n.receiveShadow = true;
  parent.add(n);
  return n;
}

// 같은 모양이 3개 이상이면 인스턴스 하나로 묶는다 — 드로우콜이 개수만큼 늘지 않게.
// item = [x, y, z, rx, ry, rz, sx, sy, sz] (뒤쪽은 생략 가능)
function instance(geo, m, items, parent, colors) {
  if (!items || items.length === 0) return null;
  const im = new THREE.InstancedMesh(geo, m, items.length);
  // 색 목록을 주면 한 덩어리 안에서 인스턴스마다 색이 달라진다.
  // 전구를 색마다 따로 묶으면 드로우콜이 다섯 배로 늘어난다.
  if (colors && colors.length) {
    const c = new THREE.Color();
    for (let i = 0; i < items.length; i++) {
      c.set(colors[i % colors.length]);
      im.setColorAt(i, c);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _p.set(it[0], it[1], it[2]);
    _e.set(it[3] || 0, it[4] || 0, it[5] || 0);
    _q.setFromEuler(_e);
    _s.set(it[6] === undefined ? 1 : it[6], it[7] === undefined ? 1 : it[7], it[8] === undefined ? 1 : it[8]);
    m4.compose(_p, _q, _s);
    im.setMatrixAt(i, m4);
  }
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = true;
  im.receiveShadow = true;
  parent.add(im);
  return im;
}

// ── 모듈 상태 ──
// buildProps 는 실내 그룹을 인자로 받지 못하므로 buildStage 가 넣어둔 것을 쓴다.
let _indoor = null;
const _themes = {};
// 까치는 인스턴스로 묶여 있어 한 마리씩 집을 수 없다. 세운 자리만 따로 적어 둔다.
const _birds = { indoor: [], outdoor: [] };

function themeGroup(name, parent) {
  const g = new THREE.Group();
  g.name = 'theme_' + name;
  parent.add(g);
  if (!_themes[name]) _themes[name] = [];
  _themes[name].push(g);
  return g;
}

// ── 풍경 부품 ──

// 잔디를 한 장짜리 판으로 두면 거대한 색판처럼 보인다. 그늘색 원반을 흩뿌린다.
function grassPatches(parent, spots) {
  const items = [];
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    const r = s[2];
    items.push([s[0], 0.012, s[1], -Math.PI / 2, 0, 0, r, r * 0.74, 1]);
  }
  const im = instance(new THREE.CircleGeometry(1, 10), mat(ENV.grassDark), items, parent);
  if (im) im.castShadow = false;
  return im;
}

// 통통한 줄기에 둥근 덩어리 네 개. spot = [x, z, 크기, 가을이면 1]
function lawnTrees(parent, spots) {
  const trunks = [];
  const green = [];
  const warm = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const z = spots[i][1];
    const s = spots[i][2] === undefined ? 1 : spots[i][2];
    trunks.push([x, 1.15 * s, z, 0, 0, 0, s, s, s]);
    const b = spots[i][3] ? warm : green;
    b.push([x, 2.45 * s, z, 0, 0, 0, 1.26 * s, 1.1 * s, 1.26 * s]);
    b.push([x - 0.78 * s, 2.02 * s, z + 0.22 * s, 0, 0, 0, 0.84 * s, 0.78 * s, 0.84 * s]);
    b.push([x + 0.72 * s, 2.18 * s, z - 0.3 * s, 0, 0, 0, 0.92 * s, 0.84 * s, 0.92 * s]);
    b.push([x, 3.26 * s, z, 0, 0, 0, 0.72 * s, 0.66 * s, 0.72 * s]);
  }
  instance(new THREE.CylinderGeometry(0.19, 0.26, 2.3, 10), mat(ENV.trunk), trunks, parent);
  instance(BLOB, mat(ENV.leaf), green, parent);
  instance(BLOB, mat(ENV.leafWarm), warm, parent);
}

// 보도 — 밝은 회색 판석 두 줄
function walkway(parent, z0, z1, cx) {
  const slabs = [];
  for (let z = z0; z <= z1; z += 1.3) {
    slabs.push([cx - 0.68, 0.03, z, 0, 0, 0, 1.22, 0.06, 1.22]);
    slabs.push([cx + 0.68, 0.03, z, 0, 0, 0, 1.22, 0.06, 1.22]);
  }
  const im = instance(UNIT, mat(ENV.walk), slabs, parent);
  if (im) im.castShadow = false;
  return im;
}

// 멀리 보이는 교사 — 안개(42~90)보다 뒤에 둬서 실루엣으로만 남는다
function farBuilding(parent, x, z, w, h, d) {
  box(w, h, d, mat(ENV.building), x, h / 2, z, parent);
  box(w + 0.7, 0.5, d + 0.7, mat(NAVY_LIT), x, h + 0.25, z, parent);
  const wins = [];
  for (let wy = 1.4; wy < h - 0.8; wy += 1.5) {
    for (let wx = -w / 2 + 1.1; wx < w / 2 - 0.5; wx += 1.9) {
      wins.push([x + wx, wy, z + d / 2 + 0.06, 0, 0, 0, 1.1, 0.9, 0.12]);
    }
  }
  instance(UNIT, mat(NAVY_LIT), wins, parent);
}

// 지평선 언덕 — 반만 묻은 납작한 구
function hills(parent) {
  const items = [];
  const hz = [44, 47, 42.5, 49, 45.5, 43, 48];
  const hx = [-32, -20, -8, 2, 13, 25, 34];
  for (let i = 0; i < hz.length; i++) {
    items.push([hx[i], -0.7, hz[i], 0, 0, 0, 14 + i * 1.5, 3.4 + (i % 3) * 1.0, 8]);
  }
  instance(new THREE.SphereGeometry(1, 10, 6), mat(ENV.hill), items, parent);
}

// 낮은 생울타리. 키를 0.5 로 묶어 카메라 눈높이 밑에 둔다.
function hedges(parent, spots) {
  const items = [];
  for (let i = 0; i < spots.length; i++) {
    items.push([spots[i][0], 0.25, spots[i][1], 0, 0, 0, spots[i][2], 0.5, spots[i][3]]);
  }
  instance(UNIT, mat(ENV.leaf), items, parent);
}

// 화단 — 낮은 상자에 꽃송이. 키 0.45.
function flowerBed(parent, spots) {
  const beds = [];
  const red = [];
  const gold = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const z = spots[i][1];
    beds.push([x, 0.14, z, 0, 0, 0, 1.9, 0.28, 0.8]);
    for (let k = -1; k <= 1; k++) {
      (k === 0 ? gold : red).push([x + k * 0.58, 0.36, z, 0, 0, 0, 0.9, 0.9, 0.9]);
    }
  }
  instance(UNIT, mat(ENV.trunk), beds, parent);
  instance(new THREE.SphereGeometry(0.18, 8, 6), mat(CARPET), red, parent);
  instance(new THREE.SphereGeometry(0.18, 8, 6), mat(C.gold), gold, parent);
}

// ── 현수막 글씨판 ──
// 캔버스 하나를 무대 현수막과 입장 아치 간판이 함께 쓴다. 머티리얼도 하나만 만든다.

function makeBoard() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 340;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // 글자 텍스처가 필요한 자리라 mat() 캐시를 쓸 수 없다. 규격(roughness 0.84 / metalness 0)은 맞춘다.
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.84, metalness: 0 });
  return { cv: cv, tex: tex, m: m };
}

// ── 시상식장 — 잔디밭 야외 ──

function buildIndoor(g, boardMat) {
  // 잔디는 안개 끝까지 깔아 바닥 끝선이 보이지 않게 한다
  flat(170, 150, mat(ENV.grass), 0, 0, 12, -Math.PI / 2, g);

  grassPatches(g, [
    [-9.5, 6.5, 3.4], [8.8, 10.5, 4.0], [-12.5, 16.0, 5.2], [11.5, 18.5, 4.4],
    [-4.5, 21.5, 3.8], [5.5, 24.0, 4.6], [-16.0, 2.0, 4.2], [15.0, 5.0, 3.6],
    [-20.0, 24.0, 6.0], [19.0, 27.0, 5.4], [0.0, 30.0, 5.0], [-11.0, -8.0, 4.8],
    [12.0, -9.0, 4.4], [-24.0, -4.0, 6.2], [23.0, 12.0, 5.6], [2.0, -12.0, 5.0]
  ]);

  // 뒤에서 걸어 들어온 길. 통로 카펫과 이어진다.
  walkway(g, 13.6, 23.5, 0);

  // 가운데 통로 카펫 — 잔디 위에 깔린 러너. 3인칭 근접 시야에서 제일 많이 보이는 면.
  const carpet = box(1.2, 0.04, 12.6, mat(CARPET), 0, 0.02, 7.12, g);
  carpet.castShadow = false;

  // 걷기 영역은 보이지 않는 판 하나로만 둔다. 보이는 바닥을 쓰면 무대 위로도 걸어간다.
  // 앞 경계(z 3.0)는 커튼벽까지의 거리로 정했다 — 카메라가 최대로 물러나도(7.0) 커튼 뒤로 넘어가지 않는다.
  const nav = new THREE.Mesh(new THREE.PlaneGeometry(WALK.x * 2, WALK.z1 - WALK.z0), mat(ENV.grass));
  nav.name = 'nav_ground';
  nav.rotation.x = -Math.PI / 2;
  nav.position.set(0, 0.005, (WALK.z0 + WALK.z1) / 2);
  nav.visible = false;
  g.add(nav);

  // ── 무대 ── 남색 치마 + 아이보리 상판
  box(14, 0.5, 4.4, mat(C.navy), 0, 0.25, -2.4, g);
  box(14.3, 0.06, 4.6, mat(C.ivory), 0, 0.53, -2.4, g);

  // 정면 가운데 계단 3단. 맨 윗단만 상판보다 8mm 낮춰 맞닿는 면이 깜빡이지 않게 한다.
  box(4.2, 0.187, 0.44, mat(C.ivory), 0, 0.0935, 0.63, g);
  box(4.2, 0.373, 0.44, mat(C.ivory), 0, 0.1865, 0.19, g);
  box(4.2, 0.552, 0.44, mat(C.ivory), 0, 0.276, -0.25, g);

  // ── 무대 뒤 커튼벽 ── 무대 뒤에만 선다. 천을 만들지 않고 세로 상자를 반복해 주름만 암시한다.
  box(13, 4.8, 0.3, mat(CURTAIN), 0, 2.4, BACKDROP_Z, g);
  const folds = [];
  for (let x = -6.1; x <= 6.11; x += 0.61) {
    folds.push([x, 2.45, BACKDROP_Z + 0.22, 0, 0, 0, 0.4, 4.1, 0.18]);
  }
  instance(UNIT, mat(CURTAIN_FOLD), folds, g);
  box(13.4, 0.3, 0.44, mat(NAVY_LIT), 0, 4.95, BACKDROP_Z + 0.05, g);

  // ── 무대 현수막 ──
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.258), boardMat);
  banner.position.set(0, 3.03, -4.26);
  banner.receiveShadow = true;
  g.add(banner);

  cyl(0.09, 0.09, 4.0, 12, mat(C.black), -3.9, STAGE_TOP + 2.0, -4.3, g);
  cyl(0.09, 0.09, 4.0, 12, mat(C.black), 3.9, STAGE_TOP + 2.0, -4.3, g);
  box(8.4, 0.14, 0.14, mat(C.black), 0, 4.5, -4.3, g);
  box(0.07, 0.3, 0.07, mat(C.black), -2.9, 4.3, -4.3, g);
  box(0.07, 0.3, 0.07, mat(C.black), 2.9, 4.3, -4.3, g);

  // ── 단상 ── 수상자가 올라서는 2단 라이저. 클릭 대상이라 그룹으로 묶는다.
  const podium = new THREE.Group();
  podium.name = 'podium';
  podium.position.set(PODIUM.x, 0, PODIUM.z);
  g.add(podium);

  box(2.4, 0.24, 1.9, mat(C.navy), 0, STAGE_TOP + 0.12, 0, podium);
  box(2.0, 0.15, 1.5, mat(NAVY_LIT), 0, 0.875, 0, podium);
  const plate = box(1.05, 0.26, 0.05, mat(C.ivory), 0, 0.70, 0.98, podium);

  // ── 연대와 마이크 ── 무대 왼쪽
  box(0.95, 1.0, 0.6, mat(C.navy), -4.6, STAGE_TOP + 0.5, -1.5, g);
  const deskTop = box(1.1, 0.09, 0.7, mat(C.ivory), -4.6, 1.6, -1.48, g);
  deskTop.rotation.x = -0.22;
  cyl(0.025, 0.025, 0.42, 10, mat(C.black), -4.6, 1.8, -1.56, g);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(C.black));
  micHead.position.set(-4.6, 2.01, -1.52);
  micHead.castShadow = true;
  g.add(micHead);

  // ── 깃대 ── 무대 양옆. 천은 얇은 상자 하나로 끝낸다.
  for (const side of [-1, 1]) {
    const px = side * 6.3;
    cyl(0.26, 0.26, 0.12, 12, mat(C.black), px, STAGE_TOP + 0.06, -3.2, g);
    cyl(0.05, 0.05, 3.2, 10, mat(C.black), px, STAGE_TOP + 1.72, -3.2, g);
    const cx = px - side * 0.57;
    box(1.05, 0.68, 0.05, mat(C.ivory), cx, 3.35, -3.2, g);
    box(1.05, 0.16, 0.07, mat(C.navy), cx, 3.09, -3.2, g);
  }

  // ── 상장 테이블 ── 무대 오른쪽. 말아둔 상장은 아이보리 원통.
  box(1.7, 0.1, 0.85, mat(C.ivory), 4.4, STAGE_TOP + 0.68, -1.9, g);
  const legs = [];
  for (const lx of [-0.72, 0.72]) {
    for (const lz of [-0.3, 0.3]) legs.push([4.4 + lx, STAGE_TOP + 0.315, -1.9 + lz, 0, 0, 0, 0.09, 0.63, 0.09]);
  }
  instance(UNIT, mat(C.black), legs, g);

  const rolls = [];
  for (const rz of [-2.22, -2.0, -1.78, -1.56]) rolls.push([4.4, 1.34, rz, 0, 0, Math.PI / 2]);
  for (const rz of [-2.11, -1.89]) rolls.push([4.4, 1.43, rz, 0, 0, Math.PI / 2]);
  instance(new THREE.CylinderGeometry(0.052, 0.052, 0.46, 10), mat(C.ivory), rolls, g);

  // ── 트로피 ── 화면에서 금색을 쓰는 단 한 곳. main.js 가 매 프레임 y 로 돌린다.
  box(0.62, 0.86, 0.62, mat(C.ivory), 2.5, STAGE_TOP + 0.43, -2.6, g);

  const trophy = new THREE.Group();
  trophy.name = 'trophy';
  trophy.position.set(2.5, 1.42, -2.6);
  g.add(trophy);
  box(0.4, 0.14, 0.4, mat(C.black), 0, 0.07, 0, trophy);
  cyl(0.065, 0.065, 0.3, 12, mat(C.gold), 0, 0.29, 0, trophy);
  cyl(0.25, 0.12, 0.34, 14, mat(C.gold), 0, 0.61, 0, trophy);

  // 만든 모델을 얹는다. 받아오기 전이나 실패하면 위의 막대기 트로피가 그대로 보인다.
  loadTrophyModel(trophy);

  // ── 무대 앞 화단 ── 상판 앞 테두리. 계단 폭(±2.4)은 비운다.
  const planters = [];
  const blooms = [];
  for (let x = -6.3; x <= 6.31; x += 1.4) {
    if (Math.abs(x) < 2.5) continue;
    planters.push([x, STAGE_TOP + 0.14, -0.45, 0, 0, 0, 1.3, 0.28, 0.5]);
    blooms.push([x - 0.36, STAGE_TOP + 0.38, -0.45, 0, 0, 0, 1.1, 0.9, 1.1]);
    blooms.push([x, STAGE_TOP + 0.42, -0.45]);
    blooms.push([x + 0.36, STAGE_TOP + 0.38, -0.45, 0, 0, 0, 1.1, 0.9, 1.1]);
  }
  instance(UNIT, mat(C.ivory), planters, g);
  instance(new THREE.SphereGeometry(0.19, 8, 6), mat(ENV.leaf), blooms, g);

  // ── 먼 잔디 풍경 ──
  // 키 큰 것은 카메라 가로 도달거리(플레이어 x ±5.5 + 7.0) 밖으로만 둔다.
  lawnTrees(g, [
    [-16.5, 1.5, 1.15, 0], [-18.5, 8.0, 1.0, 1], [-15.8, 14.5, 1.1, 0],
    [16.2, 2.5, 1.05, 1], [18.8, 9.5, 1.15, 0], [15.6, 15.5, 1.0, 0],
    [-22.0, -5.0, 1.2, 0], [21.0, -6.5, 1.1, 1],
    [-9.0, 26.5, 1.1, 0], [-2.5, 28.5, 1.0, 1], [6.5, 27.0, 1.15, 0], [13.0, 29.0, 1.05, 0],
    [-26.0, 18.0, 1.3, 1], [25.0, 20.0, 1.25, 0]
  ]);
  farBuilding(g, -24, 46, 16, 9, 10);
  farBuilding(g, 27, 44, 13, 7.5, 9);
  hills(g);

  return { nav: nav, podium: podium, plate: plate, trophy: trophy };
}

// ── 진입로 — 같은 잔디밭의 앞쪽 ──

function buildOutdoor(g, boardMat) {
  flat(170, 160, mat(ENV.grass), 0, 0, 24, -Math.PI / 2, g);

  grassPatches(g, [
    [-7.5, 18.5, 3.6], [6.8, 21.0, 4.2], [-10.5, 26.0, 5.0], [9.5, 29.0, 4.4],
    [-4.0, 33.0, 3.8], [5.0, 35.5, 4.6], [-14.0, 20.0, 4.8], [13.0, 24.0, 4.0],
    [-18.0, 32.0, 5.6], [17.0, 34.0, 5.2], [0.0, 39.0, 5.0], [-11.0, 38.0, 4.4],
    [11.0, 16.0, 3.6], [-22.0, 25.0, 6.0]
  ]);

  // ── 보도 ── 밝은 회색 판석. 아치 밑을 지나 잔디밭 뒤까지.
  walkway(g, 14.2, 35.0, 0);

  // 길 양쪽 낮은 생울타리와 화단 — 모두 0.5 이하
  hedges(g, [
    [-2.7, 18.0, 1.0, 2.0], [2.7, 18.0, 1.0, 2.0],
    [-2.7, 21.6, 1.0, 2.0], [2.7, 21.6, 1.0, 2.0],
    [-2.7, 27.4, 1.0, 2.0], [2.7, 27.4, 1.0, 2.0],
    [-2.7, 31.0, 1.0, 2.0], [2.7, 31.0, 1.0, 2.0]
  ]);
  flowerBed(g, [[-3.9, 24.5], [3.9, 24.5], [-3.9, 33.8], [3.9, 33.8]]);

  // ── 나무 ── 길에서 6m 밖으로 물린다. 초록과 가을색을 섞는다.
  lawnTrees(g, [
    [-6.4, 17.5, 1.1, 0], [6.6, 18.5, 1.05, 1],
    [-7.2, 23.0, 1.15, 1], [7.4, 24.5, 1.1, 0],
    [-6.6, 29.5, 1.0, 0], [6.8, 30.5, 1.2, 0],
    [-8.0, 35.5, 1.15, 1], [7.8, 36.0, 1.05, 0],
    [-12.5, 20.5, 1.25, 0], [12.0, 21.5, 1.2, 1],
    [-13.5, 31.0, 1.1, 0], [13.5, 33.0, 1.3, 0],
    [-19.0, 26.0, 1.3, 1], [18.5, 28.0, 1.25, 0],
    [-17.0, 14.0, 1.2, 0], [17.5, 13.0, 1.15, 1]
  ]);

  // 게양대 둘 — 아치 앞 양옆
  for (const side of [-1, 1]) {
    cyl(0.3, 0.3, 0.16, 12, mat(C.ivory), side * 8.4, 0.08, 18.5, g);
    cyl(0.07, 0.07, 6.4, 10, mat(C.ivory), side * 8.4, 3.36, 18.5, g);
    box(1.6, 0.98, 0.06, mat(C.ivory), side * 8.4 - side * 0.85, 5.9, 18.5, g);
    box(1.6, 0.2, 0.08, mat(C.navy), side * 8.4 - side * 0.85, 5.52, 18.5, g);
  }

  farBuilding(g, -26, 52, 18, 10, 11);
  farBuilding(g, 25, 50, 14, 8, 9);
  hills(g);

  // ── 입장 아치 ── 클릭하면 시상식장으로 들어간다. 레이캐스트가 넉넉히 잡히게 크게.
  const door = new THREE.Group();
  door.name = 'gate_arch';
  g.add(door);

  for (const side of [-1, 1]) {
    box(0.66, 3.6, 0.66, mat(C.ivory), side * 2.6, 1.8, GATE_Z, door);
    box(0.9, 0.3, 0.9, mat(C.navy), side * 2.6, 0.15, GATE_Z, door);
    box(0.84, 0.26, 0.84, mat(NAVY_LIT), side * 2.6, 3.73, GATE_Z, door);
  }
  box(6.6, 0.62, 0.72, mat(C.navy), 0, 4.17, GATE_Z, door);
  box(7.0, 0.26, 0.9, mat(NAVY_LIT), 0, 4.6, GATE_Z, door);

  // 아치에 걸린 간판 — 무대 현수막과 같은 글씨판을 공유한다
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.46), boardMat);
  sign.position.set(0, 2.95, GATE_Z - 0.06);
  sign.rotation.y = Math.PI;
  sign.receiveShadow = true;
  door.add(sign);
  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.46), boardMat);
  sign2.position.set(0, 2.95, GATE_Z + 0.06);
  sign2.receiveShadow = true;
  door.add(sign2);

  // 아치 밑 클릭 판 — 레이캐스트만 받는다. 보이지 않지만 Raycaster 는 잡는다(nav 와 같은 방식).
  const hit = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 0.6), mat(C.ivory));
  hit.position.set(0, 1.7, GATE_Z);
  hit.visible = false;
  door.add(hit);

  // 실외 걷기 영역 — 아치 앞 잔디밭. nav(z 3.0~13.4)와 겹치지 않는다.
  const navOut = new THREE.Mesh(new THREE.PlaneGeometry(24, YARD.z1 - YARD.z0), mat(ENV.grass));
  navOut.name = 'nav_outdoor';
  navOut.rotation.x = -Math.PI / 2;
  navOut.position.set(0, 0.005, (YARD.z0 + YARD.z1) / 2);
  navOut.visible = false;
  g.add(navOut);

  return { navOut: navOut, door: door };
}

// ── 테마 장식 ──
// 구조물과 분리해 테마별 그룹으로 만들어 두고 visible 로만 켜고 끈다.

// 화환·꽃다발 — 기본 테마
function addArrangements(parent, spots) {
  const pots = [];
  const leaves = [];
  const red = [];
  const gold = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    pots.push([x, y + 0.19, z, 0, 0, 0, 0.56, 0.38, 0.56]);
    leaves.push([x, y + 0.56, z, 0, 0, 0, 0.42, 0.34, 0.42]);
    red.push([x - 0.26, y + 0.66, z - 0.08]);
    gold.push([x + 0.04, y + 0.78, z + 0.04]);
    red.push([x + 0.26, y + 0.62, z + 0.1]);
  }
  instance(new THREE.CylinderGeometry(0.5, 0.38, 1, 12), mat(ENV.brick), pots, parent);
  instance(BLOB, mat(ENV.leaf), leaves, parent);
  instance(new THREE.SphereGeometry(0.17, 8, 6), mat(CARPET), red, parent);
  instance(new THREE.SphereGeometry(0.17, 8, 6), mat(C.gold), gold, parent);
}

// 화분 — 기본 테마. 둥근 잎 덩어리 하나.
function addPots(parent, spots) {
  const pots = [];
  const tops = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    pots.push([x, y + 0.17, z, 0, 0, 0, 0.7, 0.34, 0.7]);
    tops.push([x, y + 0.62, z, 0, 0, 0, 0.52, 0.46, 0.52]);
  }
  instance(new THREE.CylinderGeometry(0.5, 0.36, 1, 12), mat(ENV.brick), pots, parent);
  instance(BLOB, mat(ENV.leaf), tops, parent);
}

// 크리스마스 트리 — 원뿔 3단에 별
function addTrees(parent, spots) {
  const cones = [];
  const trunks = [];
  const stars = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    trunks.push([x, y + 0.25, z]);
    cones.push([x, y + 1.0, z, 0, 0, 0, 1.0, 1.0, 1.0]);
    cones.push([x, y + 1.66, z, 0, 0, 0, 0.76, 0.9, 0.76]);
    cones.push([x, y + 2.22, z, 0, 0, 0, 0.52, 0.8, 0.52]);
    stars.push([x, y + 2.72, z, 0, 0.6, 0.6, 0.22, 0.22, 0.22]);
  }
  instance(new THREE.ConeGeometry(0.95, 1.2, 10), mat(ENV.leaf), cones, parent);
  instance(new THREE.CylinderGeometry(0.16, 0.18, 0.5, 8), mat(ENV.trunk), trunks, parent);
  instance(UNIT, mat(C.gold), stars, parent);
}

function addLights(parent, items, colors) {
  instance(UNIT, mat(colors ? 0xFFFFFF : C.gold), items, parent, colors);
}

// 청사초롱
// 리스에 다는 열매. 초록 고리만 있으면 밋밋하다
function addBerries(parent, x, y, z, r) {
  const items = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + 0.4;
    items.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, 0, 0.12, 0.12, 0.12]);
  }
  instance(new THREE.SphereGeometry(1, 6, 5), mat(0xFFFFFF), items, parent,
    [XMAS[3], XMAS[4], XMAS[2]]);
}

function addLanterns(parent, spots, cordLen) {
  const bodies = [];
  const bands = [];
  const cords = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    bodies.push([x, y, z]);
    bands.push([x, y + 0.23, z, 0, 0, 0, 0.3, 0.08, 0.3]);
    bands.push([x, y - 0.23, z, 0, 0, 0, 0.3, 0.08, 0.3]);
    cords.push([x, y + 0.27 + cordLen / 2, z, 0, 0, 0, 0.04, cordLen, 0.04]);
  }
  // 청사초롱은 원래 청과 홍이다. 오방색에서 흑은 테두리로 돌린다
  instance(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 10), mat(0xFFFFFF), bodies, parent,
    [OBANG.blue, OBANG.red, OBANG.gold, OBANG.white]);
  instance(UNIT, mat(OBANG.black), bands, parent);
  instance(UNIT, mat(OBANG.black), cords, parent);
}

// 매듭 장식 — 고리 하나, 늘어진 줄, 금색 구슬
function addKnots(parent, spots, cordLen) {
  const rings = [];
  const cords = [];
  const beads = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    rings.push([x, y, z]);
    cords.push([x, y + 0.18 + cordLen / 2, z, 0, 0, 0, 0.045, cordLen, 0.045]);
    cords.push([x, y - 0.26, z, 0, 0, 0, 0.045, 0.3, 0.045]);
    beads.push([x, y - 0.45, z]);
  }
  instance(new THREE.TorusGeometry(0.17, 0.065, 8, 10), mat(0xFFFFFF), rings, parent,
    [OBANG.red, OBANG.blue, OBANG.gold]);
  instance(UNIT, mat(0xFFFFFF), cords, parent, [OBANG.red, OBANG.red, OBANG.blue, OBANG.blue]);
  instance(new THREE.SphereGeometry(0.08, 8, 6), mat(OBANG.white), beads, parent);
}

// 색동 띠 — 오방색 다섯 조각을 세로로 붙여 길가에 세운다.
// 크리스마스의 전구 줄과 같은 자리에 두어 두 테마의 밀도를 맞춘다.
function addObangBand(parent, spots) {
  const items = [];
  const colors = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1];
    const z = spots[i][2];
    for (let k = 0; k < OBANG_ORDER.length; k++) {
      items.push([x, y + (2 - k) * 0.13, z, 0, 0, 0, 0.36, 0.12, 0.05]);
      colors.push(OBANG_ORDER[k]);
    }
  }
  instance(UNIT, mat(0xFFFFFF), items, parent, colors);
}

// 2026 양의 해 — 둥근 덩어리만. 털 디테일은 넣지 않는다.
// spot = [x, z, 바라보는 방향(rad)]. 키는 1.06 로, 카메라 눈높이 밑이다.
// 까치 — 설날의 새. 검정 몸에 흰 배, 긴 꼬리가 특징이다.
// 멀리서 보면 점이라 머리·배·꼬리 세 덩어리만 또렷하면 까치로 읽힌다.
//
// 인스턴스로 묶지 않고 한 마리씩 그룹으로 만든다. 뛰어다녀야 하기 때문이다.
// 아홉 마리 × 일곱 덩어리라 그려야 할 것이 늘지만, 이 정도는 프레임에 영향이 없다.
function makeMagpie() {
  const g = new THREE.Group();
  const put = function (geo, m, x, y, z, sx, sy, sz, rx) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    if (rx) o.rotation.x = rx;
    o.castShadow = true;
    g.add(o);
    return o;
  };
  put(BLOB, mat(C.black), 0, 0.30, 0, 0.17, 0.20, 0.26);
  // 흰 배는 몸보다 조금 앞·아래에 둔다. 가운데 두면 안 보인다
  put(BLOB, mat(C.ivory), 0, 0.27, 0.07, 0.13, 0.14, 0.20);
  const head = put(BLOB, mat(C.black), 0, 0.46, 0.20, 0.12, 0.12, 0.12);
  put(UNIT, mat(0x3A3A44), 0, 0.45, 0.33, 0.05, 0.05, 0.14);
  // 꼬리는 뒤로 길게 들린다. 이게 까치를 참새와 가르는 부분이다
  put(UNIT, mat(0x2E3550), 0, 0.37, -0.34, 0.09, 0.05, 0.42, -0.5);
  for (const e of [-1, 1]) put(UNIT, mat(0x4A4038), e * 0.06, 0.10, 0, 0.03, 0.20, 0.03);
  g.userData.head = head;
  return g;
}

// 까치는 걷지 않고 두 발로 통통 튄다. 그래서 한 번에 조금씩, 포물선으로 옮긴다.
const HOP_RANGE = 2.8;     // 처음 자리에서 이만큼 안에서만 논다
const HOP_LEN = 0.42;      // 한 번 뛰는 거리
const HOP_TIME = 0.3;      // 뛰는 데 걸리는 시간
const HOP_UP = 0.14;       // 뜨는 높이

function newTarget(b) {
  const a = Math.random() * 6.283;
  const r = Math.sqrt(Math.random()) * HOP_RANGE;
  b.tx = b.hx + Math.cos(a) * r;
  b.tz = b.hz + Math.sin(a) * r;
}

export function updateBirds(d) {
  for (const zone of ['indoor', 'outdoor']) {
    const list = _birds[zone];
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.g || !b.g.parent || !b.g.parent.visible) continue;
      if (b.rest > 0) {
        b.rest -= d;
        // 쉬는 동안 고개만 까딱인다. 완전히 멈춰 있으면 모형처럼 보인다
        if (b.g.userData.head) b.g.userData.head.position.y = 0.46 + Math.sin(b.rest * 7 + i) * 0.012;
        continue;
      }
      if (b.t >= HOP_TIME) {
        b.t = 0;
        b.rest = 0.25 + Math.random() * 1.3;
        const dx = b.tx - b.x, dz = b.tz - b.z;
        if (dx * dx + dz * dz < 0.09) newTarget(b);
        const L = Math.hypot(dx, dz) || 1;
        const step = Math.min(L, HOP_LEN);
        b.fx = b.x; b.fz = b.z;
        b.x += (dx / L) * step;
        b.z += (dz / L) * step;
        b.g.rotation.y = Math.atan2(dx, dz);
        continue;
      }
      b.t += d;
      const k = Math.min(1, b.t / HOP_TIME);
      b.g.position.x = b.fx + (b.x - b.fx) * k;
      b.g.position.z = b.fz + (b.z - b.fz) * k;
      b.g.position.y = Math.sin(k * Math.PI) * HOP_UP;
    }
  }
}

function addMagpies(parent, spots, zone) {
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const z = spots[i][1];
    const g = makeMagpie();
    g.position.set(x, 0, z);
    g.rotation.y = spots[i][2] || 0;
    parent.add(g);
    const b = { g: g, x: x, z: z, fx: x, fz: z, hx: x, hz: z,
      t: HOP_TIME, rest: Math.random() * 1.6 };
    newTarget(b);
    if (zone) _birds[zone].push(b);
  }
}

// 눈사람 — 크리스마스. 두 덩이에 당근 코와 목도리.
function addSnowmen(parent, spots) {
  const lows = [];
  const highs = [];
  const eyes = [];
  const noses = [];
  const scarves = [];
  const buttons = [];
  const hats = [];
  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const y = spots[i][1] || 0;
    const z = spots[i][2];
    const r = spots[i][3] || 0;
    const fx = Math.sin(r);
    const fz = Math.cos(r);
    const rx = Math.cos(r);
    const rz = -Math.sin(r);

    lows.push([x, y + 0.42, z, 0, r, 0, 0.44, 0.42, 0.44]);
    highs.push([x, y + 0.98, z, 0, r, 0, 0.29, 0.28, 0.29]);
    for (const e of [-1, 1]) {
      eyes.push([x + fx * 0.24 + rx * e * 0.1, y + 1.06, z + fz * 0.24 + rz * e * 0.1,
        0, r, 0, 0.055, 0.055, 0.055]);
    }
    noses.push([x + fx * 0.3, y + 0.97, z + fz * 0.3, 0, r, 0, 0.07, 0.07, 0.2]);
    scarves.push([x, y + 0.74, z, 0, r, 0, 0.3, 0.11, 0.3]);
    buttons.push([x + fx * 0.42, y + 0.52, z + fz * 0.42, 0, r, 0, 0.06, 0.06, 0.06]);
    buttons.push([x + fx * 0.43, y + 0.33, z + fz * 0.43, 0, r, 0, 0.06, 0.06, 0.06]);
    hats.push([x, y + 1.24, z, 0, r, 0, 0.3, 0.07, 0.3]);
    hats.push([x, y + 1.38, z, 0, r, 0, 0.19, 0.22, 0.19]);
  }
  instance(BLOB, mat(0xFBF7EF), lows, parent);
  instance(BLOB, mat(0xFBF7EF), highs, parent);
  instance(BLOB, mat(C.black), eyes, parent);
  instance(UNIT, mat(XMAS[2]), noses, parent);
  instance(UNIT, mat(0xFFFFFF), scarves, parent, [XMAS[3], XMAS[1], XMAS[4]]);
  instance(BLOB, mat(C.black), buttons, parent);
  instance(UNIT, mat(C.black), hats, parent);
}

function buildThemes(indoor, outdoor) {
  // ── default ── 화환과 화분
  const dIn = themeGroup('default', indoor);
  addArrangements(dIn, [
    [-5.6, STAGE_TOP, -3.9], [5.6, STAGE_TOP, -3.9],
    [-7.9, 0, 0.2], [7.9, 0, 0.2]
  ]);
  addPots(dIn, [
    [-4.3, 0, 1.6], [4.3, 0, 1.6],
    [-8.6, 0, -2.0], [8.6, 0, -2.0]
  ]);

  const dOut = themeGroup('default', outdoor);
  addArrangements(dOut, [[-1.9, 0, 16.2], [1.9, 0, 16.2]]);
  addPots(dOut, [
    [-3.6, 0, 19.8], [3.6, 0, 19.8],
    [-3.6, 0, 29.2], [3.6, 0, 29.2]
  ]);

  // ── christmas ── 트리·리스·전구 줄
  const cIn = themeGroup('christmas', indoor);
  addTrees(cIn, [[-6.1, STAGE_TOP, -1.1], [6.1, STAGE_TOP, -1.1], [-9.2, 0, -1.5], [9.2, 0, -1.5]]);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.15, 8, 12), mat(XMAS[0]));
  wreath.position.set(0, 4.95, BACKDROP_Z + 0.4);
  wreath.castShadow = true;
  cIn.add(wreath);
  addBerries(cIn, 0, 4.95, BACKDROP_Z + 0.42, 0.52);
  const inBulbs = [];
  for (let x = -4.0; x <= 4.01; x += 0.62) inBulbs.push([x, 4.4, -4.3, 0, 0, 0, 0.12, 0.12, 0.12]);
  for (let x = -6.6; x <= 6.61; x += 0.66) inBulbs.push([x, 0.64, -0.14, 0, 0, 0, 0.12, 0.12, 0.12]);
  addLights(cIn, inBulbs, XMAS);
  addSnowmen(cIn, [[-5.4, 0, 2.2, 0.5], [5.4, 0, 2.2, -0.5], [-7.8, 0, 5.4, 0.25], [7.8, 0, 5.4, -0.25]]);

  const cOut = themeGroup('christmas', outdoor);
  addTrees(cOut, [[-6.0, 0, 17.0], [6.0, 0, 17.0], [-6.0, 0, 26.0], [6.0, 0, 26.0]]);
  const gWreath = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.16, 8, 12), mat(XMAS[0]));
  gWreath.position.set(0, 4.95, GATE_Z + 0.5);
  gWreath.castShadow = true;
  cOut.add(gWreath);
  addBerries(cOut, 0, 4.95, GATE_Z + 0.52, 0.56);
  const outBulbs = [];
  for (let x = -3.2; x <= 3.21; x += 0.64) outBulbs.push([x, 3.95, GATE_Z + 0.42, 0, 0, 0, 0.13, 0.13, 0.13]);
  for (let z = 18.0; z <= 32.1; z += 1.4) {
    outBulbs.push([-2.7, 0.62, z, 0, 0, 0, 0.13, 0.13, 0.13]);
    outBulbs.push([2.7, 0.62, z, 0, 0, 0, 0.13, 0.13, 0.13]);
  }
  addLights(cOut, outBulbs, XMAS);
  addSnowmen(cOut, [
    [-3.9, 0, 18.6, 0.5], [3.9, 0, 21.4, -0.45],
    [-3.9, 0, 25.2, 0.3], [3.9, 0, 28.8, -0.3], [-4.0, 0, 32.4, 0.2]
  ]);

  // ── newyear ── 2026 양의 해. 양과 청사초롱·매듭.
  const nIn = themeGroup('newyear', indoor);
  addMagpies(nIn, [
    [-8.2, 0.6, 1.1], [8.4, 0.2, -1.0],
    [-10.5, 6.0, 2.2], [10.2, 7.5, -2.4],
    [-7.4, -2.2, 0.4]
  ], 'indoor');
  const inLan = [];
  for (const lx of [-2.9, -1.4, 1.4, 2.9]) inLan.push([lx, 4.05, -4.3]);
  addLanterns(nIn, inLan, 0.5);
  addKnots(nIn, [[-3.7, 4.1, -4.3], [3.7, 4.1, -4.3]], 0.44);
  addObangBand(nIn, [[-6.9, 0.86, -0.14], [6.9, 0.86, -0.14], [-9.6, 0.86, 2.6], [9.6, 0.86, 2.6]]);

  const nOut = themeGroup('newyear', outdoor);
  addMagpies(nOut, [
    [-5.2, 19.5, 1.9], [5.4, 22.5, -1.6],
    [-6.0, 30.0, 2.6], [6.2, 33.0, -2.2]
  ], 'outdoor');
  const outLan = [];
  for (const lx of [-1.7, -0.6, 0.6, 1.7]) outLan.push([lx, 3.3, GATE_Z + 0.5]);
  addLanterns(nOut, outLan, 0.44);
  addKnots(nOut, [[-2.6, 3.4, GATE_Z + 0.5], [2.6, 3.4, GATE_Z + 0.5]], 0.4);
  const obSpots = [];
  for (let z = 18.5; z <= 32.1; z += 3.6) { obSpots.push([-2.9, 0.86, z]); obSpots.push([2.9, 0.86, z]); }
  addObangBand(nOut, obSpots);
}

// ── 조립 ──

export function buildStage(scene) {
  const indoor = new THREE.Group();
  indoor.name = 'zone_indoor';
  scene.add(indoor);

  const outdoor = new THREE.Group();
  outdoor.name = 'zone_outdoor';
  scene.add(outdoor);

  _indoor = indoor;

  const board = makeBoard();
  const inner = buildIndoor(indoor, board.m);
  const outer = buildOutdoor(outdoor, board.m);

  buildThemes(indoor, outdoor);
  applyTheme('default');

  // 시작은 진입로. 전환은 main.js 가 한다.
  indoor.visible = false;
  outdoor.visible = true;

  return {
    nav: inner.nav,
    navOut: outer.navOut,
    podium: inner.podium,
    plate: inner.plate,
    boardCanvas: board.cv,
    boardTex: board.tex,
    trophy: inner.trophy,
    indoor: indoor,
    outdoor: outdoor,
    door: outer.door,
    birds: _birds
  };
}

// ── 관객석 소도구 ──
// 전부 움직이지 않으므로 인스턴스로 묶는다. 실내 그룹에 붙여 구역과 함께 켜지고 꺼진다.

export function buildProps(scene, chairSpots) {
  const g = new THREE.Group();
  g.name = 'props_root';
  (_indoor || scene).add(g);

  const pivot = new THREE.Object3D();

  // 접의자 — 좌판·등판·좌우 프레임 네 조각을 인스턴스 하나에 담는다.
  // 1x1x1 상자를 스케일로 변형하므로 조각마다 크기를 따로 줄 수 있다.
  const PARTS = [
    [0, 0.475, 0, 0.48, 0.07, 0.44],
    [0, 0.76, -0.19, 0.48, 0.5, 0.07],
    [-0.215, 0.22, 0, 0.05, 0.44, 0.42],
    [0.215, 0.22, 0, 0.05, 0.44, 0.42]
  ];
  const spots = chairSpots || [];
  const chairs = new THREE.InstancedMesh(UNIT, mat(NAVY_LIT), spots.length * PARTS.length);
  const progs = [];
  let k = 0;

  for (let i = 0; i < spots.length; i++) {
    const x = spots[i][0];
    const z = spots[i][1];
    // 의자도 관객과 같은 각도로 무대를 향한다
    pivot.position.set(x, 0, z);
    pivot.rotation.set(0, Math.PI + (x > 0 ? -0.16 : 0.16), 0);
    pivot.updateMatrix();

    for (let p = 0; p < PARTS.length; p++) {
      const t = PARTS[p];
      _p.set(t[0], t[1], t[2]);
      _q.identity();
      _s.set(t[3], t[4], t[5]);
      _m.compose(_p, _q, _s);
      m4.multiplyMatrices(pivot.matrix, _m);
      chairs.setMatrixAt(k++, m4);
    }

    // 좌석마다 놓인 식순지
    _p.set(0.07, 0.525, 0.04);
    _p.applyMatrix4(pivot.matrix);
    progs.push([_p.x, _p.y, _p.z, 0, pivot.rotation.y + 0.3, 0, 0.22, 0.02, 0.16]);
  }
  chairs.instanceMatrix.needsUpdate = true;
  chairs.castShadow = true;
  chairs.receiveShadow = true;
  g.add(chairs);

  const programs = instance(UNIT, mat(C.ivory), progs, g);

  // 무대 치마에 늘어뜨린 삼각 장식. 계단 폭은 비워 둔다.
  const pennants = [];
  for (let x = -6.6; x <= 6.61; x += 0.55) {
    if (Math.abs(x) < 2.35) continue;
    pennants.push([x, 0.3, -0.13, 0, 0, Math.PI / 4, 0.26, 0.26, 0.04]);
  }
  const bunting = instance(UNIT, mat(C.ivory), pennants, g);

  // 통로 안내봉 — 걷는 영역(z 3.0~) 앞에만 둔다. 플레이어 뒤에 서면 카메라를 가린다.
  const posts = [];
  const caps = [];
  for (const px of [-1.4, 1.4]) {
    for (const pz of [1.3, 2.5]) {
      posts.push([px, 0.48, pz]);
      caps.push([px, 1.0, pz]);
    }
  }
  const postMesh = instance(new THREE.CylinderGeometry(0.055, 0.075, 0.96, 10), mat(C.black), posts, g);
  const capMesh = instance(new THREE.SphereGeometry(0.075, 8, 6), mat(C.gold), caps, g);

  return { root: g, chairs: chairs, programs: programs, bunting: bunting, posts: postMesh, caps: capMesh };
}

// ── 현수막 글씨 ──
// line1 은 작게(이달의), line2 는 크게(상 이름). 상 이름 길이가 들쭉날쭉하므로 폭에 맞춰 줄인다.

export function drawBoard(cv, tex, line1, line2) {
  const x = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  const FONT = '"Noto Sans KR", "Malgun Gothic", sans-serif';

  x.clearRect(0, 0, W, H);
  x.fillStyle = '#5C70A8';
  x.fillRect(0, 0, W, H);

  x.strokeStyle = '#F5EEDC';
  x.lineWidth = 6;
  x.strokeRect(22, 22, W - 44, H - 44);

  x.fillStyle = '#F5EEDC';
  x.textAlign = 'center';
  x.textBaseline = 'middle';

  x.font = '600 52px ' + FONT;
  x.fillText(String(line1 || ''), W / 2, 104);

  const big = String(line2 || '');
  let size = 96;
  x.font = '800 ' + size + 'px ' + FONT;
  while (size > 26 && x.measureText(big).width > W - 210) {
    size -= 4;
    x.font = '800 ' + size + 'px ' + FONT;
  }
  x.fillText(big, W / 2, 218);

  tex.needsUpdate = true;
}

// ── 테마 전환 ──
// 미리 만들어 둔 그룹의 visible 만 바꾼다. 모르는 이름이 오면 default 로 둔다.

export function applyTheme(name) {
  const want = _themes[name] ? name : 'default';
  for (const key in _themes) {
    const list = _themes[key];
    for (let i = 0; i < list.length; i++) list[i].visible = key === want;
  }
  return want;
}


// ── 만든 트로피 모델 ──
// 크기와 높이는 모델마다 다르므로 실제 경계상자를 재서 맞춘다. 숫자를 박아두면
// 모델을 바꿀 때마다 어긋난다.
const TROPHY_HEIGHT = 0.72;

function loadTrophyModel(group) {
  import('three/addons/loaders/GLTFLoader.js')
    .then(function (m) {
      return new Promise(function (res, rej) {
        new m.GLTFLoader().load('./src/assets/trophy.glb', res, undefined, rej);
      });
    })
    .then(function (gltf) {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const k = TROPHY_HEIGHT / (size.y || 1);
      model.scale.setScalar(k);
      // 바닥이 group 의 0 에 닿게, 가로는 가운데로
      model.position.set(-center.x * k, -box.min.y * k, -center.z * k);
      model.traverse(function (o) {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;

        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach(function (mm) {
          // 반사할 환경이 없으므로 금속으로 두면 까매진다. 빛을 직접 받는 재질로 두고
          // 거칠기를 낮춰 하이라이트를 만들고, 자체발광으로 노란 금색을 끌어올린다.
          mm.metalness = 0;
          mm.roughness = 0.24;
          if (mm.map) {
            mm.emissiveMap = mm.map;
            mm.emissive = new THREE.Color(0xF0CC4E);
            mm.color.setHex(0xFFE9A0);
            mm.emissiveIntensity = 0.5;
          }
          if (mm.map) mm.map.colorSpace = THREE.SRGBColorSpace;
          mm.needsUpdate = true;
        });
      });
      // 다 받고 나서 막대기 트로피를 치운다. 중간에 비는 순간이 없다.
      for (let i = group.children.length - 1; i >= 0; i--) group.remove(group.children[i]);
      group.add(model);
    })
    .catch(function (e) {
      console.warn('트로피 모델을 못 불러왔습니다. 기본 모양을 씁니다.', e);
    });
}