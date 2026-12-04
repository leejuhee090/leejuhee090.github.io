import * as THREE from 'three';

// 만든 GLB 를 불러와 쓰는 곳.
// 같은 파일을 여러 번 불러오지 않도록 한 번만 받아 두고 복제해서 나눠 준다.
// 복제본은 geometry 와 material 을 공유하므로 16명을 깔아도 메모리는 한 벌이다.

const pending = {};
let cloneSkinned = null;
import('three/addons/utils/SkeletonUtils.js')
  .then(function (m) { cloneSkinned = m.clone; })
  .catch(function () { /* 없으면 일반 복제로 떨어진다 */ });

function load(url) {
  if (!pending[url]) {
    pending[url] = import('three/addons/loaders/GLTFLoader.js')
      .then(function (m) {
        return new Promise(function (res, rej) {
          new m.GLTFLoader().load(url, res, undefined, rej);
        });
      })
      .then(function (gltf) {
        gltf.scene.traverse(function (o) {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          const list = Array.isArray(o.material) ? o.material : [o.material];
          list.forEach(function (mm) {
            // 반사할 환경이 없는 장면이라 금속으로 두면 까매진다
            mm.metalness = 0;
            mm.roughness = 0.5;
            if (mm.map) {
              mm.map.colorSpace = THREE.SRGBColorSpace;
              // 구워진 텍스처가 전체적으로 눌려 있어 그대로 두면 까맣게 보인다.
              // 같은 텍스처를 자체발광으로 한 번 더 먹여 원래 색을 끌어올린다.
              mm.emissiveMap = mm.map;
              mm.emissive = new THREE.Color(0xFFFFFF);
              mm.emissiveIntensity = 0.9;
            }
            mm.needsUpdate = true;
          });
        });
        return gltf.scene;
      });
  }
  return pending[url];
}

// 모델마다 크기와 중심이 제각각이다. 숫자를 박지 말고 경계상자를 재서 맞춘다.
// prep 은 복제하기 전에 공유 원본을 한 번만 손보는 자리다(모프 굽기 등).
// 복제본은 지오메트리를 공유하므로 여기서 구워 두면 전원이 같이 쓴다.
const prepped = {};
export function loadFitted(url, height, prep) {
  return load(url).then(function (src) {
    if (prep && !prepped[url]) { prepped[url] = true; prep(src); }
    // 스킨드 메시는 그냥 clone 하면 뼈대를 공유해 16명이 한 몸처럼 움직인다.
    // SkeletonUtils.clone 은 뼈대까지 복제해 각자 움직이게 한다.
    const model = cloneSkinned ? cloneSkinned(src) : src.clone(true);
    // 스킨드 메시는 setFromObject 가 엉뚱한 상자를 준다(실제로 0.73 만큼 땅에 묻혔다).
    // 지오메트리 상자를 직접 모아서 잰다.
    model.updateMatrixWorld(true);
    const box = new THREE.Box3();
    model.traverse(function (o) {
      if (!o.isMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const k = height / (size.y || 1);
    model.scale.setScalar(k);
    model.position.set(-center.x * k, -box.min.y * k, -center.z * k);
    return model;
  });
}
