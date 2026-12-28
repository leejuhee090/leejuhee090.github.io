// 단일 메일만 허용한다. 구버전이나 주소 오류 시 공개 터널로 재시도하지 않는다.
export function tunnelArgs(email, version) {
  if (!/^[a-zA-Z0-9_+][a-zA-Z0-9._+-]*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email || ''))
    throw Error('본인 이메일 한 주소만 입력하세요.')
  const match = /^cloudflared version (\d+)\.(\d+)\.(\d+)(?:\s|$)/.exec(version)
  const [, y, m, p] = (match || []).map(Number)
  if (!(y > 2026 || (y === 2026 && (m > 9 || (m === 9 && p >= 2)))))
    throw Error('cloudflared 2026.9.2 이상이 필요합니다.')
  return ['tunnel','--url','http://127.0.0.1:4173','--no-autoupdate','--allowed-mail',email]
}
