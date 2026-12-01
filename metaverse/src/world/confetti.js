import * as THREE from 'three';
import { C, CONFETTI } from '../data/palette.js';

// 팡파레 — 방 전체 천장에서 쏟아진다. 단상 한 점에서 터지지 않는다.
// 파티클이므로 모델 파일이 없다. 용량 0바이트.

const ROOM = { w: 16, z0: -4.5, z1: 10.5, ceil: 5.4 };

export class Confetti {
  constructor(scene, count) {
    this.N = count || 250;
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.085, 0.05),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      this.N
    );
    this.mesh.frustumCulled = false;

    // 빨강 · 파랑 · 노랑 · 초록 네 가지. 색 수를 더 늘리면 지저분해진다.
    const pal = CONFETTI.map(function (h) { return new THREE.Color(h); });

    this.pos = []; this.vel = []; this.spin = []; this.life = [];
    for (let i = 0; i < this.N; i++) {
      this.pos.push(new THREE.Vector3());
      this.vel.push(new THREE.Vector3());
      this.spin.push(0);
      this.life.push(0);
      this.mesh.setColorAt(i, pal[i % pal.length]);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    this.dummy = new THREE.Object3D();
    this.alive = 0;
    scene.add(this.mesh);
  }

  burst() {
    for (let i = 0; i < this.N; i++) {
      // 수명이 끝난 입자를 재사용한다. 매번 새로 만들면 가비지가 쌓여 끊긴다.
      this.pos[i].set(
        (Math.random() - 0.5) * ROOM.w,
        ROOM.ceil + Math.random() * 1.8,
        ROOM.z0 + Math.random() * (ROOM.z1 - ROOM.z0)
      );
      this.vel[i].set((Math.random() - 0.5) * 1.5, -0.5 - Math.random() * 1.0, (Math.random() - 0.5) * 1.5);
      this.spin[i] = (Math.random() - 0.5) * 11;
      this.life[i] = 3.6 + Math.random() * 2.4;
    }
  }

  update(d, t) {
    let alive = 0;
    const o = this.dummy;
    for (let i = 0; i < this.N; i++) {
      if (this.life[i] <= 0) {
        o.position.set(0, -60, 0);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(0.0001);
      } else {
        // 종이는 공기저항으로 종단속도에 금방 닿는다. 9.8 을 그대로 쓰면 돌처럼 떨어진다.
        this.vel[i].y = Math.max(this.vel[i].y - 9.8 * d, -1.9);
        this.vel[i].x += Math.sin(t * 1.7 + i) * 0.9 * d;
        this.vel[i].z += Math.cos(t * 1.4 + i) * 0.9 * d;
        this.vel[i].x *= 0.985;
        this.vel[i].z *= 0.985;
        this.pos[i].addScaledVector(this.vel[i], d);
        this.life[i] -= d;
        if (this.pos[i].y < 0.02) this.life[i] = 0;

        o.position.copy(this.pos[i]);
        o.rotation.set(this.spin[i] * t, this.spin[i] * t * 0.7, 0);
        o.scale.setScalar(Math.min(1, this.life[i] * 1.6));
        alive++;
      }
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.alive = alive;
  }
}
