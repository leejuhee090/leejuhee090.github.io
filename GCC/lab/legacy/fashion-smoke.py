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
    page.on('pageerror',lambda error: (errors.append(str(error)),print(error,flush=True)))
    page.goto(origin)
    panel=page.locator('#characterSetup')
    expect(panel).to_be_visible()
    assert page.locator('#hairLengths button').all_text_contents()==['숏','단발','중단발','가슴','허리']
    panel.get_by_role('button',name='허리',exact=True).click()
    panel.get_by_role('button',name='다음').click()
    panel.get_by_role('button',name='허리 길이 웨이브').click()
    panel.get_by_role('button',name='다음').click()
    hint=panel.locator('#skinTouchHint')
    expect(hint).to_be_visible(timeout=480)
    expect(hint).to_have_text('손가락을 대서 피부색을 확인하세요')
    expect(hint).to_be_hidden(timeout=600)
    palette=panel.get_by_role('slider')
    rect=palette.bounding_box()
    cdp=page.context.new_cdp_session(page)
    for kind, fraction in [('touchStart',.12),('touchMove',.97),('touchEnd',None)]:
        coords=[] if fraction is None else [{'x':rect['x']+rect['width']*fraction,'y':rect['y']+rect['height']/2}]
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':coords})
    expect(palette).to_have_value('8')
    palette.press('ArrowLeft')
    expect(palette).to_have_value('7')
    panel.get_by_role('button',name='시작하기').click()
    expect(panel).to_be_hidden()
    page.reload()
    expect(panel).to_be_hidden()
    page.goto(origin+'/#wardrobe')
    page.get_by_role('button',name='머리 스타일 추가').click()
    panel.get_by_role('button',name='단발',exact=True).click()
    panel.get_by_role('button',name='다음').click()
    panel.get_by_role('button',name='일자 단발').click()
    panel.get_by_role('button',name='옷장에 추가').click()
    expect(page.locator('#hairWardrobe')).to_contain_text('일자 단발')
    page.locator('#hairWardrobe .piece').filter(has_text='일자 단발').get_by_role('button',name='적용').click()
    data=page.evaluate("JSON.parse(localStorage.getItem('pixelday.web.v1'))")
    assert data['appearance']['face']['color']=='#6d4132'
    assert data['appearance']['hair']['shape']=='bob'
    assert len(data['hairLibrary'])==2
    page.goto(origin)
    page.locator("#outfitRows .outfit-row").first.wait_for()
    page.locator("#changeHomeAvatar").click()
    expect(panel).to_be_visible()
    sprite=page.locator('#setupAvatarPreview')
    print(sprite.evaluate('(canvas) => [canvas.width, canvas.height, canvas.isConnected]'), flush=True)
    assert sprite.evaluate('(canvas) => [canvas.width, canvas.height]')==[88,178]
    assert sprite.evaluate('(canvas) => canvas.getContext("2d").getImageData(45,19,1,1).data[3]')==255
    sprite.screenshot(path='work/pixelday/fashion-onboarding-check.png')
    assert not errors, errors
    print('PASS mobile 3-step setup, 500ms notice, touch drag, keyboard, persistence and reusable hairstyles')
