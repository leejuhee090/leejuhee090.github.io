#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'if(Number(process.versions.node.split(".")[0])<24) process.exit(1)'; then
 echo "Node.js 24 이상이 필요합니다. https://nodejs.org/"; exit 1
fi
echo '1. 이 맥에서만 통신 점검 (기본)'
echo '2. 외부 휴대폰 통신 점검 (AI 없음)'
echo '3. 계정별 폴더 자동 수신·전달 (ChatGPT 직접 생성)'
echo '4. 맥북에서만 폴더 테스트 (외부 접속 없음)'
read -r -p '번호: ' mode
case "$mode" in
 2|3) command -v cloudflared >/dev/null || { echo 'cloudflared 설치가 필요합니다. brew install cloudflared'; exit 1; };;
esac
unset OPENAI_API_KEY
case "$mode" in
 2) set -- --remote ;;
 3) set -- --manual --remote --open-chatgpt ;;
 4) set -- --manual --open-chatgpt ;;
 *) set -- ;;
esac
echo '종료하려면 Control + C. 전원에 연결하고 화면 덮개를 열어 두세요.'
exec caffeinate -i node server.mjs "$@"
