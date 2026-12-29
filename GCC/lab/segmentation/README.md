# 물건 픽셀화

> 연구용 원본입니다. Git에는 대용량 타사 vendor 폴더가 제외되어 있습니다. 아래 라이선스와 버전을 확인하고 의존성을 복원한 뒤 실행하세요.

사진 촬영 또는 앨범 선택 → 물건 안쪽 터치 → 픽셀 크기 조절 → PNG 저장. ‘칠해서 추가’와 ‘지우기’로 윤곽을 보정할 수 있습니다. ‘배경 투명’은 같은 크기의 투명 캔버스에 선택한 물건만 남깁니다.

## 웹에서 실행

압축을 풀고 `index.html`, `vendor/`, `licenses/`를 같은 위치에 둔 채 정적 웹 서버에 올립니다. 휴대폰에서는 해당 HTTPS 주소를 기본 브라우저로 여세요. 사진이나 선택 결과를 서버에 보내는 코드는 없습니다. 기기가 지원하면 ‘사진 찍기’가 후면 카메라를 열며, 브라우저에 따라 파일 선택 화면이 열릴 수 있습니다.

PC에서 로컬로 실행할 때는 이 폴더에서 `python -m http.server 8000`을 실행한 뒤 `http://localhost:8000`을 엽니다. Vue 앱에서는 이 폴더를 `public/object-pixelator/`에 복사한 뒤 `/object-pixelator/index.html`로 접근할 수 있습니다. 하위 경로에 배포하는 프로젝트는 배포 기본 경로를 앞에 붙입니다.

서버에 올린 버전은 SDK와 모델을 같은 서버에서 읽습니다. 별도로 제공하는 단일 HTML 실행판은 모델을 파일 안에 포함하고 있어 지원 브라우저에서 파일을 직접 열 수 있습니다. 브라우저가 모델 실행을 지원하지 않으면 수동 칠하기로 보정하거나 물건 전체를 선택할 수 있습니다.

## 처리 방식

모델에는 긴 변 최대 768px의 이미지를 전달하고, 선택 결과를 최대 2,048px의 작업 사진에 대응시킵니다. 블록의 색은 각 블록 안에서 선택된 픽셀만으로 계산합니다. ‘선택 영역 표시’는 편집용 오버레이로, PNG에는 포함되지 않습니다. 결과 PNG의 긴 변은 최대 2,048px입니다.

## 라이선스와 구성 요소

이 예제의 편집 코드, MediaPipe SDK, 아래 지정된 모델은 Apache-2.0 라이선스입니다. 상업적 사용과 수정, 배포가 허용됩니다. 재배포할 때 라이선스 사본과 관련 저작권·고지를 포함하고, 라이선스 대상 파일을 수정했다면 해당 파일에 변경 사실을 표시하세요.

- 편집 코드 (`index.html`) · Apache-2.0. 전문은 `licenses/Apache-2.0.txt`에 있습니다.
- Google MediaPipe Tasks Vision 0.10.14 · npm 배포본에서 가져온 원본 JavaScript 및 WASM입니다. 패키지 정보와 원본 라이선스를 포함합니다. https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.14
- Google MediaPipe MagicTouch float32 v1, Valentin Bazarevsky 및 Ben Hahn · 모델 카드에 Apache-2.0으로 명시되어 있습니다. https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MagicTouch.pdf
- 원본 모델 https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite
- 원본 모델 SHA-256 `e24338a717c1b7ad8d159666677ef400babb7f33b8ad60c4d96db4ecf694cd25`

복구 명령은 이 폴더에서 `sh restore.sh`입니다. npm, curl, tar, shasum과 인터넷이 필요합니다.
