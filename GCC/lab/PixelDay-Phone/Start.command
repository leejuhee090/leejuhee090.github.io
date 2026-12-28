#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'if(Number(process.versions.node.split(".")[0])<24) process.exit(1)'; then
 echo "Node.js 24 이상이 필요합니다. https://nodejs.org/"; exit 1
fi
echo "id01 외부 폰 테스트 · 사진 통신 점검 전용 · GPT 호출 없음"
mode=2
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
