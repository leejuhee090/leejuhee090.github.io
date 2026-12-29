from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect
root=Path('work/pixelday')
img=Image.new('RGB',(300,260),'#ece7dc')
ImageDraw.Draw(img).polygon([(92,38),(119,25),(180,25),(207,38),(267,76),(232,132),(206,115),(205,229),(95,229),(94,115),(68,132),(33,76)], fill='#718e78')
img.save(root/'shirt.png')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root/'site'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(Path('work/browser/chrome-headless-shell-linux64/chrome-headless-shell').resolve()),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page.set_default_timeout(20000)
 errors=[]
 page.on('pageerror',lambda e:print(e,flush=True))
 import json
 origin=f'http://127.0.0.1:{server.server_port}'
 page.goto(origin+'/?profile=test#wardrobe')
 expect(page.locator('#testWardrobe')).to_be_visible()
 cats=['top','bottom','outer','dress','shoes','bag','set','jewelry']
 rows=[dict(cat=cat,rank=rank,name=f'테스트 {cat} {rank}',color='#445566',url='https://zigzag.kr/') for cat in cats for rank in range(1,6)]
 page.locator('#testRankingFile').set_input_files({'name':'fixture.json','mimeType':'application/json','buffer':json.dumps(rows).encode()})
 expect(page.locator('#itemCount')).to_have_text('40')
 for label in ['상의','하의','아우터','원피스','슈즈','가방','투피스','주얼리']:
  page.locator('#closetFilters').get_by_role('button',name=label,exact=True).click()
  expect(page.locator('#items .piece')).to_have_count(5)
 page.locator('#closetFilters').get_by_role('button',name='원피스',exact=True).click()
 page.locator('#items button').first.click()
 page.locator('nav').get_by_role('link',name='오늘',exact=True).click()
 expect(page.locator('#outfitRows')).to_contain_text('테스트 dress 1')
 assert page.locator('.avatar-stage .scene').evaluate("e=>getComputedStyle(e).borderRadius")=='30%'
 assert page.locator('.outfit-thumbnail').first.evaluate("e=>getComputedStyle(e).borderRadius")=='30%'
 page.goto(origin+'/#wardrobe')
 expect(page.locator('#itemCount')).to_have_text('0')
 assert page.locator('#testWardrobe').is_hidden()
 print('PASS local profile isolation, 40 synthetic entries, 8 category counts, wearing a dress and radius 30%')
