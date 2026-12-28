import json
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path('work/pixelday')
folder=base/'figma-sync'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=base/'site'))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
script=(folder/'snapshot.js').read_text()
def save(page,name):
    data=page.evaluate(script)
    data['name']=name
    (folder/f'{name}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
with sync_playwright() as pw:
    exe=str(next(Path('work/browser').glob('*/chrome-headless-shell')).resolve())
    browser=pw.chromium.launch(executable_path=exe,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for width in [390,1160]:
        page=browser.new_page(viewport={'width':width,'height':844},is_mobile=width==390,has_touch=width==390)
        page.goto(url)
        dialog=page.locator('#characterSetup')
        dialog.wait_for()
        if width==390:save(page,'01 머리 길이 모바일')
        dialog.get_by_role('button',name='다음').click()
        if width==390:save(page,'02 머리 스타일 모바일')
        dialog.get_by_role('button',name='다음').click()
        if width==390:save(page,'03 피부색 모바일')
        dialog.get_by_role('button',name='시작하기').click()
        for label,route in [('오늘의 코디','today'),('내 옷장','wardrobe'),('코디 기록','diary')]:
            page.goto(url+'/#'+route)
            page.locator('#'+route).wait_for()
            save(page,label+(' 모바일' if width==390 else ' 데스크톱'))
        page.close()
