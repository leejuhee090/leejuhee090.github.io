import * as THREE from 'three';
import { C } from '../data/palette.js';
import { mat } from '../core/renderer.js';

// 학사모 던지기 — 관객석 쪽에서 위로 솟았다가 떨어진다.
// 파티클이므로 모델 파일이 없다. 용량 0바이트.

const AUD = { w: 11, z0: 2.2, z1: 8.8, hand: 1.35 };

export class CapToss {
  constructor(scene, count) {
    this.N = count || 40;
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.34, 0.035, 0.34),
      mat(C.black),
      this.N
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;

    this.pos = []; this.vel = []; this.spin = []; this.ang = []; this.life = [];
    for (let i = 0; i < this.N; i++) {
      this.pos.push(new THREE.Vector3());
      this.vel.push(new THREE.Vector3());
      this.spin.push(new THREE.Vector3());
      this.ang.push(new THREE.Vector3());
      this.life.push(0);
    }

    this.dummy = new THREE.Object3D();
    this.alive = 0;
    scene.add(this.mesh);

    // 첫 프레임에 원점에 무더기로 보이지 않게 전부 바닥 아래로 내려둔다
    this.update(0, 0);
  }

  burst() {
    for (let i = 0; i < this.N; i++) {
      // 수명이 끝난 것만 다시 쓴다. 매번 새로 만들면 가비지가 쌓여 끊긴다.
      if (this.life[i] > 0) continue;

      this.pos[i].set(
        (Math.random() - 0.5) * AUD.w,
        AUD.hand + Math.random() * 0.35,
        AUD.z0 + Math.random() * (AUD.z1 - AUD.z0)
      );
      this.vel[i].set(
        (Math.random() - 0.5) * 2.2,
        6.3 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.2
      );
      this.spin[i].set(
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 11,
        (Math.random() - 0.5) * 7
      );
      this.ang[i].set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      this.life[i] = 3.2 + Math.random() * 1.4;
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
        // 판자라 종단속도를 두지 않는다. 꽃가루와 달리 그대로 떨어지는 게 맞다.
        this.vel[i].y -= 9.8 * d;
        this.pos[i].addScaledVector(this.vel[i], d);
        this.ang[i].addScaledVector(this.spin[i], d);
        this.life[i] -= d;
        if (this.pos[i].y < 0.03) this.life[i] = 0;

        o.position.copy(this.pos[i]);
        o.rotation.set(this.ang[i].x, this.ang[i].y, this.ang[i].z);
        o.scale.setScalar(1);
        alive++;
      }
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.alive = alive;
  }
}
