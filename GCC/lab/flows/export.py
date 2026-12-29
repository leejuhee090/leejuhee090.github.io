from html import escape
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from playwright.sync_api import sync_playwright

base=Path(__file__).parent
charts=[chart for path in sorted(base.glob('[A-Z].json')) for chart in json.loads(path.read_text())]
groups={'A':'시작과 캐릭터','B':'오늘의 코디와 날씨','C':'코디 기록','D':'내 옷장과 사진 등록','F':'설정과 기존 외형 편집','G':'사진에서 부분 가져오기','H':'시제품과 향후 기능'}
ink='#4f4034'
paper='#fffaf0'
titlefont='Noto Sans CJK KR'

def chart_svg(c,header=False):
    w,h=c['w'],c['h']
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w+52}" height="{h+66+(68 if header else 0)}" viewBox="-26 {-48-(68 if header else 0)} {w+52} {h+66+(68 if header else 0)}" style="font-family:{titlefont}">']
    if header:
        out.append(f'<text x="0" y="-75" font-weight="bold" font-size="25" fill="{ink}">{escape(c["code"]+"  "+c["title"])}</text>')
        out.append(f'<text x="0" y="-43" font-size="15" fill="{ink}">{escape(c["source"])}</text>')
    for paths,label,x,y in c['edges']:
        for op,pts in paths:
            p=[' '.join(map(str,point)) for point in pts]
            if op.lower()=='b':
                d='M'+p[0]+''.join(' C'+' '.join(p[i:i+3]) for i in range(1,len(p),3))
                out.append(f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="1.5" />')
            else:
                out.append(f'<polygon points="{" ".join(p)}" fill="{ink}" />')
        if label:
            width=len(label)*6.9+13
            out.append(f'<rect x="{x-width/2}" y="{y-9}" width="{width}" height="18" rx="4" fill="{paper}"/>')
            out.append(f'<text x="{x}" y="{y+.7}" dominant-baseline="central" text-anchor="middle" font-size="11" fill="{ink}">{escape(label)}</text>')
    for kind,label,x,y,w,h in c['nodes']:
        if kind=='?':
            out.append(f'<polygon points="{x+w/2},{y} {x+w},{y+h/2} {x+w/2},{y+h} {x},{y+h/2}" fill="#f3e0ab" stroke="#a48642" stroke-width="1.4"/>')
        else:
            rx=h/2 if kind=='@' else 7
            fill='#deead7' if kind=='@' else '#fffefa'
            stroke='#829a75' if kind=='@' else '#bbaa92'
            out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="1.4"/>')
        lines=label.split('<br>')
        for i,line in enumerate(lines):
            pos=y+h/2+17*(i-(len(lines)-1)/2)
            out.append(f'<text x="{x+w/2}" y="{pos}" font-size="13" dominant-baseline="central" text-anchor="middle" fill="#30251e">{escape(line)}</text>')
    return ''.join(out)+'</svg>'

contents=[]
for key,label in groups.items():
    links=''.join(f'<li><a href="#{c["code"]}">{escape(c["code"]+"  "+c["title"])}</a></li>' for c in charts if c['code'][0]==key)
    contents.append(f'<div><b>{escape(label)}</b><ul>{links}</ul></div>')
cover=f'<section class="cover"><small>PIXEL DAY / GCC</small><h1>개발 인터랙션 흐름도</h1><p>화면과 버튼에서 출발해 팝업, 입력, 판단, 저장, 실패·취소 후 돌아가는 경로를 따라갑니다.</p><p>초록 타원은 시작·결과, 사각형은 화면·처리, 노란 마름모는 판단입니다. 마지막 묶음은 시제품과 향후 설계입니다.</p><div class="contents">{"".join(contents)}</div></section>'
pages=[]
for i,c in enumerate(charts,1):
    pages.append(f'<section class="sheet" id="{c["code"]}"><header><span>{c["code"]} / {escape(groups[c["code"][0]])}</span><h2>{escape(c["title"])}</h2><p>{escape(c["source"])}</p></header><main>{chart_svg(c)}</main><footer>PIXEL DAY / GCC <a href="#top">목차</a> <span>{i:02} / {len(charts)}</span></footer></section>')
html='''<!doctype html><html id="top" lang="ko"><meta charset="utf-8"><title>PIXEL DAY GCC · 개발 흐름도</title><style>
@page{size:A3 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Noto Sans CJK KR",sans-serif;color:#33281f;background:#ece4d5}
section{width:420mm;height:297mm;margin:0 auto;background:#fffaf0;padding:12mm 16mm;break-after:page;position:relative}
section:last-of-type{break-after:auto}h1{font-size:48px;margin:8px 0 10px;line-height:1.15}h2{font-size:29px;margin:3px 0;font-weight:700}p{color:#65534a;margin:4px 0}a{color:#523e31}
small,.sheet header span{letter-spacing:.08em;color:#865d43;font-weight:bold}.contents{margin-top:32px;display:grid;grid-template-columns:repeat(3,1fr);gap:17px}.contents div{padding:16px 20px;background:#fbefdb;border-radius:12px}.contents ul{list-style:none;padding:4px 0 0;margin:0}.contents li{padding:4px 0}.sheet main{position:absolute;left:14mm;right:14mm;top:48mm;bottom:25mm;display:flex;align-items:flex-start;justify-content:center}
.sheet svg{display:block;max-width:100%;max-height:100%;width:auto;height:auto}.sheet footer{position:absolute;bottom:11mm;left:16mm;right:16mm;border-top:1px solid #d6c7b3;padding-top:8px;color:#725b49;font-size:13px}.sheet footer span{float:right}.sheet footer a{margin-left:13px}
</style>'''+cover+''.join(pages)+'</html>'
source=base/'PIXEL_DAY_GCC_flows.html'
source.write_text(html)
with ZipFile(base/'PIXEL_DAY_GCC_Figma_vectors.zip','w',ZIP_DEFLATED) as z:
    for c in charts:
        z.writestr(c['code']+'.svg',chart_svg(c,True))
    z.writestr('index.txt','\n'.join(c['code']+'  '+c['title'] for c in charts))
    z.writestr('flows.txt',(base/'flows.txt').read_text())
with sync_playwright() as pw:
    executable=next(Path('work/browser').glob('*/chrome-headless-shell')).resolve()
    browser=pw.chromium.launch(executable_path=str(executable),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    page.goto(source.resolve().as_uri())
    page.evaluate('document.fonts.ready')
    page.pdf(path=base/'PIXEL_DAY_GCC_development_flows.pdf',prefer_css_page_size=True,print_background=True)
EOF
