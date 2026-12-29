"""PIXEL DAY character rendering prototype.

Source canvas: 48 × 64 RGBA, transparent background.
Draw on integer coordinates. Export at 1× and preview at integer nearest-neighbor zoom.
Canonical rig: center x=24, neck y=34, shoulders x=12..34, waist y=47,
feet baseline y=62. Variants transform the rig and every garment together.
Photo references inform a hand-drawn silhouette, hair style, skin and outfit colors.
Keep contours continuous. Use flat fill with one shadow and one highlight per material.
Portrait import and image-to-sprite recognition are separate from this renderer.
"""
from dataclasses import dataclass
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = (48, 64)

@dataclass(frozen=True)
class Style:
    title: str
    description: str
    head_height: int
    width: float
    ink: str
    eye_height: int
    fringe: tuple

STYLES = (
    Style('01  다이어리 단발', '큰 눈 · 둥근 단발 · 따뜻한 외곽선', 34, 1.0, '#392a29', 5,
          ((35,27),(34,20),(31,18),(27,13),(23,16),(22,13),(19,18),(15,20),(13,26))),
    Style('02  미니 다마고치', '가장 큰 머리 · 짧은 다리 · 도트 눈', 37, 1.1, '#352b2c', 3,
          ((35,26),(34,19),(31,19),(31,16),(27,16),(27,18),(23,18),(23,16),(19,16),(19,19),(15,19),(13,25))),
    Style('03  미니 룩북', '정돈된 가르마 · 넓은 옷 영역 · 긴 다리', 29, .93, '#413333', 4,
          ((35,27),(34,21),(30,19),(27,15),(25,11),(23,15),(20,18),(16,21),(13,26))),
)

@dataclass(frozen=True)
class Outfit:
    fabric: str
    highlight: str
    shadow: str
    bottom: str
    fold: str
    skirt: bool = False

DAY = Outfit('#d9bc91','#efdbb4','#ac8766','#49637a','#728a9b')
EVENING = Outfit('#795161','#a17486','#583744','#454351','#646272',True)

def render(style: Style, outfit: Outfit = DAY, *, hair='#664535', skin='#ffd9b6'):
    """Return one transparent sprite. Outfit and body use the same integer-locked rig."""
    im=Image.new('RGBA', SIZE)
    d=ImageDraw.Draw(im)
    ink=style.ink
    hair_shadow=tuple(round(int(hair[i:i+2],16)*.72) for i in (1,3,5))
    hair_light=tuple(min(255,int(hair[i:i+2],16)+32) for i in (1,3,5))

    def point(x,y):
        if y<=34:
            y=4+(y-4)*(style.head_height-4)/30
        else:
            y=style.head_height+(y-34)*(62-style.head_height)/28
        return round(24+(x-24)*style.width),round(y)

    def p(points,fill,outline=True):
        d.polygon([point(x,y) for x,y in points], fill=fill, outline=ink if outline else None)

    def b(x,y,x2,y2,color):
        d.rectangle((point(x,y),point(x2,y2)),fill=color)

    def l(points,color):
        d.line([point(x,y) for x,y in points],fill=color)

    # Hair behind the figure, then bare limbs and footwear.
    p([(8,19),(9,12),(13,7),(18,4),(28,4),(34,7),(38,12),(40,18),(41,31),(38,36),(32,39),(15,39),(8,35),(6,30)],hair)
    p([(8,26),(12,30),(18,34),(30,34),(36,30),(40,25),(41,31),(38,36),(32,39),(15,39),(8,35),(6,30)],hair_shadow)
    p([(15,49),(22,49),(22,60),(20,61),(14,60),(14,55)],skin)
    p([(25,49),(32,49),(33,58),(32,61),(26,61),(25,57)],skin)
    p([(14,58),(20,58),(22,60),(22,62),(12,62),(12,60)],'#60463c')
    p([(26,58),(32,58),(35,60),(35,62),(25,62),(25,60)],'#60463c')
    b(14,61,20,61,'#e8d2ac');b(26,61,33,61,'#e8d2ac')
    if outfit.skirt:
        p([(17,43),(30,43),(34,54),(30,56),(16,56),(13,54)],outfit.bottom)
        l([(23,49),(22,54)],outfit.fold)
    else:
        p([(16,43),(31,43),(33,53),(25,54),(23,52),(21,54),(13,53)],outfit.bottom)
        l([(16,51),(19,48),(19,45)],outfit.fold)
    # Outerwear and hands.
    p([(17,33),(29,33),(34,36),(38,44),(38,48),(34,50),(30,47),(29,49),(18,49),(17,47),(13,50),(9,48),(9,45),(12,37)],outfit.fabric)
    p([(10,46),(13,46),(15,48),(13,50),(10,49)],skin)
    p([(34,46),(37,46),(38,48),(35,50),(33,48)],skin)
    p([(20,33),(26,33),(28,38),(27,47),(20,47),(19,38)],'#fff0d1')
    l([(18,35),(15,37),(18,40),(16,42),(17,47)],outfit.shadow)
    l([(29,35),(32,37),(29,40),(31,42),(30,47)],outfit.shadow)
    l([(13,38),(11,44)],outfit.highlight);l([(34,38),(36,44)],outfit.highlight)
    # Face and front hair.
    p([(13,17),(19,13),(29,13),(35,18),(36,27),(34,31),(30,34),(18,34),(13,31),(11,27)],skin)
    p([(9,17),(11,12),(15,8),(20,6),(27,6),(33,8),(37,13),(39,22),*style.fringe,(10,24)],hair)
    l([(13,14),(15,11),(20,8),(25,8)],hair_light);l([(29,9),(33,11),(35,15)],hair_light)
    l([(9,26),(9,30),(12,34)],hair_light);l([(38,25),(38,30),(35,34)],hair_light)
    for x in (16,28):
        if style.eye_height>=4:
            b(x,23,x+4,28,'#fff5df')
            b(x+1,23,x+1,24,ink)
            b(x+2,23,x+3,22+style.eye_height,ink)
            b(x+1,23,x+1,23,'#fffdf7')
        else:
            b(x+1,24,x+3,26,ink)
            b(x+1,24,x+1,24,'#fffdf7')
    b(13,28,16,29,'#ef9b84');b(31,28,34,29,'#ef9b84')
    l([(21,30),(22,31),(25,31),(26,30)],'#a65f55')
    return im

