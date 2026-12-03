// 상 이름 조합 — 01 기획서 08장
// 사용자는 글자를 입력하지 않는다. 네 칸을 골라 문장이 완성된다.
// 8 × 20 × 40 = 6,400 조합

export const SLOT1 = [
  '방금', '오늘의', '어젯밤', '이번 주',
  '이번 주말', '이달의', '올해의', '태어나서 처음'
];

// 부사·태도만. 평가어('훌륭하게')는 넣지 않는다.
export const SLOT2 = [
  '아무도 모르게', '묵묵히', '끝까지', '어쩌다', '세상에서 제일',
  '기어이', '별 수 없이', '조용히', '하루도 안 빼고', '내키지 않아도',
  '쭈뼛쭈뼛', '콧노래 부르며', '졸린 눈으로', '살금살금', '두근두근하며',
  '큰맘 먹고', '혼자서', '곰곰이', '배시시 웃으며', '괜히'
];

// 일상 행위만. 직업·성과·외모 관련은 넣지 않는다.
export const SLOT3 = [
  '분리수거한', '설거지한', '일찍 일어난', '참은', '웃어준',
  '챙겨준', '먼저 연락한', '끝낸', '정리한', '물 준',
  '약속 지킨', '안 미룬', '양보한', '기다린', '치운',
  '데려다준', '빨래 갠', '밥 차린', '들어준', '배운',
  '걸은', '덜 산', '사과한', '쉰',
  '이불 갠', '양말 짝 맞춘', '우산 챙긴', '손 씻은',
  '나눠 먹은', '안아준', '인사 먼저 한', '길 알려준',
  '쓰레기 주운', '씨앗 심은', '하늘 한참 본', '별 센',
  '고양이한테 인사한', '동생 봐준', '책 한 장 읽은', '편식 안 한'
];

export const SLOT4 = '상';

export const TOTAL = SLOT1.length * SLOT2.length * SLOT3.length;

export function compose(i1, i2, i3) {
  return SLOT1[i1] + ' ' + SLOT2[i2] + ' ' + SLOT3[i3] + ' ' + SLOT4;
}

export function randomPick() {
  return [
    (Math.random() * SLOT1.length) | 0,
    (Math.random() * SLOT2.length) | 0,
    (Math.random() * SLOT3.length) | 0
  ];
}

// ── 사람 대상 상 ──
// 기획서 08장은 "평가어·사람 대상"을 뺐지만, 사용자 요청으로 모드를 하나 더 둔다.
// 기본은 위의 행동상이고 이쪽은 골라야 나온다.
// 범위 8 × 수식어 16 × 사람 20 = 2,560 조합

export const WHEN2 = [
  '오늘의', '이달의', '올해의', '우리 집에서 제일',
  '세상에서 제일', '지구에서 제일', '우주에서 가장', '은하계에서 제일'
];

export const ADJ2 = [
  '멋진', '아름다운', '다정한', '씩씩한', '귀여운', '따뜻한',
  '든든한', '부지런한', '상냥한', '엉뚱한', '사랑스러운', '용감한',
  '웃기는', '최고인', '못 말리는', '세상에 하나뿐인'
];

export const WHO2 = [
  '엄마', '아빠', '딸', '아들', '언니', '오빠', '누나', '형', '동생', '할머니',
  '할아버지', '이모', '고모', '삼촌', '친구', '짝꿍', '선생님', '나', '우리 강아지', '우리 고양이'
];

// 행동상은 "… 한 상"처럼 띄우고, 사람상은 "엄마상"처럼 붙인다
export const MODES = [
  { key: 'action', label: '행동', labels: ['기간', '수식어', '행위'], slots: [SLOT1, SLOT2, SLOT3], tail: ' 상' },
  { key: 'person', label: '사람', labels: ['범위', '수식어', '사람'], slots: [WHEN2, ADJ2, WHO2], tail: '상' }
];

export function slotsOf(m) { return MODES[m] ? MODES[m].slots : MODES[0].slots; }

// 무대 보드는 첫 줄과 둘째 줄을 나눠 그린다. 그 첫 줄에 해당하는 말.
export function head(m, i) { return slotsOf(m)[0][i]; }

export function composeMode(m, i1, i2, i3) {
  const M = MODES[m] || MODES[0];
  return M.slots[0][i1] + ' ' + M.slots[1][i2] + ' ' + M.slots[2][i3] + M.tail;
}

export function totalOf(m) {
  const s = slotsOf(m);
  return s[0].length * s[1].length * s[2].length;
}

export function randomPickMode(m) {
  const s = slotsOf(m);
  return [(Math.random() * s[0].length) | 0, (Math.random() * s[1].length) | 0, (Math.random() * s[2].length) | 0, m];
}
