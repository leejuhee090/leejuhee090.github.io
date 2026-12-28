import base64
import io
import json
import random
from pathlib import Path
from PIL import Image, ImageDraw

groups = [
    ('원피스','dress',[('화이트 버튼 플레어','#eeeef1'),('네이비 리본 플레어','#29334d'),('그레이 오프숄더 니트','#90939d'),('차콜 뷔스티에 슬릿','#55535c'),('그레이 골지 하이넥','#a29b99')]),
    ('슈즈','shoes',[('다크브라운 슬림 롱부츠','#362726'),('블랙 버클 미들부츠','#27272b'),('브라운 스웨이드 방한 부츠','#775343'),('다크브라운 플랫 롱부츠','#423233'),('토프 셔링 미들부츠','#987c68')]),
    ('가방','bag',[('멀티 스트라이프 토트','#3c4a68'),('초콜릿 스웨이드 보스턴백','#55483f'),('다크브라운 플랩 숄더백','#5d4637'),('버건디 스웨이드 플랩백','#64263e'),('그레이 퍼 숄더백','#7b7368')]),
    ('쥬얼리','jewelry',[('골드 하트 펜던트','#caa45f'),('실버 더블 후프 귀걸이','#c8c8cc')]),
]

def draw(cat, i, base):
    img = Image.new('RGBA',(40,44))
    d = ImageDraw.Draw(img)
    rgb = tuple(bytes.fromhex(base[1:]))
    def shade(delta):
        return tuple(max(0,min(255,c+delta)) for c in rgb)
    dark, mid, light = shade(-29), shade(-12), shade(28)
    def shape(points, fill=base, outline=dark):
        d.polygon(points, fill=fill, outline=outline)
    def line(points, color=mid, width=1):
        d.line(points, fill=color, width=width)
    if cat == 'dress':
        neck = [[(15,4),(18,7),(22,7),(25,4)],[(15,4),(20,9),(25,4)],[(12,6),(20,10),(28,12)],[(15,4),(20,6),(25,4)],[(15,7),(15,2),(24,2),(24,7)]][i-1]
        hem = [40,41,34,42,35][i-1]
        edge = [7,5,12,11,12][i-1]
        cuffs = [(5,20),(6,18),(3,22),(4,19),(6,12)][i-1]
        x,y = cuffs
        shape([(10,5),*neck,(30,5),(35,8),(39-x,y),(31,y+2),(27,14),(26,20),(39-edge,hem-2),(36-edge,hem),(edge+3,hem),(edge,hem-2),(13,20),(12,14),(8,y+2),(x,y),(5,8)])
        if i == 1:
            line([(12,19),(27,19)],mid)
            for py in (9,12,15,18): d.point((20,py),fill='#756d77')
            line([(16,22),(12,37)],light)
        elif i == 2:
            shape([(20,8),(15,6),(14,11),(19,11),(16,18),(19,17),(20,12),(24,18),(25,15),(22,11),(26,11),(25,6)],'#151523')
            line([(16,21),(11,38)],light)
            line([(24,23),(29,39)],mid)
        elif i == 3:
            line([(12,21),(26,21)],mid,2)
            for px in range(13,27,2): line([(px,23),(px,32)],mid)
            line([(17,9),(20,16),(22,17)],light)
        elif i == 4:
            shape([(10,5),(15,4),(20,6),(25,4),(30,5),(35,8),(35,19),(31,21),(26,11),(20,13),(14,11),(8,21),(4,19),(5,8)],'#25242b')
            shape([(21,42),(23,32),(25,42)],(0,0,0,0))
            line([(23,32),(23,24)],mid)
        else:
            for px in range(14,27,2): line([(px,9),(px,33)],mid)
            line([(13,20),(26,20)],'#302a2c',2)
            d.point((20,20),fill='#c8b486')
    elif cat == 'shoes':
        y = [3,14,17,4,13][i-1]
        for cx in (19,34):
            shape([(cx-7,y),(cx+1,y),(cx,y+9),(cx,29),(cx+2,32),(cx+2,39),(cx-1,39),(cx-2,37),(cx-6,40),(cx-15,40),(cx-17,38),(cx-16,35),(cx-11,33),(cx-8,29)])
            line([(cx-6,y+2),(cx-6,28),(cx-9,33),(cx-13,35)],light)
            line([(cx-16,38),(cx-8,39),(cx-3,36),(cx+1,37)],dark,2)
            if i in (2,5):
                for py in (y+5,y+9,y+13): line([(cx-7,py),(cx-3,py+2),(cx,py+1)],mid)
            if i == 2:
                line([(cx-9,30),(cx,31)],'#16161a',2)
                d.rectangle((cx-5,29,cx-2,32),outline='#b4aeb4')
            if i == 3:
                line([(cx-8,34),(cx,33)],light)
                for px in range(cx-14,cx+1,3): d.point((px,39),fill=light)
            if i == 4: line([(cx-2,y+2),(cx-3,30)],mid)
    elif cat == 'bag':
        if i == 1:
            line([(10,24),(12,13),(16,7),(21,6),(25,10),(29,24)],dark,2)
            shape([(8,21),(15,20),(24,21),(32,20),(35,38),(31,41),(9,41),(5,38)])
            for y,count in enumerate(('#77839a','#ddd4b9','#8a4557','#586482','#dbcfbb','#526e78')*3,22):
                line([(9,y),(16,y+1),(24,y),(31,y+1)],count)
            line([(12,21),(11,39)],dark)
            line([(27,21),(29,39)],dark)
        elif i == 2:
            for shift in (0,4):
                line([(11+shift,28),(13+shift,10),(17+shift,4),(21+shift,4),(25+shift,10),(27+shift,27)],dark,2)
            d.rounded_rectangle((5,23,35,40),radius=5,fill=base,outline=dark)
            line([(7,27),(11,24),(29,24),(34,28)],light)
            for px in (13,27): d.rectangle((px,27,px+2,29),outline='#b4a9a2')
        elif i in (3,4):
            line([(9,26),(12,13),(17,5),(22,5),(27,11),(31,25)],dark,2)
            shape([(7,24),(12,21),(26,22),(33,25),(34,35),(30,39),(10,39),(6,35)])
            shape([(8,24),(31,25),(28,31),(22,34),(17,33),(12,30)],mid)
            d.ellipse((19,29,22,31),fill='#d3c1a5')
            if i == 3: line([(8,24),(5,37),(5,42)],dark)
            else: line([(9,35),(17,37),(28,37)],light)
        else:
            line([(10,27),(13,14),(17,6),(20,4),(23,7),(26,14),(29,26)],dark,2)
            shape([(9,23),(14,22),(20,25),(27,22),(32,25),(34,34),(31,39),(25,41),(11,40),(6,37),(5,32)])
            rng = random.Random(5)
            for y in range(25,39):
                for x in range(8,31):
                    if img.getpixel((x,y))[3] and rng.random()<0.4:
                        d.point((x,y),fill=rng.choice((dark,mid,light)))
    elif i == 1:
        line([(6,6),(8,13),(13,22),(19,29),(25,22),(30,13),(32,6)],base,2)
        shape([(19,29),(16,27),(13,30),(14,33),(19,38),(24,33),(25,30),(22,27)],base)
        line([(15,30),(17,29),(20,31)],light)
    else:
        for x in (7,22):
            for dx in (0,3):
                d.ellipse((x+dx,12,x+dx+9,31),outline=dark,width=3)
                d.arc((x+dx+1,12,x+dx+9,30),60,285,fill=light,width=2)
                d.arc((x+dx+1,12,x+dx+9,30),0,170,fill=base,width=2)
    out=io.BytesIO()
    img.save(out,'PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()

path=Path('work/pixelday/site/assets/test-garments.json')
items=json.loads(path.read_text())
new_categories={cat for _,cat,_ in groups}
items=[item for item in items if item['cat'] not in new_categories]
for label,cat,styles in groups:
    for i,(name,color) in enumerate(styles,1):
        filename=f'{label}{i}.webp'
        assert (Path('upload')/filename).is_file()
        items.append(dict(id=f'photo-{cat}-{i}',cat=cat,name=f'{label}{i} · {name}',color=color,season='manual',fileName=filename,sprite=draw(cat,i,color)))
path.write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n')
