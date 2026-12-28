from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root=Path('work/pixelday')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root/'site'))
Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(next(Path('work/browser').glob('*/chrome-headless-shell')).resolve()),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.add_init_script("""
      if(!sessionStorage.seeded){
        localStorage.setItem('pixelday.web.v1',JSON.stringify({appearance:{baseSprite:'data:image/png;base64,legacy-photo'},items:[
          {id:'a',name:'니트',cat:'top',color:'#888888',season:'mild'},
          {id:'b',name:'청바지',cat:'bottom',color:'#335588',season:'all'},
          {id:'c',name:'원피스',cat:'dress',color:'#815e6e',season:'all'},
          {id:'d',name:'부츠',cat:'shoes',color:'#533311',season:'all',ownership:'wishlist'},
          {id:'e',name:'코트',cat:'outer',color:'#665553',season:'cold'}
        ]}));
        sessionStorage.seeded='1';
      }
    """)
    page.goto(origin)
    panel=page.locator('#characterSetup')
    expect(panel).to_be_hidden()
    expect(page.locator('#landscape')).to_be_visible()
    page.wait_for_function("()=>{const c=document.querySelector('#landscape');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)}")
    page.locator('#settingsButton').click()
    expect(page.locator('#chooseCustomSprite')).to_be_hidden()
    page.get_by_text('소품과 외형 세부 설정',exact=True).click()
    expect(page.locator('#openParts')).to_be_hidden()
    expect(page.locator('#avatarFile')).to_be_hidden()
    page.locator('#settingsDialog').get_by_role('button',name='닫기').click()
    page.locator('#changeHomeAvatar').click()
    expect(panel).to_be_visible()
    panel.get_by_role('button',name='허리',exact=True).click()
    panel.get_by_role('button',name='다음').click()
    panel.get_by_role('button',name='허리 길이 웨이브').click()
    panel.get_by_label('머리 색').select_option('#793d47')
    panel.get_by_role('button',name='다음').click()
    expect(panel.locator('#skinTouchHint')).to_be_visible(timeout=450)
    expect(panel.locator('#skinTouchHint')).to_be_hidden(timeout=900)
    palette=panel.get_by_role('slider')
    rect=palette.bounding_box()
    cdp=page.context.new_cdp_session(page)
    for kind, fraction in [('touchStart',.12),('touchMove',.97),('touchEnd',None)]:
        coords=[] if fraction is None else [{'x':rect['x']+rect['width']*fraction,'y':rect['y']+rect['height']/2}]
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':coords})
    expect(palette).to_have_value('8')
    panel.get_by_role('button',name='외형 저장').click()
    expect(panel).to_be_hidden()
    expect(page.locator('#weatherWindow')).to_be_visible()
    expect(page.locator('#outfitRows')).not_to_contain_text('부츠')
    assert page.evaluate("localStorage.getItem('pixelday.web.v1')") is None

    assert page.locator('#weatherLooks').count()==1
    assert page.locator('#outfitRows').bounding_box()['y'] < page.locator('#weatherLooks').bounding_box()['y'] < page.locator('#paletteTitle').bounding_box()['y']
    assert page.locator('#today .scene').evaluate('el=>getComputedStyle(el).backgroundColor')=='rgb(255, 255, 255)'
    page.locator('#weatherLooks button').last.click()
    expect(page.locator('#weatherLooks button').last).to_have_text('착용 중')
    page.locator('#autoDress').click()
    expect(page.locator('#autoDress')).to_be_hidden()
    page.get_by_label('오늘의 한 줄 메모').fill('산책')
    page.locator('#roomMemoForm button').click()
    expect(page.locator('#toast')).to_have_text('오늘 메모를 저장했어요.')
    page.reload()
    expect(page.get_by_label('오늘의 한 줄 메모')).to_have_value('산책')
    page.screenshot(path='/tmp/gcc-mobile.png')
    page.get_by_role('navigation').get_by_text('내 옷장').click()
    page.get_by_role('button',name='사고 싶은 옷',exact=True).click()
    expect(page.locator('#items')).to_contain_text('부츠')
    page.locator('#album').set_input_files(str(root/'shirt.png'))
    page.get_by_role('button',name='옷 등록',exact=True).click()
    page.get_by_role('button',name='윤곽 직접 지정').click()
    photo=page.locator('#photoCanvas')
    box=photo.bounding_box()
    for x,y in [(0.18,.18),(.8,.18),(.8,.8),(.18,.8)]:
        photo.click(position={'x':box['width']*x,'y':box['height']*y})
    page.get_by_role('button',name='윤곽 완성').click()
    page.get_by_label('아이템 이름').fill('사진 니트')
    page.get_by_role('button',name='옷장에 저장',exact=True).click()
    expect(page.locator('#items')).to_contain_text('사진 니트')
    item=page.locator('#items article').filter(has_text='사진 니트')
    item.get_by_text('등록 사진').click()
    expect(item.locator('img')).to_have_attribute('src',__import__('re').compile('^blob:'))
    item.locator('img').evaluate('img=>img.decode()')
    assert item.locator('img').evaluate('img=>img.naturalWidth')>0
    page.locator('#items article').filter(has_text='부츠').get_by_role('button',name='입히기').click()
    page.get_by_role('navigation').get_by_text('오늘',exact=True).click()
    expect(page.locator('#outfitRows')).to_contain_text('부츠')
    page.get_by_role('button',name='즐겨찾기 저장').click()
    expect(page.locator('#toast')).to_have_text('즐겨찾기에 저장했어요.')
    page.get_by_role('navigation').get_by_text('코디 계획').click()
    page.get_by_role('button',name='저장한 코디').click()
    expect(page.locator('#favoriteCards')).to_contain_text('미구매 아이템 포함')
    page.get_by_label('저장한 코디 이름').fill('좋아하는 부츠 코디')
    page.get_by_role('button',name='이름 저장').click()
    expect(page.locator('#toast')).to_have_text('코디 이름을 저장했어요.')
    page.reload()
    page.get_by_role('button',name='저장한 코디').click()
    expect(page.get_by_label('저장한 코디 이름')).to_have_value('좋아하는 부츠 코디')
    page.get_by_role('button',name='다시 입기').click()
    expect(page.locator('#outfitRows')).to_contain_text('부츠')
    page.get_by_role('navigation').get_by_text('내 옷장').click()
    page.get_by_role('button',name='사고 싶은 옷',exact=True).click()
    page.locator('#items article').filter(has_text='부츠').get_by_role('button',name='내 옷으로 전환').click()
    expect(page.locator('#items')).not_to_contain_text('부츠')
    page.get_by_role('button',name='내가 가진 옷').click()
    expect(page.locator('#items')).to_contain_text('부츠')
    page.get_by_role('navigation').get_by_text('코디 계획').click()
    page.get_by_role('button',name='일주일 코디').click()
    page.locator('#capsuleItems input').first.check()
    page.locator('#capsuleItems input').nth(1).check()
    page.get_by_role('button',name='코디 만들기').click()
    expect(page.locator('#planStatus')).to_contain_text('1일 코디를')
    page.get_by_label('조합이 부족하면 다시 입기').check()
    page.get_by_role('button',name='코디 만들기').click()
    expect(page.locator('#planStatus')).to_contain_text('7일 코디를')
    page.get_by_role('button',name='여행 코디').click()
    page.get_by_label('여행지').select_option('도쿄')
    page.get_by_label('시작일').fill('2026-12-10')
    page.get_by_label('마지막 날').fill('2026-12-11')
    page.route('https://api.open-meteo.com/**',lambda route: route.fulfill(json={'daily':{'time':['2026-12-10'],'apparent_temperature_max':[8],'apparent_temperature_min':[2],'precipitation_probability_max':[70]}}))
    page.get_by_role('button',name='코디 만들기').click()
    expect(page.locator('#planResults')).to_contain_text('도쿄 짐 목록')
    expect(page.locator('#planResults')).to_contain_text('Open-Meteo 예보')
    expect(page.locator('#planResults')).to_contain_text('선택한 예상 날씨')
    page.get_by_role('button',name='제휴 쇼핑 존').click()
    expect(page.locator('#partnerZone')).to_be_visible()
    assert not errors,errors
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    print('PASS: migration, onboarding, touch, weather window, photo storage, wishlist, favorites, capsule, travel, partner')
    sample=browser.new_page(viewport={'width':1100,'height':760})
    sample.goto(origin+'/?profile=test#wardrobe')
    expect(sample.locator('#characterSetup')).to_be_hidden()
    expect(sample.locator('#importHair')).to_be_hidden()
    expect(sample.locator('#testRankingStatus')).to_contain_text('28개')
    assert sample.evaluate("""new Promise(resolve=>{
      const open=indexedDB.open('pixelday',2);
      open.onsuccess=()=>{
        const query=open.result.transaction('profiles').objectStore('profiles').get('pixelday.test.wardrobe.v1');
        query.onsuccess=()=>resolve(query.result.items.length);
      };
    })""")==28
    print('PASS: 28 isolated sample garments')
