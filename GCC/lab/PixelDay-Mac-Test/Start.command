#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'if(Number(process.versions.node.split(".")[0])<24) process.exit(1)'; then
 echo "Node.js 24 이상이 필요합니다. https://nodejs.org/"; exit 1
fi
echo '1. 이 맥에서만 통신 점검 (기본)'
echo '2. 외부 휴대폰 통신 점검 (AI 없음)'
echo '3. 외부 휴대폰 수동 처리 (ChatGPT 앱 자동 열기)'
echo '4. 외부 휴대폰 API 자동 생성 (별도 과금)'
read -r -p '번호: ' mode
case "$mode" in
 2|3|4) command -v cloudflared >/dev/null || { echo 'cloudflared 설치가 필요합니다. brew install cloudflared'; exit 1; };;
esac
unset OPENAI_API_KEY
case "$mode" in
 2) set -- --remote ;;
 3) set -- --manual --remote --open-chatgpt ;;
 4) echo 'API 비용이 발생합니다. 하루 최대 125회이며 달러 금액 제한은 없습니다.'
    read -r -p '유료 호출을 승인하면 PAID 입력: ' check
    [[ "$check" == PAID ]] || exit 1
    read -r -s -p 'OpenAI 프로젝트 API 키 (화면에 표시되지 않음): ' OPENAI_API_KEY
    echo; [[ -n "$OPENAI_API_KEY" ]] || exit 1
    export OPENAI_API_KEY; set -- --live --remote ;;
 *) set -- ;;
esac
echo '종료하려면 Control + C. 전원에 연결하고 화면 덮개를 열어 두세요.'
exec caffeinate -i node server.mjs "$@"
