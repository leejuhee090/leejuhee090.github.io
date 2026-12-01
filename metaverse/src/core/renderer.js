import * as THREE from 'three';
import { C, MAT_SPEC } from '../data/palette.js';

// WebGL2 지원 확인은 가장 먼저 한다 — 02 개발 기획서 02장 초기화 순서 1번
export function supportsWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch (e) {
    return false;
  }
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

// 하늘 — 위는 옅은 남색, 아래는 아이보리.
// 이게 없으면 지평선이 없어서 방이 공중에 뜬 모형처럼 보인다.
function skyTexture(stops) {
  const cv = document.createElement('canvas');
  cv.width = 2; cv.height = 256;
  const g = cv.getContext('2d').createLinearGradient(0, 0, 0, 256);
    const s = stops || ['#9FC2E4', '#D3E3F0', '#F0F2E8'];
  g.addColorStop(0.00, s[0]);
  g.addColorStop(0.52, s[1]);
  g.addColorStop(0.74, s[2]);
  g.addColorStop(1.00, s[2]);
  const x = cv.getContext('2d');
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createScene(theme) {
  const scene = new THREE.Scene();
  scene.background = skyTexture(theme && theme.sky);
  // 안개 시작을 멀리 둔다. 가까우면 바로 앞이 뿌옇게 된다.
  scene.fog = new THREE.Fog(0xE4ECF2, 55, 120);

  // 로우폴리는 면이 단조로워 환경광이 낮으면 전체가 탁해 보인다.
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xC8D4B0, 0.95));

  const sun = new THREE.DirectionalLight((theme && theme.light) || 0xFFF8E8, 1.15);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const s = sun.shadow.camera;
  s.left = -18; s.right = 18; s.top = 18; s.bottom = -18; s.far = 40;
  scene.add(sun);

  return scene;
}

// 팔레트 밖 색이 섞이지 않도록 머티리얼을 한 곳에서 만든다
const cache = {};
export function mat(color) {
  if (!cache[color]) {
    cache[color] = new THREE.MeshStandardMaterial(
      Object.assign({ color }, MAT_SPEC)
    );
  }
  return cache[color];
}

export function materialCount() {
  return Object.keys(cache).length;
}

// 테마가 바뀌면 하늘과 햇빛 색만 갈아끼운다. 구조물은 그대로 둔다.
export function applySceneTheme(scene, theme) {
  scene.background = skyTexture(theme.sky);
  scene.traverse(function (o) {
    if (o.isDirectionalLight) o.color.set(theme.light);
  });
}
