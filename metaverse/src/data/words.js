// 상 이름 조합 — 01 기획서 08장 개정
//
// 칸은 셋이다.  [기간] [수식어] [대상]
// 규칙 두 가지가 문장을 결정한다.
//   1) 수식어 모양은 대상이 정한다. 사람이면 관형형(야무진), 행위면 부사(야무지게)
//   2) 최상급 기간("우주에서 가장")은 꾸밀 말이 있어야 한다. 수식어를 비울 수 없다
// 그래서 수식어 목록은 대상을 고를 때마다 다시 만들어진다.

export const WHEN = [
  { t: '방금', sup: false },
  { t: '오늘의', sup: false },
  { t: '어젯밤', sup: false },
  { t: '이번 주', sup: false },
  { t: '이번 주말', sup: false },
  { t: '이달의', sup: false },
  { t: '올해의', sup: false },
  { t: '태어나서 처음', sup: false },
  { t: '우리 집에서 제일', sup: true, short: '우리 집에서' },
  { t: '세상에서 제일', sup: true, short: '세상에서' },
  { t: '지구에서 제일', sup: true, short: '지구에서' },
  { t: '우주에서 가장', sup: true, short: '우주에서' },
  { t: '은하계에서 제일', sup: true, short: '은하계에서' }
];

// adj = 사람 앞에 붙는 꼴, adv = 행위 앞에 붙는 꼴. 한쪽만 있는 말도 많다.
export const MOD = [
  { adj: '야무진', adv: '야무지게' },
  { adj: '멋진', adv: '멋지게' },
  { adj: '아름다운', adv: '아름답게' },
  { adj: '다정한', adv: '다정하게' },
  { adj: '씩씩한', adv: '씩씩하게' },
  { adj: '귀여운', adv: '귀엽게' },
  { adj: '따뜻한', adv: '따뜻하게' },
  { adj: '든든한', adv: '든든하게' },
  { adj: '부지런한', adv: '부지런하게' },
  { adj: '상냥한', adv: '상냥하게' },
  { adj: '엉뚱한', adv: '엉뚱하게' },
  { adj: '사랑스러운', adv: '사랑스럽게' },
  { adj: '용감한', adv: '용감하게' },
  { adj: '웃기는', adv: '웃기게' },
  { adj: '조용한', adv: '조용히' },
  { adj: '묵묵한', adv: '묵묵히' },
  { adj: '많은', adv: '많이' },
  { adj: '졸린', adv: '졸린 눈으로' },
  { adj: '혼자인', adv: '혼자서' },
  { adj: '큰맘 먹은', adv: '큰맘 먹고' },
  { adj: '콧노래 부르는', adv: '콧노래 부르며' },
  { adj: '배시시 웃는', adv: '배시시 웃으며' },
  { adj: '쭈뼛대는', adv: '쭈뼛쭈뼛' },
  { adj: '살금대는', adv: '살금살금' },
  { adj: '두근대는', adv: '두근두근하며' },
  { adj: '최고인', adv: null },
  { adj: '못 말리는', adv: null },
  { adj: '세상에 하나뿐인', adv: null },
  { adj: null, adv: '아무도 모르게' },
  { adj: null, adv: '끝까지' },
  { adj: null, adv: '어쩌다' },
  { adj: null, adv: '기어이' },
  { adj: null, adv: '별 수 없이' },
  { adj: null, adv: '하루도 안 빼고' },
  { adj: null, adv: '내키지 않아도' },
  { adj: null, adv: '곰곰이' },
  { adj: null, adv: '괜히' }
];

