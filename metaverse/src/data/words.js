// 상 이름 조합 — 01 기획서 08장
// 사용자는 글자를 입력하지 않는다. 네 칸을 골라 문장이 완성된다.
// 4 × 10 × 24 = 960 조합

export const SLOT1 = ['오늘의', '이번 주', '이달의', '올해의'];

// 부사·태도만. 평가어('훌륭하게')는 넣지 않는다.
export const SLOT2 = [
  '아무도 모르게', '묵묵히', '끝까지', '어쩌다', '세상에서 제일',
  '기어이', '별 수 없이', '조용히', '하루도 안 빼고', '내키지 않아도'
];

// 일상 행위만. 직업·성과·외모 관련은 넣지 않는다.
export const SLOT3 = [
  '분리수거한', '설거지한', '일찍 일어난', '참은', '웃어준',
  '챙겨준', '먼저 연락한', '끝낸', '정리한', '물 준',
  '약속 지킨', '안 미룬', '양보한', '기다린', '치운',
  '데려다준', '빨래 갠', '밥 차린', '들어준', '배운',
  '걸은', '덜 산', '사과한', '쉰'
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
