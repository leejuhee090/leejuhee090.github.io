import * as THREE from 'three';

// 드래그 회전 · 휠 줌 · 대상 추적.
// OrbitControls 를 쓰지 않고 직접 구현한다 — 산사도 물리·컨트롤 라이브러리가 없다.

export class OrbitCam {
  constructor(canvas) {
    this.cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 120);

    this.target = new THREE.Vector3(0, 1.05, 5.0);   // 바라보는 지점
    this.want = this.target.clone();

    this.yaw = 0.40;      // 좌우
    this.pitch = 0.21;    // 위아래
    this.dist = 8.2;

    this.yawWant = this.yaw;
    this.yawMin = null;   // 단상 위처럼 돌리면 안 되는 상황에 쓴다
    this.yawMax = null;
    this.pitchWant = this.pitch;
    this.distWant = this.dist;

    // 커튼벽 뒤로 돌면 벽에 가려 아무것도 안 보인다. 벽을 알려주면 그 위로 넘어간다.
    this.wallZ = null;
    this.wallTop = 0;
    this.wallHalf = 7;   // 벽 폭의 절반. 옆으로 벗어나면 넘을 벽이 없다

    this.MIN_P = 0.06;
    this.MAX_P = 0.85;
    this.MIN_D = 3.6;
    this.MAX_D = 22;

    this.dragging = false;
    this.moved = 0;
    this._last = null;
    this.canvas = canvas;
    this._bind();
  }

  _bind() {
    const el = this.canvas;

    el.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.moved = 0;
      this._last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this._last.x;
      const dy = e.clientY - this._last.y;
      this._last = { x: e.clientX, y: e.clientY };
      this.moved += Math.abs(dx) + Math.abs(dy);
      this.yawWant -= dx * 0.005;
      this.pitchWant = Math.min(this.MAX_P, Math.max(this.MIN_P, this.pitchWant - dy * 0.004));
    });

    const end = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.distWant = Math.min(this.MAX_D, Math.max(this.MIN_D, this.distWant + e.deltaY * 0.012));
    }, { passive: false });
  }

  // 드래그였는지 클릭이었는지 — 7px 미만이면 클릭으로 본다
  wasClick() { return this.moved < 7; }

  lookAt(x, y, z) { this.want.set(x, y, z); }

  update(d) {
    const k = 1 - Math.pow(0.0015, d);     // 프레임률에 영향받지 않는 보간
    if (this.yawMin !== null) {
      this.yawWant = Math.min(this.yawMax, Math.max(this.yawMin, this.yawWant));
    }
    this.yaw += (this.yawWant - this.yaw) * k;
    this.pitch += (this.pitchWant - this.pitch) * k;
    this.dist += (this.distWant - this.dist) * k;
    this.target.lerp(this.want, k);

    // 세로 화면은 가로 시야가 좁아져 캐릭터 뒤통수만 크게 보인다. 비율만큼 물러난다.
    const a = this.cam.aspect;
    const d2 = this.dist * (a < 1 ? 1 + (1 - a) * 0.95 : 1);
    const cp = Math.cos(this.pitch);
    this.cam.position.set(
      this.target.x + Math.sin(this.yaw) * cp * d2,
      this.target.y + Math.sin(this.pitch) * d2,
      this.target.z + Math.cos(this.yaw) * cp * d2
    );
    // 벽 뒤로 돌면 벽에 가려 아무것도 안 보인다. 벽 위로 들어올려 내려다보게 한다.
    // 높이는 눈대중이 아니라 시선으로 구한다 — 카메라에서 보는 지점까지 그은 선이
    // 벽면을 지나는 높이가 벽 꼭대기보다 위여야 한다. 그래야 거리와 상관없이 맞는다.
    const p = this.cam.position;
    if (this.wallZ !== null && p.z < this.wallZ && Math.abs(p.x) < this.wallHalf) {
      const over = this.wallZ - p.z;
      const u = over / (this.target.z - p.z);
      if (u > 0 && u < 0.98) {
        const need = (this.wallTop + 0.35 - u * this.target.y) / (1 - u);
        // 벽을 막 넘은 순간 툭 튀지 않게 50cm 에 걸쳐 올린다
        if (need > p.y) p.y += (need - p.y) * Math.min(1, over / 0.5);
      }
    }
    this.cam.lookAt(this.target);
  }

  resize() {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
  }
}
