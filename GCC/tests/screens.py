"""로컬 Chromium에서 일반·테스트·관리자 화면을 검사한다."""
from pathlib import Path
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
rows = json.loads((root / 'assets/test-garments.json').read_text())
ids = {i['id'] for i in rows}
url = 'http://localhost/'
errors = []


def serve(route):
    # 외부로 자료를 보내지 않는다. 여행은 예보 조회 실패 경로를 검사한다.
    u = urlparse(route.request.url)
    file = (root / (u.path.strip('/') or 'index.html')).resolve()
    if u.hostname == 'localhost' and file.is_relative_to(root) and file.is_file():
        route.fulfill(path=file)
    elif u.path == '/api/avatar/status':
        route.fulfill(json={'enabled': False})
    elif u.hostname == 'api.open-meteo.com':
        route.abort()
    else:
        errors.append(u.path)
        route.abort()


def stored(page, key):
    return page.evaluate("""async key=>{
       const get=r=>new Promise((ok,fail)=>{
         r.onsuccess=()=>ok(r.result)
         r.onerror=()=>fail(r.error)
       })
       const db=await get(indexedDB.open('pixelday'))
       const profile=await get(db.transaction('profiles').objectStore('profiles').get(key))
       db.close()
       return profile
    }""", key)


def check(page, selector):
    # ID뿐 아니라 캔버스에 그림이 실제로 있는지 확인한다.
    found = page.locator(selector).evaluate_all("""canvases=>canvases.map(c=>{
       const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
       return [c.dataset.garments, data.some((v,i)=>i%4===3&&v>40)]
    })""")
    assert found, selector
    for names, painted in found:
        assert painted and names and set(names.split()) <= ids, (selector, names)
    return [set(names.split()) for names, _ in found]


def verify(browser):
    page = browser.new_page(viewport={'width': 1190, 'height': 900})
    page.set_default_timeout(30000)
    page.context.route('**/*', serve)
    page.on('pageerror', lambda error: errors.append(str(error)))
    q, click = page.locator, page.click
    wait = page.wait_for_selector
    page.add_init_script("""if(!sessionStorage.fixture){
      sessionStorage.fixture='1'
      const item={id:'obsolete',name:'OLD_FIXTURE',cat:'top',color:'#123456'}
      const look={id:'fixture',name:'OLD_FIXTURE',outfit:{top:item}}
      const mixed={...look,savedVersion:37}
      const old={items:[item],worn:{top:item.id},favorites:[look,mixed],records:{'2025-01-01':look},
        appearance:{face:{model:9},hair:{model:15}},onboardingComplete:true,memos:{keep:'keep'}}
      for(const key of ['pixelday.web.v1','pixelday.test.wardrobe.v1'])
        localStorage.setItem(key,JSON.stringify(old))
    }""")
    for suffix, key in [('?profile=test', 'pixelday.test.wardrobe.v1'), ('', 'pixelday.web.v1')]:
        page.goto(url + suffix + '#wardrobe')
        wait('#items .piece')
        wait('#landscape[data-garments]',state='attached')
        profile = stored(page, key)
        assert {i['id'] for i in profile['items']} == ids
        assert not any(profile[k] for k in ['worn', 'records', 'favorites'])
        assert profile['memos']['keep'] == 'keep'
        assert profile['appearance']['hair']['legacyModel'] == 15
        assert profile['appearance']['avatarType'] == 2
        assert 'OLD_FIXTURE' not in q('body').text_content()
        assert len(check(page, '#items .piece canvas')) == len(ids)
        print('profile', key, len(ids), 'OK')
    click('[data-nav=today]')
    click('#weatherButton')
    count = q('#examples button').count()
    assert count >= 12
    for i in range(count):
        if i:
            click('#weatherButton')
        q('#examples button').nth(i).click()
        q('#weatherDialog').wait_for(state='hidden')
        main = check(page, '#landscape')[0]
        assert check(page, '#fittingCanvas, #widgetCanvas') == [main, main]
        assert check(page, '#weatherLooks .weather-avatar')[0] == main
        assert set.union(*check(page, '#outfitRows canvas')) == main
        check(page, '#weatherLooks canvas')
        check(page, '#clothingPalette canvas')
    print('weather / widgets / palette', count, 'OK')
    click('#changeHomeAvatar')
    wait('#model')
    assert check(page, '#model')[0] == main
    click('#characterSetup #close')
    click('#settingsButton')
    assert check(page, '#profilePreview')[0] == main
    q('#settingsDialog [data-close]').first.click()
    click('#saveLook')
    wait('#recordDetail canvas', state='attached')
    click('#favoriteLook')
    click('[data-nav=plans]')
    click('#savedPlan')
    wait('#favoriteCards canvas')
    assert check(page, '#favoriteCards canvas, #recordDetail canvas') == [main, main]
    page.reload()
    wait('#weekPlan')
    click('#savedPlan')
    wait('#favoriteCards canvas')
    assert check(page, '#favoriteCards canvas')[0] == main
    print('settings / diary / favorites / reload OK')
    click('#weekPlan')
    q('#capsuleItems input').evaluate_all('nodes=>nodes.forEach(n=>n.click())')
    click('#generatePlan')
    wait('#planResults canvas')
    assert len(check(page,'#planResults canvas')) == 7
    click('#tripPlan')
    click('#generatePlan')
    wait('#planResults canvas')
    check(page, '#planResults canvas')
    click('[data-nav=channel]')
    wait('#channelLooks .channel-look')
    assert len(check(page, '#channelLooks .channel-look > canvas')) == 3
    print('week / trip / channel OK')
    click('[data-nav=wardrobe]')
    # 모든 단품을 실제 착용 버튼으로 한 번씩 확인한다.
    for row in rows:
        card = q('#items .piece').filter(has_text=row['name'])
        assert card.count() == 1, row['id']
        if row['id'] not in q('#fittingCanvas').get_attribute('data-garments').split():
            card.get_by_text('입히기', exact=True).click()
            card.get_by_text('벗기', exact=True).wait_for()
        assert row['id'] in check(page, '#fittingCanvas')[0], row['id']
    print('wear all', len(rows), 'OK')
    page.set_viewport_size({'width': 390, 'height': 844})
    assert page.evaluate('document.body.scrollWidth') <= 390
    q('#items .piece').filter(has_text='핑크 레이스').get_by_text('기장 수정').click()
    wait('#hemDialog')
    q('#editLength').get_by_text('종아리',exact=True).click()
    click('#applyLength')
    q('#hemDialog').wait_for(state='hidden')
    page.reload()
    wait('#items .piece')
    assert next(i for i in stored(page,'pixelday.web.v1')['items'] if i['id']=='photo-skirt-5')['hemPct']==150
    page.goto(url + 'admin.html#wardrobe')
    wait('#garmentCards canvas')
    for name, expected in [('hairCards', 10), ('faceCards', 1), ('garmentCards', len(ids))]:
        assert len(check(page,'#'+name+' canvas')) == expected
    check(page, '#skinCards canvas')
    page.select_option('#garmentScope', 'flat')
    assert set.union(*check(page, '#garmentCards canvas')) == ids
    assert not errors, errors
    print('mobile / lengths / admin / all IDs OK')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            verify(browser)
        finally:
            browser.close()
