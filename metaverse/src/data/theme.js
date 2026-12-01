// 계절 테마 — 시즌마다 갈아끼운다.
// 구조물(벽·무대·의자)은 고정이고 장식과 색조만 바뀐다.
//
// 규칙
//   · 팔레트 5색은 어느 테마에서도 바뀌지 않는다. 가운·피부·학사모는 늘 같다.
//   · 테마가 바꾸는 것은 장식 · 하늘색 · 조명색 · 꽃가루색 · 문구뿐이다.
//   · 장식 모델은 미리 다 만들어 두고 visible 로만 켜고 끈다.

export const THEMES = {

  default: {
    label: '기본',
    sky:   ['#9FC2E4', '#D3E3F0', '#F0F2E8'],
    light: 0xfff6e2,
    confetti: ['#D9B96A', '#EEE5CD', '#4F6196'],
    ground: 0x93B36A,
    banner: '시상식장',
    greeting: '오늘도 별것 아닌 일로 상을 받는 자리입니다'
  },

  christmas: {
    label: '크리스마스',
    sky:   ['#8FA6C8', '#C3D2E2', '#EFEDE4'],
    light: 0xffe8d0,
    confetti: ['#D9B96A', '#EEE5CD', '#EEE5CD'],   // 눈처럼 아이보리를 늘린다
    ground: 0x9DB97A,
    banner: '올해 마지막 시상식',
    greeting: '한 해 동안 아무도 몰라준 일들을 모아 상을 드립니다'
  },

  newyear: {
    label: '새해',
    sky:   ['#A8C6E6', '#D6E3EE', '#F2F0E6'],
    light: 0xfff2dc,
    confetti: ['#D9B96A', '#D9B96A', '#EEE5CD'],   // 금색을 늘린다
    ground: 0x93B36A,
    banner: '새해 첫 시상식',
    greeting: '양의 해입니다. 올해는 더 사소한 일로 상을 받으시길'
  }
};

export const THEME_ORDER = ['default', 'christmas', 'newyear'];

export function getTheme(name) {
  return THEMES[name] || THEMES.default;
}

// 날짜로 자동 선택. 운영에서는 서버가 정하지만 프로토에서는 여기서 고른다.
export function themeForDate(d) {
  const m = (d || new Date()).getMonth() + 1;
  const day = (d || new Date()).getDate();
  if (m === 12 && day >= 10) return 'christmas';
  if (m === 1 && day <= 20) return 'newyear';
  return 'default';
}
