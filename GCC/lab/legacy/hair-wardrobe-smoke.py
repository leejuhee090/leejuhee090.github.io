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
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 expect(page.locator('#temperature')).to_have_text('18°')
 expect(page.locator('#paletteTabs button')).to_have_count(9)
 expect(page.locator('#outfitRows')).to_contain_text('파란 줄무늬 셔츠')
 assert page.locator('#paletteTabs button').all_text_contents()==['상의','하의','아우터','신발','가방','날씨용품','모자','주얼리','목도리']
 page.locator('#paletteTabs').get_by_role('button',name='모자').click()
 expect(page.locator('#clothingPalette')).to_contain_text('모자')
 expect(page.locator('#homeAvatarEmpty')).to_be_visible()
 expect(page.locator('#landscape')).to_be_hidden()
 page.get_by_role('link',name='내 옷장',exact=True).click()
 for name in ['내 단발','다른 스타일']:
  page.locator('#addHair').click()
  page.locator('#partsFile').set_input_files('upload/image(3).webp')
  expect(page.locator('#partsHairControls')).to_be_visible()
  page.locator('#partsHairName').fill(name)
  page.locator('#extractHair').click()
  expect(page.locator('#storeHair')).to_be_enabled(timeout=30000)
  page.locator('#storeHair').click()
  expect(page.locator('#hairWardrobe')).to_contain_text(name)
 assert page.locator('#hairWardrobe img').count()==2
 assert page.locator('#fittingCanvas').is_hidden()
 page.locator('#hairWardrobe .piece').last.get_by_role('button',name='적용').click()
 expect(page.locator('#fittingCanvas')).to_be_visible()
 page.reload()
 expect(page.locator('#hairWardrobe')).to_contain_text('다른 스타일')
 assert page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance.hair.sprite.startsWith('data:image/png')")
 print('PASS independent named hair sprites, store without wearing, choose and reload')
