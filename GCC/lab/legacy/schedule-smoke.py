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
 page.clock.install(time=__import__('datetime').datetime(2026,12,8,8,0,tzinfo=__import__('datetime').timezone.utc))
 page.add_init_script("localStorage.setItem('pixelday.web.v1',JSON.stringify({schedule:{active:true,wake:'06:00',leave:'09:00',evening:true,preview:'21:00'},eveningLook:{day:'2026-12-08',city:'서울',weather:{temp:18,feel:17,prob:0,rain:0,wind:2,code:0}}}))")
 calls=[]
 def weather_route(route):
  calls.append(route.request.url)
  route.fulfill(json={'current':{'time':'2026-12-08T08:00','temperature_2m':14,'apparent_temperature':13,'precipitation':2,'weather_code':61,'wind_speed_10m':2},
   'hourly':{'time':['2026-12-08T09:00','2026-12-09T09:00'],'temperature_2m':[14,18],'apparent_temperature':[13,17],'precipitation':[2,0],'weather_code':[61,0],'wind_speed_10m':[2,2],'precipitation_probability':[90,0]}})
 page.route('https://api.open-meteo.com/**',weather_route)
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 expect(page.locator('#scheduleStatus')).to_contain_text('아침 예보가 바뀌었어요')
 expect(page.locator('#outfitRows')).to_contain_text('레인코트')
 page.locator('#tomorrowLook').click()
 expect(page.locator('#scheduleStatus')).to_contain_text('내일 예상 코디')
 page.locator('#tomorrowLook').click()
 expect(page.locator('#outfitRows')).to_contain_text('레인코트')
 assert len(calls)==2, calls
 print('PASS departure slot, morning comparison, tomorrow preview and returning to today')
