# PIXEL DAY 로컬 CPU 캐릭터 생성

Windows 또는 Linux PC에서 Node.js 20 이상과 CPU용 stable-diffusion.cpp의 sd-cli를 사용합니다. 최신 릴리스에서 FLUX.2 Klein 지원과 CLI 옵션을 확인하세요. PIXEL DAY 공개 사이트와 별개로, 이 서버가 로컬 브라우저에 앱 화면도 제공합니다.

- CPU 실행 파일과 공식 사용법: https://github.com/leejet/stable-diffusion.cpp/releases
- FLUX.2 모델 구성과 명령 예시: https://github.com/leejet/stable-diffusion.cpp/blob/master/docs/flux2.md
- FLUX.2 Klein 4B GGUF: https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF
- 원본 모델 카드 및 Apache 2.0: https://huggingface.co/black-forest-labs/FLUX.2-klein-4B

8B 또는 9B 모델과 섞어 쓰지 말고, 가이드의 Klein 4B용 VAE와 Qwen3-4B 텍스트 인코더를 사용하세요. CPU에서는 RAM 부담을 줄이기 위해 확산 모델과 텍스트 인코더의 호환 GGUF 양자화 파일부터 테스트하세요. 실제 필요 RAM과 실행시간은 파일과 CPU에 따라 다릅니다.

## Windows PowerShell 예시

```powershell
$env:PIXELDAY_SD_CLI = 'C:\pixelday-models\sd-cli.exe'
$env:PIXELDAY_FLUX_MODEL = 'C:\pixelday-models\klein-4b.gguf'
$env:PIXELDAY_FLUX_VAE = 'C:\pixelday-models\flux2_ae.safetensors'
$env:PIXELDAY_FLUX_TEXT = 'C:\pixelday-models\qwen3-4b.gguf'
node avatar-server/server.mjs
```

파일명은 내려받은 실제 파일명으로 바꾸세요. 서버는 기본적으로 저장소의 GCC 폴더를 제공합니다. 별도 위치라면 PIXELDAY_WEB_ROOT에 사이트 폴더 경로를 설정하세요. 포트 기본값은 8788이며, CPU 스레드 수는 PIXELDAY_CPU_THREADS로 지정할 수 있습니다.

브라우저에서 http://127.0.0.1:8788 을 열고 친구 설정에서 사진 속 나만 캐릭터로 만들기를 사용하세요. 인물을 먼저 선택하면 기준 그림체로 다시 그리기 (CPU)가 나타납니다. 생성 후 미리보기를 확인하고 적용하세요.

서버는 루프백 주소에만 바인딩합니다. 생성용 임시 사진은 요청 종료 후 삭제합니다. 로컬 웹과 공개 웹은 브라우저 저장소가 구분되므로 공개 웹에서 쓰던 옷장과 캐릭터가 자동으로 공유되지 않습니다. 현재 CPU 모드에서는 배경 제거가 실패하면 기존 인물 미리보기를 유지합니다.
