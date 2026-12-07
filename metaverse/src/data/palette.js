// 팔레트
//
// 구조가 바뀌었다. 전에는 5색 고정이었지만, 야외 잔디밭 풍경과
// 테마별 복장이 들어오면서 세 묶음으로 나눈다.
//
//   CORE    — 어디서나 안 바뀌는 기준색
//   ENV     — 풍경(잔디·나무·보도·하늘). 테마가 조금씩 바꾼다
//   OUTFIT  — 테마별 복장. 캐릭터 형상은 그대로, 색만 바뀐다
//
// 전체적으로 한 단계씩 밝게 올렸다. 로우폴리는 면이 단순해 음영 정보가
// 적어서, 원래 색이 어두우면 화면 전체가 탁해 보인다.

export const C = {
  navy:  0x5C70A8,   // 남색 — 구조물. 전보다 밝게
  gold:  0xE8C85A,   // 금색 — 스톨·태슬·트로피. 강조
  black: 0x34343A,   // 소프트 블랙 — 가운·학사모. 순검정 금지
  skin:  0xF0CFAE,   // 피부 — 밝게
  ivory: 0xF5EEDC    // 아이보리 — 밝은 면
};

// ── 풍경 ──
export const ENV = {
  grass:     0x93B36A,   // 잔디
  grassDark: 0x7E9D59,   // 잔디 그늘 — 얼룩지게 깔아 단조로움을 덜어낸다
  walk:      0xDAD7CE,   // 보도 — 밝은 회색
  brick:     0xC0786A,   // 보도 대안 — 빨간벽돌
  trunk:     0x8A6F55,   // 나무 줄기
  leaf:      0x6F9A4E,   // 잎 — 초록
  leafWarm:  0xD69A52,   // 잎 — 가을
  building:  0xF2EFE7,   // 멀리 보이는 건물
  hill:      0xC3CFBE    // 먼 언덕
};

// ── 테마별 복장 ──
// 캐릭터는 1종이다. 아래 색만 갈아끼운다.
export const OUTFIT = {

  // 기본 — 유치원 졸업식. 남색 가운에 노란 스톨. 가운색은 피그마 캐릭터에서 뽑았다.
  default: {
    gown:   0x3B435D,
    stole:  0xE8C85A,   // 어깨에 두르는 띠
    cap:    0x2E2E34,
    tassel: 0xE8C85A,
    inner:  0xF5EEDC,
    label:  '졸업 가운'
  },

  // 크리스마스 — 같은 가운에 색만 겨울로
  christmas: {
    gown:   0x3A4152,
    stole:  0xC8503F,
    cap:    0x2E2E34,
    tassel: 0xE8C85A,
    inner:  0xF5EEDC,
    label:  '겨울 가운'
  },

  // 새해 — 한복. 파랑·초록 저고리에 빨강 치마.
  newyear: {
    gown:   0x3F5FA8,   // 저고리 (남)
    gown2:  0x7FC24A,   // 저고리 (여)
    skirt:  0xD2435F,   // 치마
    stole:  0xF4F1E8,   // 동정
    cap:    0x2E2E34,   // 복건
    tassel: 0xD2435F,
    inner:  0xF4F1E8,
    label:  '한복'
  }
};

// 사용자 지정 — 통로 카펫과 무대 커튼
export const CARPET = 0xA8635C;      // 톤다운한 빨강
export const CURTAIN = 0xF5F2EA;     // 흰색
export const CURTAIN_FOLD = 0xE6E1D4;

// 꽃가루 — 빨강 · 파랑 · 노랑 · 초록
export const CONFETTI = [0xD2574F, 0x5C86C8, 0xE8C85A, 0x7FB356];

// ── 크리스마스 장식 ──
// 사용자가 고른 다섯 색. 나무와 잔디는 건드리지 않는다.
export const XMAS = [0x165833, 0x187F42, 0xF88229, 0xE50000, 0x91060D];

// ── 설날 장식 ──
// 오방색 — 청(동) 적(남) 황(중앙) 백(서) 흑(북).
// 원색 그대로 쓰면 로우폴리 화면에서 혼자 튄다. 다른 색들처럼 한 단계 눅였다.
export const OBANG = {
  blue:  0x2E6DB4,
  red:   0xD0453C,
  gold:  0xEFC94C,
  white: 0xF5EEDC,
  black: 0x34343A
};
// 띠에 쓸 때는 흑을 끝에 둔다. 가운데 들어가면 줄이 끊겨 보인다
export const OBANG_ORDER = [OBANG.blue, OBANG.red, OBANG.gold, OBANG.white, OBANG.black];

export const FLOOR = ENV.grass;
export const NAVY_LIT = 0x7389C0;

// 머티리얼 규격 — metallic 0, roughness 0.80~0.86 고정
// envMapIntensity 0 — 하늘 환경맵은 불러온 모델에만 쓴다. 기존 색감은 그대로 둔다.
export const MAT_SPEC = { roughness: 0.84, metalness: 0, envMapIntensity: 0 };
