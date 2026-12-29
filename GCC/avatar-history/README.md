# PIXEL DAY · 캐릭터 변경 기록

**얼굴은 [Type 3.5 Satin](12-satin/view.webp), 헤어는 [잔머리를 정리한 웹툰 6종](16-clean/view.webp)** 을 다음 작업의 기준으로 둡니다. 실제 서비스 적용 여부와 시안의 채택 여부는 별개입니다.

[현재 헤어 6종](16-clean/view.webp) · [이전 헤어 6종](15-webtoon/view.webp) · [30종 비교](13-hair30/view.webp)

![현재 시안](16-clean/view.webp)

## 작업 순서

번호는 원본 제작 순서입니다. 이전 작업을 복원해 기록한 커밋이므로 Git 작성 시각은 원래 작업 시각과 다릅니다.

| 단계 | 미리보기 | 보관한 자료 |
|---|---|---|
| [01-type2](./01-type2/) | [Type 2 · 모듈형 얼굴과 몸](./01-type2/view.webp) | 머리·몸통·몸 전체 레이어 PNG |
| [02-type3](./02-type3/) | [Type 3 · 새 얼굴과 전신 비율](./02-type3/view.webp) | 전신 비교 이미지 |
| [03-anime](./03-anime/) | [애니 표정과 입술](./03-anime/view.webp) | 표정 비교 이미지 |
| [04-cut](./04-cut/) | [Type 3.1 · 헤어 구역과 얼굴 간격](./04-cut/view.webp) | 앞머리와 두상 구조 이미지 |
| [05-32](./05-32/) | [Type 3.2 · 명암과 턱선 실험](./05-32/view.webp) | 정면 이미지 |
| [06-33](./06-33/) | [Type 3.3 · 유아 비율 실험 제외](./06-33/view.webp) | 비교 이미지 |
| [07-34](./07-34/) | [Type 3.4 · 눈매와 얼굴형 조정](./07-34/view.webp) | 정면·사선 이미지 |
| [08-35](./08-35/) | [Type 3.5 · 도톰한 입술](./08-35/view.webp) | 얼굴 SVG |
| [09-36](./09-36/) | [Type 3.6 · 입체 구조 실험](./09-36/view.webp) | Blender 수정 코드 |
| [10-37](./10-37/) | [Type 3.7 · 눈코입 간격 실험](./10-37/view.webp) | Blender 비율 조정 코드 |
| [11-restore](./11-restore/) | [Type 3.5 복귀 · 3.6과 3.7 제외](./11-restore/view.webp) | 08번과 동일한 기준 이미지 |
| [12-satin](./12-satin/) | [Type 3.5 Satin · 얼굴 기준 확정](./12-satin/view.webp) | 얼굴·입술 마스크 SVG와 재질 코드 |
| [13-hair30](./13-hair30/) | [기장별 헤어 30종](./13-hair30/view.webp) | 30종 비교 이미지 |
| [14-strands](./14-strands/) | [Hair Curves 5종](./14-strands/view.webp) | Blender 헤어 생성 코드 |
| [15-webtoon](./15-webtoon/) | [웹툰 SVG 6종](./15-webtoon/view.webp) | 초기 웹툰 생성기와 공통 기본 이미지 |
| [16-clean](./16-clean/) | [잔머리 정리와 레이어 분리](./16-clean/view.webp) | 잔머리 정리 생성기 |

## 다시 열기

각 행의 미리보기는 원본에서 변환한 WebP입니다. 전체 Blender 프로젝트 및 대용량 ZIP은 이 브랜치에 포함하지 않았습니다. 09, 10, 12, 14번의 스크립트는 당시의 Blender 장면 및 로컬 경로에 의존합니다.

15번과 16번은 각 폴더에서 `mkdir -p assets && node art.cjs`를 실행하면 헤어 앞뒤 SVG와 색상표가 생성됩니다. 각 번호의 back.svg, 15번 폴더의 base.webp, front.svg 순서로 같은 크기에 포갭니다. 사용자 업로드 사진과 만화 레퍼런스는 포함하지 않았습니다.


## 17 · 홈 / 내 캐릭터 / 뻐꾸기

