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
 expect(page.locator('#itemCount')).to_have_text('37')
 for label,prefix,count in [('상의','상의',5),('아우터','아우터',5),('팬츠','팬츠',5),('스커트','스커트',5),('원피스','원피스',5),('슈즈','슈즈',5),('가방','가방',5),('주얼리','쥬얼리',2)]:
  page.locator('#closetFilters').get_by_role('button',name=label,exact=True).click()
  expect(page.locator('#items .piece')).to_have_count(count)
  for i in range(1,count+1):expect(page.locator('#items .piece').nth(i-1)).to_contain_text(prefix+str(i))
  if label in ['원피스','슈즈','가방','주얼리']:page.locator('#items button').first.click()
 page.locator('nav').get_by_role('link',name='오늘',exact=True).click()
 for name in ['원피스1','슈즈1','가방1','쥬얼리1']:expect(page.locator('#outfitRows')).to_contain_text(name)
 page.reload()
 expect(page.locator('#outfitRows')).to_contain_text('슈즈1')
 page.goto(origin+'/#wardrobe')
 expect(page.locator('#itemCount')).to_have_text('0')
 page.evaluate("""() => {
 const key='pixelday.test.wardrobe.v1', state=JSON.parse(localStorage.getItem(key));
 state.items=state.items.slice(1,20);
 state.items.push({...state.items[0], id:'user-item', name:'직접 추가'});
 state.worn={top:state.items[0].id};
 delete state.photoAccessoriesLoaded;
 localStorage.setItem(key,JSON.stringify(state));
 }""")
 page.goto(origin+'/?profile=test#wardrobe')
 expect(page.locator('#itemCount')).to_have_text('37')
 page.reload()
 expect(page.locator('#itemCount')).to_have_text('37')
 state=page.evaluate("""JSON.parse(localStorage.getItem('pixelday.test.wardrobe.v1'))""")
 assert state['photoAccessoriesLoaded'] and state['worn']['top']=='photo-top-2'
 assert len({x['id'] for x in state['items']})==37
 assert 'user-item' in {x['id'] for x in state['items']} and 'photo-top-1' not in {x['id'] for x in state['items']}
 assert all(x.get('sprite','').startswith('data:image/png;base64,') for x in state['items'])
 print('PASS fresh and existing profiles, all 37 sprites, fitting, persistence, no duplicate or restored item, public isolation')
