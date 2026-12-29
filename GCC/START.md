# PIXEL DAY · GCC 작업을 이어받는 곳

**[지금 복사해 시작할 작업지시와 통과·실패별 후속 단계](docs/NEXT.md)**

2026-12-29 인계 · 현재 개발 브랜치 `gcc/room31-20261228` · 운영 main과 별개

## 새 맥북 또는 다른 컴퓨터

Git과 Node.js 24 이상이 있는 터미널에서 다음 순서로 진행한다. ZIP 다운로드만 하면 Git 훅과 이력이 없으므로 Git 복제를 권장한다.

```sh
git clone --branch gcc/room31-20261228 https://github.com/leejuhee090/leejuhee090.github.io.git pixel-day
cd pixel-day
git status --short --branch
node GCC/tools/start.mjs --install
node GCC/tools/check.mjs
```

이미 복제했다면 먼저 수정 중인 파일과 브랜치를 확인한다. 사용 중인 수정본을 덮지 않는다. 다음 작업부터 매번 `node GCC/tools/start.mjs`를 실행한다. 편집 전 문서 확인과 로컬 훅은 [작업 규칙](../AGENTS.md)을 따른다. 이 문서와 팀 문서를 읽은 뒤 현재 요청을 수행한다.

- [팀별 역할·질문·승인·재보고](docs/team.md) · [서비스 기획·결정·남은 일](docs/planning.md)
- [디자인·두 종류의 캐릭터](docs/design.md) · [개발·맥북·외부 연결](docs/development.md)
- [마케팅·제휴](docs/marketing.md) · [비용·가격 판단](docs/finance.md)
- [버전별 소스와 복구 범위](docs/versions.md) · [기존 GCC 웹 운영](README.md) · [캐릭터 변경 이력](avatar-history/README.md)