// kind: 'p' 사람(엄마상처럼 붙여 쓴다) · 'a' 행위(지각한 상처럼 띄운다)
export const TARGET = [
  { t: '엄마', kind: 'p' }, { t: '아빠', kind: 'p' }, { t: '남편', kind: 'p' },
  { t: '아내', kind: 'p' }, { t: '딸', kind: 'p' }, { t: '아들', kind: 'p' },
  { t: '언니', kind: 'p' }, { t: '오빠', kind: 'p' }, { t: '누나', kind: 'p' },
  { t: '형', kind: 'p' }, { t: '동생', kind: 'p' }, { t: '할머니', kind: 'p' },
  { t: '할아버지', kind: 'p' }, { t: '이모', kind: 'p' }, { t: '고모', kind: 'p' },
  { t: '삼촌', kind: 'p' }, { t: '친구', kind: 'p' }, { t: '짝꿍', kind: 'p' },
  { t: '선생님', kind: 'p' }, { t: '나', kind: 'p' },
  { t: '우리 강아지', kind: 'p' }, { t: '우리 고양이', kind: 'p' },

  { t: '지각한', kind: 'a' }, { t: '분리수거한', kind: 'a' }, { t: '설거지한', kind: 'a' },
  { t: '일찍 일어난', kind: 'a' }, { t: '참은', kind: 'a' }, { t: '웃어준', kind: 'a' },
  { t: '챙겨준', kind: 'a' }, { t: '먼저 연락한', kind: 'a' }, { t: '끝낸', kind: 'a' },
  { t: '정리한', kind: 'a' }, { t: '물 준', kind: 'a' }, { t: '약속 지킨', kind: 'a' },
  { t: '안 미룬', kind: 'a' }, { t: '양보한', kind: 'a' }, { t: '기다린', kind: 'a' },
  { t: '치운', kind: 'a' }, { t: '데려다준', kind: 'a' }, { t: '빨래 갠', kind: 'a' },
  { t: '밥 차린', kind: 'a' }, { t: '들어준', kind: 'a' }, { t: '배운', kind: 'a' },
  { t: '걸은', kind: 'a' }, { t: '덜 산', kind: 'a' }, { t: '사과한', kind: 'a' },
  { t: '쉰', kind: 'a' }, { t: '이불 갠', kind: 'a' }, { t: '양말 짝 맞춘', kind: 'a' },
  { t: '우산 챙긴', kind: 'a' }, { t: '손 씻은', kind: 'a' }, { t: '나눠 먹은', kind: 'a' },
  { t: '안아준', kind: 'a' }, { t: '인사 먼저 한', kind: 'a' }, { t: '길 알려준', kind: 'a' },
  { t: '쓰레기 주운', kind: 'a' }, { t: '씨앗 심은', kind: 'a' }, { t: '하늘 한참 본', kind: 'a' },
  { t: '별 센', kind: 'a' }, { t: '고양이한테 인사한', kind: 'a' }, { t: '동생 봐준', kind: 'a' },
  { t: '책 한 장 읽은', kind: 'a' }, { t: '편식 안 한', kind: 'a' }
];

// 고르지 않은 상태는 빈 값이다. '선택 안 함' 은 화면에 보여 주는 글자일 뿐이다.
export const NONE = '';
function hasMod(m) { return m !== NONE && m !== null && m !== undefined && MOD[m]; }

// 대상에 맞는 수식어만 추린다. [{ i, t }] 꼴로 돌려준다.
export function modsFor(targetIdx) {
  const kind = (TARGET[targetIdx] || TARGET[0]).kind;
  const key = kind === 'p' ? 'adj' : 'adv';
  const out = [];
  for (let i = 0; i < MOD.length; i++) {
    if (MOD[i][key]) out.push({ i: i, t: MOD[i][key] });
  }
  return out;
}

export function modText(modIdx, targetIdx) {
  if (!hasMod(modIdx)) return '';
  const kind = (TARGET[targetIdx] || TARGET[0]).kind;
  return MOD[modIdx][kind === 'p' ? 'adj' : 'adv'] || '';
}

// 최상급 기간은 꾸밀 말이 없으면 문장이 안 선다
// 수식어가 없으면 최상급은 짧은 꼴로 바꾼다. 그래서 못 고르는 조합이 없다.
export function needsMod() { return false; }

export function isComplete(w, m, t) {
  return !!(WHEN[w] && TARGET[t]);
}

export function headOf(w, m) {
  const x = WHEN[w] || WHEN[0];
  return (!hasMod(m) && x.short) ? x.short : x.t;
}

export function compose(w, m, t) {
  const tgt = TARGET[t] || TARGET[0];
  const mod = modText(m, t);
  return headOf(w, m) + (mod ? ' ' + mod : '') + ' ' + tgt.t + (tgt.kind === 'p' ? '상' : ' 상');
}

export function total() {
  let n = 0;
  for (let t = 0; t < TARGET.length; t++) n += modsFor(t).length + 1;
  return n * WHEN.length;
}

export function randomPick() {
  const w = (Math.random() * WHEN.length) | 0;
  const t = (Math.random() * TARGET.length) | 0;
  if (Math.random() < 0.15) return [w, NONE, t];
  const list = modsFor(t);
  return [w, list[(Math.random() * list.length) | 0].i, t];
}


// ── 링크용 ──
// 번호로 담으면 단어 목록이 바뀔 때 이미 보낸 링크가 엉뚱한 상으로 변한다.
// 그래서 링크에는 단어 자체를 담고, 열 때 번호로 되돌린다.
export function wordsOf(w, m, t) {
  return [headOf(w, m), modText(m, t), (TARGET[t] || TARGET[0]).t];
}

export function indicesOf(whenT, modT, targetT) {
  let wi = WHEN.findIndex(function (x) { return x.t === whenT || x.short === whenT; });
  if (wi < 0) wi = 0;
  let ti = TARGET.findIndex(function (x) { return x.t === targetT; });
  if (ti < 0) ti = 0;
  let mi = NONE;
  if (modT) {
    const key = TARGET[ti].kind === 'p' ? 'adj' : 'adv';
    const f = MOD.findIndex(function (x) { return x[key] === modT; });
    if (f >= 0) mi = f;
  }
  return [wi, mi, ti];
}
