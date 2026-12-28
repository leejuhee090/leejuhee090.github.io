from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import os
base=Path(__file__).resolve().parents[2]
def serve(r):
 u=urlparse(r.request.url)
 f=base/u.path.strip('/')
 if f.is_dir():f=f/'index.html'
 if u.hostname=='localhost' and f.is_file():r.fulfill(path=f)
 elif u.path.endswith('/avatar/status'):r.fulfill(json={'enabled':False})
 else:print('missing',u.path);r.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':375,'height':812})
 p.route('**/*',serve);p.set_default_timeout(8000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 session=p.context.new_cdp_session(p)
 session.send('WebAuthn.enable')
 session.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})
 q=p.locator
 p.goto('http://localhost/GCC/')
 q('#landscape[data-garments]').wait_for(state='attached',timeout=10000)
 for name in ['내 캐릭터','뻐꾸기','홈']:
  p.get_by_role('button',name=name,exact=True).click()
  assert p.evaluate('document.documentElement.scrollWidth')<=375
  print(name,p.evaluate("document.documentElement.scrollWidth"))
 p.click('#deviceAccount')
 p.click('#unlock');q('#gate').wait_for(state='hidden')
 p.click('#deviceAccount');assert q('#unlock').inner_text()=='로그아웃'
 p.click('#unlock');p.wait_for_load_state()
 p.get_by_text('다시 로그인',exact=True).wait_for()
 p.click('#unlock');q('#gate').wait_for(state='hidden')
 print('login OK')
 p.get_by_role('button',name='뻐꾸기',exact=True).click()
 p.click('#add');p.fill('#room','TEST');p.fill('#place','서울');p.click('#edit .dark')
 q('#list').get_by_text('TEST').wait_for()
 assert not errors,errors
 print('saved OK')
