from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='work/browser/chrome-headless-shell-linux64/chrome-headless-shell',args=['--no-sandbox'])
 pg=b.new_page(viewport=dict(width=int(sys.argv[2]),height=int(sys.argv[3])),locale='ko-KR')
 pg.on('pageerror',lambda e:print('ERROR',e))
 pg.on("console",lambda m:print(m.text[:200]))
 from urllib.parse import urlparse
 from pathlib import Path
 pg.route("**/*",lambda r:r.fulfill(path=Path("deploy"+urlparse(r.request.url).path)))
 pg.goto('http://127.0.0.1:9021/'+sys.argv[1]);pg.wait_for_selector("#expressions .expression:nth-child(5) canvas",timeout=30000);pg.wait_for_timeout(300)
 if len(sys.argv)>4:exec(sys.argv[4])
 pg.screenshot(path="/tmp/deep.png")
