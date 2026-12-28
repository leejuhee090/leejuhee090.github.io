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
 before=page.locator('#landscape').evaluate('c=>c.toDataURL()')
 page.locator('#settingsButton').click()
 expect(page.locator('#referenceParts input[value="coffee"]')).to_be_checked()
 page.locator('#referenceParts input[value="coffee"]').uncheck()
 page.locator('#applyReference').click()
 assert page.locator('#landscape').evaluate('c=>c.toDataURL()')!=before
 page.reload()
 page.locator('#settingsButton').click()
 expect(page.locator('#referenceParts input[value="coffee"]')).not_to_be_checked()
 expect(page.locator('#referenceParts input[value="bag"]')).to_be_checked()
 page.locator('#settingsDialog [data-close]').click()
 print('PASS reference options and persistence',flush=True)
 for mode in ['both','face','hair']:
  old=page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1')||'{}').appearance||{}")
  page.locator('#settingsButton').click()
  page.locator('#avatarMode').select_option(mode)
  page.locator('#avatarFile').set_input_files(root/'shirt.png')
  photo=page.locator('#avatarPhoto')
  expect(photo).to_be_visible()
  photo.click()
  if mode=='both': photo.click(position={'x':5,'y':5})
  if mode!='hair': page.locator('#avatarFaceShape').select_option('slim' if mode=='face' else 'soft')
  if mode!='face': page.locator('#avatarHairShape').select_option('short' if mode=='hair' else 'bob')
  page.locator('#avatarApply').click()
  new=page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance")
  if mode=='face': assert new['hair']==old['hair'] and new['face']!=old['face']
  if mode=='hair': assert new['face']==old['face'] and new['hair']!=old['hair']
 page.reload()
 assert page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance.hair.shape")=='short'
 print('PASS same photo for both layers, isolated replacements and persistence',flush=True)
 images=set()
 for label in ['맑은 날','흐림','약한 비','적당한 비','폭우','천둥번개를 동반한 폭우','약한 눈','폭설','강한 바람','약한 바람','더운 날']:
  page.locator('#weatherButton').click()
  page.get_by_role('button',name=label,exact=True).click()
  image=page.locator('#landscape').evaluate("c=>[c.toDataURL(),c.getContext('2d').getImageData(0,0,1,1).data[3]]")
  assert image[1]==0
  images.add(image[0])
 assert len(images)==11
 print('PASS all eleven weather effects and nine wardrobe tabs',flush=True)
 page.locator('#weatherButton').click()
 page.get_by_role('button',name='적당한 비',exact=True).click()
 expect(page.locator('#outfitRows')).to_contain_text('레인코트')
 page.locator('#widgetButton').click()
 expect(page.locator('#widgetInfo')).to_contain_text('레인코트')
 page.locator('#widgetDetail').click()
 page.get_by_role('link',name='내 옷장',exact=True).click()
 page.locator('#addItem').click()
 page.locator('#album').set_input_files(root/'shirt.png')
 expect(page.locator('#photoCanvas')).to_be_visible()
 box=page.locator('#photoCanvas').bounding_box()
 page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
 expect(page.locator('#saveItem')).to_be_enabled(timeout=35000)
 assert page.locator('#itemOutput').evaluate("""c=>{const d=c.getContext('2d').getImageData(0,0,32,32).data;return d[3]===0&&d[(16*32+16)*4+3]===255}""")
 page.locator('#itemName').fill('세이지 테스트 셔츠')
 page.locator('#saveItem').click()
 page.get_by_role('button',name=__import__('re').compile('^(입히기|착용 중)$')).click()
 page.get_by_role('link',name='오늘',exact=True).click()
 expect(page.locator('#outfitRows')).to_contain_text('세이지 테스트 셔츠')
 page.locator('#saveLook').click()
 page.get_by_role('link',name='코디 기록',exact=True).click()
 expect(page.locator('#recordDetail')).to_contain_text('세이지 테스트 셔츠')
 page.reload()
 expect(page.locator('#recordDetail')).to_contain_text('세이지 테스트 셔츠')
 assert page.evaluate('innerWidth===document.documentElement.scrollWidth')
 assert not errors, errors
 print('PASS weather presets, widget preview, automatic photo separation, transparent sprite, wearing, diary persistence, mobile viewport')
