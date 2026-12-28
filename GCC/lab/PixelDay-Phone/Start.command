#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
node -e 'if(Number(process.versions.node.split(".")[0])<24) process.exit(1)' || { echo 'Node.js 24 이상이 필요합니다.'; exit 1; }
unset OPENAI_API_KEY
echo 'id01 · 샘플 한 장 송수신 · AI 꺼짐 · 종료 Control+C'
IFS= read -rs -p '본인 이메일 한 주소만 입력하세요 (입력 숨김) ' PD_OWNER_EMAIL
echo
export PD_OWNER_EMAIL
exec caffeinate -i node server.mjs --remote