[운영 GCC](https://leejuhee090.github.io/GCC/) 우측 상단 로그인은 기기 내 화면 잠금이다. 맥북 외부 시험에는 맥북에서 발급한 초대 링크를 사용한다.

## 지금 이어 할 한 가지

본인 휴대폰에서 외부 접속을 검증한다. 첫 계정만 활성화한다. 실제 맥북 설치, LTE/5G 접속, 테스트 사용자 초대, API 호출은 확인되지 않았다. 로컬 모의 검사를 통과해도 외부 접속 성공으로 표시하지 않는다.

1. Mac에서 Node.js와 cloudflared 2026.9.2 이상를 확인한다. [휴대폰 실행 안내](lab/PixelDay-Phone/README.md)에 따라 `bash GCC/lab/PixelDay-Phone/Start.command` 실행. 관리자는 맥북에서만 접속한다. 새 공개판의 비밀번호는 실행 때마다 생성되고 재발급 때도 바뀐다.
2. 본인 이메일 한 주소로만 Cloudflare PIN 인증 후 id01 초대 링크와 임시 비밀번호로 휴대폰에서 로그인한다. 관리자에서 마지막 접속 시각을 확인한다. 내장 샘플 한 장 반환, 계정 격리, 재발급 후 이전 링크 거부, 종료 후 외부 연결 중단까지 확인한다. 실제 비밀번호나 개인 링크를 Git에 적지 않는다.
3. 통과하면 관리자 직접 처리 버전에서 한 계정으로 사진 인계와 삭제를 확인한 뒤 5인 단계로 옮긴다. 방금 만든 Phone 계정은 다른 시험판과 별개다.

## 검토 기준과 상태

- 확정된 테스트 범위는 옷 등록 → 실사 피팅 → 저장. 무광고, 예산 0원. 자동 분류 10장과 같은 인물의 피팅 3종. 사진 1장과 4장 비교부터 진행한다. 품질은 세 기준 동일 비중, 가격은 나중에 결정한다.
- 코드 확인 완료 범위는 기존 옷 37개·날씨 예시 12개·설정·관리자·저장·기장, Type 2 공유 렌더러, 홈에 통합한 세 탭과 브라우저 패스키, 로컬 통신 모의 시험이다. 실사 AI 자동 피팅, 네이티브 위젯과 실제 친구 공유는 미완료다. 개발판의 사진 등록 보정·실측 비교·로컬 파일 백업·친구 위젯 모의·전화 서버 재시도는 [GCC 30 검수와 미완료 범위](docs/development.md)에서 이어받는다. 방 편집 개발판도 같은 개발 문서의 GCC 31에 사용 흐름과 미완료 범위를 기록한다.
- 사용자 답변 5개는 시험 방향을 정한 기록이다. 전체 기능 검수 승인, 외부 공개, 유료 전환 승인을 의미하지 않는다.
- 새로 검증한 결과는 이 파일의 다음 작업과 해당 팀 기록에 함께 반영한다. 주간 검토에서는 Git 변경분과 문서 차이를 기능별로 보고한다. 예약이 실제 활성화됐다고 가정하지 않는다.

## 화면 열기

저장소 루트에서 `python3 -m http.server 8080 --bind 127.0.0.1` 실행 후 같은 기기에서 확인한다. Mac 시험 서버와 달리 이 명령은 개발 화면 열람 전용이다.

[기본 홈](http://127.0.0.1:8080/GCC/) · [관리자](http://127.0.0.1:8080/GCC/admin.html) · [세 탭](http://127.0.0.1:8080/GCC/avatar-history/17-tabs/index.html) · [나 헤어 비교](http://127.0.0.1:8080/GCC/lab/avatar/index.html) · [검토서](http://127.0.0.1:8080/GCC/lab/PIXEL-DAY-Review-5of5.html) · [개발 흐름도](http://127.0.0.1:8080/GCC/lab/flows/PIXEL_DAY_GCC_flows.html)

- GCC 32의 [3D 방 시험판](lab/RoomWalkingReview/README.md)은 홈에서 저장한 방으로 진입하는 로컬 검토 기능이며 승인 아바타/외부 친구 동기화는 별도다.

- GCC 34의 [로컬 3D 동행 검수](lab/RoomLiveReview/README.md)는 저장 방과 현재 착장 근사 모델을 실제로 연결하고 승인 친구와의 동시 보행을 두 로컬 브라우저에서 확인했다. 최종 아트, 실제 외부 기기와 운영은 별도 확인한다.

- GCC 35는 [입체형 모델 검수](lab/RoomWalkingReview/README.md)와 [친구 외형 동의](lab/RoomLiveReview/README.md), 기기 성능 진단을 추가한다. 기존 기본 디자인을 승인 전에 교체하지 않는다. 실제 iPhone과 외부 접속은 아직 검증하지 않았다.

- GCC36 [아바타 디자인 목록](avatar-catalog.html)을 통해 기존과 신규 검수 후보를 비교한다. Type2 전체 인상/Type3 첫 얼굴을 사용자가 지정했으며 신규 입체 아트·옵션 구현은 후속 기록을 따른다.


- GCC 37은 선택적 의상 뒷면 사진과 37종 데이터 자동 뒷면 규칙을 연결한다. 2D와 3D가 공동 밑단 기준을 쓰도록 수정했으며 원본 D3-A Blender와 실제 가변 의상 검수판은 분리한다. 자세한 범위와 재현은 [의상 뒤쪽 검수](docs/development.md)를 따른다.

- GCC 38 [관리자 검수 작업공간](docs/admin-review.md)에서 바디·관절, 3D 품질 검수표 및 의상 뒷면 정책을 확인한다. 신규 기능의 관리자 확인 화면도 함께 작업한다.

- GCC 39 원본 바디 위 37종 입체 후보 검수. 관리자에서 전체 품목의 3D 개선표/선택 및 헤어·관절 표시가 가능하다. 원본 자산을 별도 설치해 확인하며 복합 의상, 실제 사진 및 iPhone 검수는 남아 있다.