저장소 루트에서 `python -m http.server 8080` 실행 후 [세 탭 열기](http://localhost:8080/GCC/avatar-history/17-tabs/index.html). 홈은 기존 GCC를 iframe으로 표시합니다. 내려받은 단일 HTML은 홈 캡처를 사용합니다. 탭은 tabs 배열 및 main 영역을 추가해 확장합니다.

- 내 캐릭터는 생성해 둔 가상 인물과 웹툰 시안의 전환 예시입니다. 얼굴과 의상 동기화, OS 위젯, 자동 피팅은 미연결입니다. 사진 압축 테스트는 로컬에서만 처리합니다.
- 뻐꾸기는 예시 방과 기기 내 약속 편집 기능입니다. 초대와 서버 공유는 없습니다. 날씨 버튼은 도시 좌표로 Open-Meteo 예보를 요청합니다. 상용 배포 전에 날씨 이용 조건과 접근 권한을 확인하세요.
- 비용 계산은 [알리바바 국제 리전 단가](https://docs.modelstudio.console.alibabacloud.com/en/model-studio/qwen-image-3-0)를 가정한 예시입니다. API 키나 과금 연동은 없습니다.
- 후속 설계에서는 옷 원본은 기기에 보관하고 요약 정보와 썸네일로 추천합니다. 사용자가 고른 최종 착장에만 별도 동의를 받아 압축본을 전송합니다. 사용자별 캐릭터 버전, 옷 ID와 수정 버전, 착용 순서, 포즈, 모델 버전으로 캐시를 분리하고 삭제 요청 시 연관 캐시도 지웁니다.

## 복원 커밋
- [01-type2](https://github.com/leejuhee090/leejuhee090.github.io/commit/c19fe56d1de7c5e3faac284dcfb69b429e549dd5)
- [02-type3](https://github.com/leejuhee090/leejuhee090.github.io/commit/0cd40a999d02539366f18dba8ed6be9218020d1e)
- [03-anime](https://github.com/leejuhee090/leejuhee090.github.io/commit/4c11a428cfe01a73e3414ccaa53a472bfe8d6af5)
- [04-cut](https://github.com/leejuhee090/leejuhee090.github.io/commit/eda5b7fb5de5272f7a5ff9b1de600e08fa839bf1)
- [05-32](https://github.com/leejuhee090/leejuhee090.github.io/commit/4c9b457fb992a898bc99ee043ff7ad78ad46c6f9)
- [06-33](https://github.com/leejuhee090/leejuhee090.github.io/commit/83fde7a78d9ad0e7ad971cb9427dba259ee106fc)
- [07-34](https://github.com/leejuhee090/leejuhee090.github.io/commit/c42e63fd0a75f0771325c32537641a7f053bc990)
- [08-35](https://github.com/leejuhee090/leejuhee090.github.io/commit/f5b595e710a2bcd1c872849672c2c7e3e3f17934)
- [09-36](https://github.com/leejuhee090/leejuhee090.github.io/commit/62cc016e87be2f6fc3f6ca9c835805032486c842)
- [10-37](https://github.com/leejuhee090/leejuhee090.github.io/commit/c08e6bc76dff5f21587726a8c128c93d17dd3065)
- [11-restore](https://github.com/leejuhee090/leejuhee090.github.io/commit/4c142ddf18ee9a1fb98e4d9da631258ee6c41cd3)
- [12-satin](https://github.com/leejuhee090/leejuhee090.github.io/commit/b7edb7bbebbfbb050cfde1044b9e73ff0c6af66b)
- [13-hair30](https://github.com/leejuhee090/leejuhee090.github.io/commit/0f5821a1478489cb27abb127cfb7010ad768b387)
- [14-strands](https://github.com/leejuhee090/leejuhee090.github.io/commit/39b2dd3d36b0003705de1140f54cfd81dca649b0)
- [15-webtoon](https://github.com/leejuhee090/leejuhee090.github.io/commit/b730b1157a0bb8316b1942b00d155b877537ea11)
- [16-clean](https://github.com/leejuhee090/leejuhee090.github.io/commit/296ee18a87acc49f60511fe7c366c5cb5644a829)
