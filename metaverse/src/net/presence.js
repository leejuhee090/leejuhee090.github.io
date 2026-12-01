// 서버가 아직 없으므로 같은 메시지 규격으로 동작하는 가짜 서버를 둔다.
// 02 개발 기획서 07장의 메시지 이름을 그대로 쓴다.
// 나중에 WebSocket 으로 바꿀 때 이 파일만 갈아끼우면 된다.
//
//   claim_podium  C -> S   awardId (슬롯 3개 인덱스)
//   podium_state  S -> C   수상자 · 상 이름 · 남은 시간
//   clap          C -> S   없음 (수상자는 서버가 안다)
//   clap_count    S -> C   누적 수 · 0.5초 묶음 전송
//   podium_end    S -> C   최종 박수 수

export const HOLD_SECONDS = 60;

export class Presence {
  constructor() {
    this.handlers = {};
    this.state = null;      // { who, award, left }
    this.queue = [];
    this.clapCount = 0;
    this.clapped = new Set();   // 같은 수상 건에 1인 1회
    this.sessionId = 0;
    this._pending = false;
    this._acc = 0;
  }

  on(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); }

  emit(type, payload) {
    (this.handlers[type] || []).forEach((f) => f(payload));
  }

  // C -> S
  claimPodium(who, award) {
    if (this.state) {
      this.queue.push({ who, award });
      this.emit('queued', { position: this.queue.length });
      return false;
    }
    this.sessionId++;
    this.clapCount = 0;
    this.clapped.clear();
    this.state = { who, award, left: HOLD_SECONDS };
    this.emit('podium_state', this.state);
    return true;
  }

  // C -> S. 누른 느낌이 늦으면 안 되므로 호출한 쪽에서 소리·모션을 먼저 재생한다.
  clap(byId) {
    if (!this.state) return false;
    const key = this.sessionId + ':' + byId;
    if (this.clapped.has(key)) return false;
    this.clapped.add(key);
    this.clapCount++;
    this._pending = true;
    return true;
  }

  // 관객(가짜 접속자)이 알아서 치는 박수
  ambientClap(id) {
    if (!this.state) return false;
    return this.clap('bot' + id);
  }

  tick(d) {
    if (this.state) {
      this.state.left -= d;
      if (this.state.left <= 0) {
        this.emit('podium_end', { count: this.clapCount, who: this.state.who });
        this.state = null;
        const next = this.queue.shift();
        if (next) {
          // 다음 대기자 자동 승격
          setTimeout(() => this.claimPodium(next.who, next.award), 1200);
        }
      }
    }
    // 매번 보내지 않는다. 0.5초마다 한 번만 현재 수를 보낸다.
    this._acc += d;
    if (this._acc >= 0.5) {
      this._acc = 0;
      if (this._pending) {
        this._pending = false;
        this.emit('clap_count', { count: this.clapCount });
      }
    }
  }
}