def make_board(path):
    board=Image.new('RGB',(1440,820),'#f4eee4')
    draw=ImageDraw.Draw(board)
    font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
    bold=font.replace('Regular','Bold')
    def put(x,y,label,size,color='#453329',strong=False):
        draw.text((x,y),label,fill=color,font=ImageFont.truetype(bold if strong else font,size,index=1))
    put(58,32,'PIXEL DAY',27,'#85573c',True)
    put(58,77,'캐릭터 픽셀 아트 기준안',43,strong=True)
    put(60,145,'48 × 64 격자에서 같은 두 코디를 입혀 얼굴과 몸의 비율을 비교합니다.',21,'#70594b')
    for i,style in enumerate(STYLES):
        x=58+i*450
        draw.rounded_rectangle((x,211,x+423,688),radius=20,fill='#fffaf1',outline='#d7c4ae',width=2)
        put(x+22,231,style.title,28,strong=True)
        put(x+22,284,style.description,17,'#755c4b')
        for off,outfit,label in ((13,DAY,'데일리'),(213,EVENING,'약속')):
            draw.rounded_rectangle((x+off,333,x+off+195,631),radius=12,fill='#f3e6d1')
            sprite=render(style,outfit).resize((192,256),Image.Resampling.NEAREST)
            board.paste(sprite,(x+off+2,346),sprite)
            put(x+off+72,601,label,16,'#6d5341')
        put(x+22,646,['기준 추천 · 홈 화면','작은 위젯 중심','코디 비교 중심'][i],18,'#6e4934',True)
    put(60,727,'공통 규격',19,'#85573c',True)
    put(60,760,'투명 PNG  ·  1px 외곽선  ·  소재당 기본색·그림자·하이라이트  ·  정수 배 확대  ·  발 기준선 y=62',19)
    board.save(path)

def verify():
    for style in STYLES:
        for outfit in (DAY,EVENING):
            sprite=render(style,outfit)
            assert sprite.size==SIZE and sprite.mode=='RGBA'
            alpha = sprite.getchannel('A')
            assert alpha.getextrema() == (0, 255) and not any(alpha.histogram()[1:255])
            assert sprite.getbbox()[3]==63
            assert len(sprite.getcolors())<=25
            assert sprite.getbbox()==render(style,DAY).getbbox()
        assert render(style,DAY).tobytes()!=render(style,EVENING).tobytes()
    assert len({render(s).tobytes() for s in STYLES})==3

if __name__=='__main__':
    verify()
    make_board(Path(__file__).with_name('PIXEL_DAY_character_study.png'))
