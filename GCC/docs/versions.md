# 작업 기록과 공개 보관 범위

번호는 작업을 다시 찾기 위한 순번이다. 복원 커밋 작성 시각과 실제 작업 시각이 다르다. 커밋 기록은 [브랜치 이력](https://github.com/leejuhee090/leejuhee090.github.io/commits/gcc/avatar-history-20261228/)에서 확인한다.

## 버전과 파일

| 단계 | 보관 내용 | 재개 방법 |
|---|---|---|
| 초기 | [초기 제품 기획](history/PIXEL_DAY_MVP.md), [픽셀 기준](history/PIXEL_DAY_character_spec.md), [옛 소스 패치](../lab/legacy/1888c16.patch) | 과거 비교용. 기존 패치는 해당 커밋의 별도 복제본에서만 검토 |
| 01–16 | [Type 2 → 3 → 3.5 복귀 → Satin → 30종 → 결 → 웹툰 → 잔머리 정리](../avatar-history/README.md) | 각 행에 미리보기·스크립트 유무 표시. 실험용 조형 소스는 [sculpt](../lab/sculpt/) |
| 17 | [세 탭 원본](../avatar-history/17-tabs/index.html) | 기존 홈을 열고 나와 뻐꾸기 비교. 예시 아바타, 비용 계산과 로컬 약속 폼 |
| 18 | [v1](../lab/PIXEL-DAY-Review.html) → [v2](../lab/PIXEL-DAY-Review-v2.html) → [v3](../lab/PIXEL-DAY-Review-v3.html) → [응답 5개](../lab/PIXEL-DAY-Review-5of5.html) | 자동 저장, 하단 팝업, 임시 사본과 제출본. 사용자 최종 회신은 [팀 문서](team.md) 기준 |
| 19 | [Mac-Test](../lab/PixelDay-Mac-Test/README.md) | 모의·직접·API 모드를 비교한 초기판. 유료 4번 제외 |
| 20 | [Folders](../lab/PixelDay-Folders/README.md) | 개인 요청 폴더 수신과 결과 전달. ChatGPT 앱 조작과 다운로드는 직접 진행 |
| 21 | [Phone](../lab/PixelDay-Phone/README.md) | 1인 외부 연결 전용. 개인 보관본과 달리 공개판 비밀번호는 런타임 생성 |
| 22 | [공통 렌더러](../studio120.js), [기장](../hem.js), [관리자](../admin120.js), [표본 ID](../lab/cases.json) | Type 2 전환 시 모듈 URL이 달라 기장 미리보기의 헤어 배열이 비었던 오류를 같은 모듈 참조로 해결 |
| 23 | [개발 흐름 27개](../lab/flows/PIXEL_DAY_GCC_flows.html), [원문](../lab/flows/flows.txt), [편집 벡터](../lab/flows/PIXEL_DAY_GCC_Figma_vectors.zip) | 초기 상태 기준. layout.py·export.py와 그룹 JSON 보관. 새 탭·서버 분기는 후속 반영 |
| 24 | [정면 헤어 비교 소스](../lab/avatar/index.html) | 가로 3칸의 개인용 헤어 시트를 기기에서 직접 선택한다. 긴 머리·단발·묶음 전환과 선택 저장. 실시간 생성 기능은 없음 |
| 25 | [영역 분리](../lab/segmentation/README.md), [회귀 검사 원본](../lab/legacy/), [화면 캡처](../lab/flows/capture.py) | 보관용. 오래된 로컬 경로와 당시 화면 구조를 먼저 확인한다 |
| 26–27 | [작업 시작](../START.md), [다음 지시](NEXT.md), [팀 운영](team.md) | 문서 검사, 로컬 훅, 테스트와 주간 검수 절차 |
| 28 | [본인 휴대폰 시험](../lab/PixelDay-Phone/README.md) | 이메일 PIN 필수, id01 전용, 내장 샘플 1장. 실제 외부 접속 확인 대기 |
| 29 | [GCC](../index.html) · [탭과 로그인](../navigation.js) | 기존 홈에 하단 3탭과 브라우저 패스키를 연결했다. 맥북 초대 계정은 별도다. |
| 30 | [다섯 기능 개발판](development.md) · [다음 인계](NEXT.md) | 개발 HEAD dce576b4 위에 사진 등록 보정·실측·백업·모의 친구 위젯·전화 재시도를 통합했다. Type 2 소스 및 옷장 데이터 버전 38 유지, 운영 배포·실기기 확인과 구별한다. |
| 31 | [룸 스튜디오](../room-editor.js) · [방 스키마](../room-model.js) · [개발 검수](development.md) | 9a8ba0a1 개발판 기반. 독립 레이어 방 편집·로컬 저장/취소·백업 연동, 반응형 208개 상태 검사, 기존 옷장/캐릭터 유지. [로컬 초대 방문](../lab/RoomVisitReview/README.md) 별도 검수. 운영 배포/이동 엔진과 구별한다. |

| 32 | [3D Walking Lab](../lab/RoomWalkingReview/README.md) · [방 진입 검수](../tests/room-walk-bridge.cjs) | 실제 3D 방과 임시 보행 모델, 키보드/터치·충돌·카메라. 홈의 저장한 방을 전달하며 기존 데이터 유지. 실제 아바타·동시보행·실기기 미확인. |
| 33 | [모델 교체 및 보행](../lab/RoomWalkingReview/AVATAR-ADAPTER.md) · [의상 연동 검수](../tests/room-avatar-bridge.cjs) | 가속/정지/회전·조이스틱, 확대, 기존 정면·착장 ID를 3D 근사 모델에서 표시, 교체형 관절 규격. 정식 모델·실기기·외부 동행 미검증. |
| 34 | [3D 초대 동행](../lab/RoomLiveReview/README.md) | 로컬 실제 두 웹 브라우저에서 홈 저장 방/현재 착장 3D 근사 모델과 초대 친구 동시 이동, 나가기/철회 검증. 실제 외부 친구/기기, 개인 외형 전달 및 운영 미검증. |
| 35 | [입체형 검수 후보](../lab/RoomWalkingReview/VOLUMETRIC-REVIEW.md) · [외형 동의 시험](../lab/RoomLiveReview/README.md) | 모델 교체/각도 검수, 자원 재활용·정리, 동의한 허용 공용 옷 ID와 기장/공통 색 공유. 최종 디자인, 개인 등록 옷 및 외부 기기 미검증. |
| 36 | [아바타 목록](../avatar-catalog.html) · [입체 v2](../lab/RoomWalkingReview/VOLUMETRIC-V2-REVIEW.md) | 기존 디자인·헤어 기록과 실행 후보 구분, 22개 목록, 공용 3D 진입, v2 별도 어댑터. 최종 모델 교체·실기기 미검증. |

## 보관 원칙

- 공개 저장소에는 재사용 코드·비식별 기획·검토 시안·검증 항목을 둔다. 원본 셀카, 개인 얼굴이 포함된 실사 결과와 HTML, 제3자 의류 원본, 만화 원화, 외부 서비스 로그인과 연락처는 별도다. 과거 개인 결재 사본은 응답이 담긴 버전만 검토 대상으로 사용한다.
- 개인 Library에서 PIXEL-DAY-Me-Front.html과 세 가지 헤어스타일 살롱 시트.png를 찾아 같은 기기에서 열 수 있다. 1인 얼굴·피부색 적용 → 눈코입만 → 얼굴형 포함 정면 보정과 헤어 분리 순으로 시험했다. 새로운 환경에서 원본이 없으면 소유자가 허용한 대체 시트로 UI만 검사한다. 공개 서버에 개인 시트를 넣지 않는다.
- PIXEL-DAY-Test-Pack.zip 내 10장과 원본 자료는 사용 권한이 있는 로컬 경로에서만 대조한다. 해당 ZIP의 파일명은 cases.json 기준이다. 개인 자료와 원시 DB를 저장소에 복사하지 않는다.
- 초기 Blender 장면·전체 ZIP·스크린샷·임시 결과·외부 라이브러리·모델 파일은 모두 Git에 있는 것이 아니다. 과거 조형 스크립트는 작업 경로와 Blender 버전에 의존한다. 현재 앱 검사에서 자동 실행하지 않는다. 흐름도 PDF는 원문과 HTML로 다시 확인할 수 있다. Figma 서비스 내부 파일, 팀 이전·원본 삭제, 디자인 동기화는 별도 확인이 필요하다.
- 새 단계는 브랜치와 변경 이유, 수정 파일, 비교 링크, 실제 검사와 미실행 범위, 다음 행동을 기록한다. 과거 흐름은 지우지 않고 새 행을 추가한다. 기존 커밋 수정과 강제 푸시를 피한다. 잘못 반영된 커밋은 후속 수정 또는 검토 후 되돌리기 커밋으로 복구한다.


### GCC 37 개발 검수 (2026-12-29)

- 37개 의상/소품 뒷면 규칙, 뒷면 이미지 선택 및 보존, 공통 기장 좌표 및 연속 치마 메시를 검토한다.
- 얼굴 기준은 D3 얼굴/헤어 실험 A(왼쪽, 올리브 눈·파란 실핀), 원본 `look1.blend`. D4 토끼 귀와 혼동 금지. 새로운 아트 및 운영 배포 승인 전 기존 기본 모델 보존.

### GCC 38 관리자 검수 화면 (2026-12-29)

바디·관절 탭, 37종 및 실제 원본 바디 입체 개선 검수표 구분, 후면 규칙 필터, 비공개 3D 회전 및 의상 선택 검수 기능. 파일이 없는 공개 dev에서는 로컬 이미지 불러오기만 제공하고 원본 데이터는 별도 비공개로 유지.

### GCC 39 원본 바디 37종 입체 후보

원본 D3-A 얼굴/몸체와 기존 3종 Blender 메시에 34종 실제 기하학적 의상·소품 후보를 추가. 실제 동일 리그에서 37종 개별 검토, 148컷 및 관리자 선택. 원본 GLB/검수표는 비공개 자료로 유지; 운영 배포와 모든 포즈/복합 레이어드 검수는 별도.
