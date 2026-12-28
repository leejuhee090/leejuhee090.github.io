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
 assert page.locator('.avatar-stage').bounding_box()['x']<page.locator('.outfit').bounding_box()['x']
 assert page.locator('.outfit').evaluate("e=>getComputedStyle(e).borderRadius")=='0px'
 oval=page.locator('#outfitRows .outfit-thumbnail').first
 assert oval.evaluate("e=>e.offsetHeight>e.offsetWidth&&getComputedStyle(e).borderRadius==='50%'")
 with page.expect_file_chooser() as chooser:
  page.locator('#homeAvatarEmpty button').click()
 chooser.value.set_files('upload/image(4).webp')
 expect(page.locator('#partsTitle')).to_have_text('내 캐릭터 바꾸기')
 assert page.locator('#partType').is_hidden()
 expect(page.locator('#partType')).to_have_value('person')
 photo=page.locator('#partsPhoto')
 expect(photo).to_be_visible()
 b=photo.bounding_box()
 page.mouse.click(b['x']+b['width']*.50,b['y']+b['height']*.66)
 expect(page.locator('#partsApply')).to_be_enabled(timeout=35000)
 page.locator('#partsApply').click()
 expect(page.locator('#landscape')).to_be_visible()
 result=page.evaluate("""async ()=>{const sprite=JSON.parse(localStorage.getItem('pixelday.web.v1')).appearance.baseSprite;const i=new Image();i.src=sprite;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;return [i.width,i.height,d[3],Array.from(d).filter((v,j)=>j%4===3&&v===0).length]}""")
 assert result[0]<result[1] and result[1]<=74 and result[2]==0 and result[3]>100,result
 page.reload()
 expect(page.locator('#landscape')).to_be_visible()
 page.locator('#settingsButton').click()
 page.locator('#customSpriteFile').set_input_files(root/'site/assets/street-pixel.png')
 expect(page.locator('#toast')).to_contain_text('내 캐릭터를 저장했어요')
 assert page.locator('#partsDialog').is_hidden()
 assert page.evaluate('innerWidth===document.documentElement.scrollWidth')
 page.locator('#settingsDialog [data-close]').click()
 page.screenshot(path='work/pixelday/layout-phone.png')
 page.set_viewport_size({'width':1200,'height':900});page.screenshot(path='work/pixelday/layout-wide.png')
 print('PASS left portrait, square outfit card, oval items, direct photo chooser and mobile width')
 print('PASS transparent artwork bypasses photo segmentation')
 print('PASS selected person, transparent cutout, avatar save and restore',result)
