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
 page.locator('#settingsButton').click()
 page.locator('#customSpriteFile').set_input_files(root/'shirt.png')
 expect(page.locator('#toast')).to_contain_text('내 캐릭터를 저장했어요')
 page.locator('#settingsDialog [data-close]').click()
 expect(page.locator('#landscape')).to_be_visible()
 assert page.evaluate("document.querySelector('#landscape').toDataURL()===document.querySelector('#fittingCanvas').toDataURL()")
 page.locator('#settingsButton').click()
 page.locator('#openParts').click()
 page.locator('#partsFile').set_input_files('upload/image(3).webp')
 expect(page.locator('#partsPhoto')).to_be_visible()
 page.locator('#partType').select_option('hair')
 page.locator('#extractHair').click()
 expect(page.locator('#partsStatus')).to_contain_text('미리보기에 추가했습니다',timeout=30000)
 page.locator('#partsApply').click()
 page.reload()
 page.locator('#settingsButton').click()
 assert page.locator('#savedHair option').count()==2
 assert page.evaluate("Boolean(JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance.baseSprite)")
 page.locator('#settingsDialog [data-close]').click()
 page.evaluate("""() => {const d=JSON.parse(localStorage.getItem('pixelday.web.v1'));d.items.push({id:'test-hat',cat:'hat',name:'테스트 모자',color:'#b57036',season:'test'});localStorage.setItem('pixelday.web.v1',JSON.stringify(d))}""")
 page.reload()
 expect(page.locator('#landscape')).to_be_visible()
 def pixels():
  return page.locator('#landscape').evaluate("c=>Array.from(c.getContext('2d').getImageData(0,60,123,51).data)")
 lower=pixels()
 page.locator('#paletteTabs').get_by_role('button',name='모자',exact=True).click()
 page.locator('#clothingPalette').get_by_role('button',name='테스트 모자').click()
 expect(page.locator('#outfitRows')).to_contain_text('테스트 모자')
 assert lower==pixels()
 assert page.evaluate("document.querySelector('#landscape').toDataURL()===document.querySelector('#fittingCanvas').toDataURL()")
 page.locator('#settingsButton').click()
 page.locator('#switchAvatar').click()
 page.locator('#savedHair').select_option('0')
 page.locator('#hairFinish').select_option('pony')
 page.locator('#applyHair').click()
 assert page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance.hair.finish")=='pony'
 print('PASS hat-only change, matching preview, reusable hair and ponytail')
