import * as THREE from 'three';

// 눈 — 크리스마스 테마에서만 내린다.
// 파티클이라 모델 파일이 없다. 용량 0바이트.
// 화면 전체에 깔려면 눈이 사람을 따라다녀야 한다. 한자리에 고정하면
// 길을 걸어 나갔을 때 눈밭 밖으로 빠져나가 눈이 사라진다.

const R = 20;    // 사람을 중심으로 한 가로 반경
const H = 16;    // 떨어지기 시작하는 높이

function flakeTexture() {
  const cv = document.createElement('canvas');
  cv.width = 32; cv.height = 32;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Snow {
  constructor(scene, count) {
    this.N = count || 900;
    this.pos = new Float32Array(this.N * 3);
    this.vel = new Float32Array(this.N);
    this.phase = new Float32Array(this.N);
    for (let i = 0; i < this.N; i++) {
      this.pos[i * 3] = (Math.random() * 2 - 1) * R;
      this.pos[i * 3 + 1] = Math.random() * H;
      this.pos[i * 3 + 2] = (Math.random() * 2 - 1) * R;
      this.vel[i] = 0.5 + Math.random() * 0.75;
      this.phase[i] = Math.random() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.17,
      map: flakeTexture(),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  setVisible(v) { this.mesh.visible = !!v; }

  update(d, t, cx, cz) {
    if (!this.mesh.visible) return;
    const p = this.pos;
    for (let i = 0; i < this.N; i++) {
      const k = i * 3;
      p[k + 1] -= this.vel[i] * d;
      // 곧게 떨어지면 비처럼 보인다. 좌우로 흔들어야 눈이 된다
      p[k] += Math.sin(t * 0.7 + this.phase[i]) * 0.3 * d;
      p[k + 2] += Math.cos(t * 0.5 + this.phase[i]) * 0.24 * d;
      if (p[k + 1] < 0) {
        p[k + 1] = H;
        p[k] = cx + (Math.random() * 2 - 1) * R;
        p[k + 2] = cz + (Math.random() * 2 - 1) * R;
      }
      // 사람이 걸어 나가면 뒤에 남은 눈을 앞으로 옮긴다
      const dx = p[k] - cx;
      if (dx > R) p[k] -= R * 2; else if (dx < -R) p[k] += R * 2;
      const dz = p[k + 2] - cz;
      if (dz > R) p[k + 2] -= R * 2; else if (dz < -R) p[k + 2] += R * 2;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
