from PIL import Image,ImageDraw,ImageColor
from pathlib import Path
import base64,io,json
groups={
'상의':('top',[
 ('버건디 브이넥 니트','#652342','v'),
 ('블랙 리본 레이어드 니트','#212221','ribbon'),
 ('그레이 딥 브이넥 니트','#717b88','deep'),
 ('오트밀 퍼프 니트 레이어드','#b4a99a','puff'),
 ('아이보리 브이넥 니트','#ded5bb','v')]),
'아우터':('outer',[
 ('크림 퍼 하이넥 재킷','#ddd0af','fur'),
 ('다크 브라운 버튼 코트','#392e2b','coat'),
 ('올리브 골지 카디건','#6a6036','rib'),
 ('아이보리 벨티드 하이넥 코트','#e4d8c4','belt'),
 ('아이스 블루 후드 패딩','#c5d2dd','puffer')]),
'팬츠':('bottom',[
 ('블루그레이 밴딩 와이드 팬츠','#3a5566','sweat'),
 ('다크 브라운 크롭 팬츠','#473632','crop'),
 ('인디고 워싱 와이드 데님','#4e657f','denim'),
 ('차콜 랩 큐롯','#34373b','culottes'),
 ('중청 하이웨이스트 와이드 데님','#637992','light-denim')]),
'스커트':('skirt',[
 ('그레이 H라인 롱 스커트','#4a4d56','straight'),
 ('차콜 벨트 슬릿 롱 스커트','#393a40','slit'),
 ('크림 벨트 롱 스커트','#ddcfad','cream'),
 ('네이비 플레어 미디 스커트','#262a3c','flare'),
 ('핑크 레이스 미디 스커트','#d9bcb9','lace')])}
def sprite(cat,color,style):
    im=Image.new('RGBA',(40,44)); d=ImageDraw.Draw(im)
    def tone(f):
        return tuple(max(0,min(255,round(c*f))) for c in ImageColor.getrgb(color))
    dark,base,mid,light=tone(.44),tone(1),tone(.75),tone(1.19)
    def shape(points,fill=base,outline=None):d.polygon(points,fill=fill,outline=outline)
    def line(points,fill=mid,width=1):d.line(points,fill=fill,width=width)
    def box(bounds,fill):d.rectangle(bounds,fill=fill)
    if cat in ('top','outer'):
        hem=34 if cat=='top' or style in ('rib','puffer') else 39
        is_v=cat=='top' or style=='rib'
        if style=='puffer':
            shape([(11,12),(11,7),(14,3),(24,3),(28,7),(28,12),(24,15),(15,15)],light,dark)
            shape([(15,12),(14,8),(17,6),(23,6),(25,9),(24,13)],mid,dark)
        sleeves=[(10,11),(5,14),(2,32),(7,34),(11,24),(10,hem),(28,hem),(28,24),(32,34),(37,32),(33,14),(28,11)]
        neck=[(24,9),(20,18 if style=='deep' else 15),(15,9)] if is_v else [(24,7),(16,7)]
        shape(sleeves+neck,base,dark)
        shape([(6,16),(9,15),(6,29),(4,31)],light)
        shape([(31,16),(33,19),(36,31),(33,32)],mid)
        line([(12,20),(13,27),(12,hem-2)])
        line([(27,21),(26,31),(27,hem-2)])
        if is_v:
            line([(15,10),(20,17 if style=='deep' else 15),(24,10)],light)
            box((12,hem-3,26,hem-1),mid)
        if style in ('puff','ribbon'):
            shape([(3,27),(8,29),(8,34),(3,33)],'#eee5d6',dark)
            shape([(31,28),(35,26),(37,32),(32,34)],'#eee5d6',dark)
            if style=='ribbon':
                shape([(16,10),(26,9),(33,20),(29,21),(23,14),(22,25),(19,23),(20,13)],'#b5a794','#6c665c')
        if cat=='outer':
            line([(20,11),(20,hem-1)],dark)
            if style in ('coat','rib'):
                for y in range(15,hem-2,5):box((21,y,22,y+1),light)
            if style=='rib':
                for x in [13,16,23,26]:line([(x,16),(x,hem-2)])
            if style in ('belt','fur'):
                shape([(15,9),(16,5),(24,5),(25,10),(21,13),(18,12)],light,dark)
            if style=='belt':
                shape([(11,24),(28,23),(28,26),(18,27),(16,36),(14,40),(11,39),(15,27),(11,27)],light,mid)
            if style=='fur':
                for x,y in [(12,15),(15,21),(24,17),(25,23),(12,29),(23,32),(25,35),(31,18),(7,23),(15,35)]:box((x,y,x+1,y+1),light)
            if style=='puffer':
                for y in [15,20,25,30]:line([(10,y),(18,y+1),(28,y)],mid)
    elif cat=='bottom':
        hem={'crop':34,'culottes':23}.get(style,40)
        spread=4 if style not in ('crop','culottes') else 2
        shape([(11,4),(28,4),(31,11),(32+spread,hem),(22,hem),(20,19),(17,hem),(6-spread,hem),(8,12)],base,dark)
        box((11,5,28,7),mid)
        line([(20,8),(20,17),(19,19)],dark)
        line([(10,12),(8,24),(7,hem-2)],mid)
        line([(29,12),(30,25),(33+spread-3,hem-2)],mid)
        if 'denim' in style:
            line([(11,9),(14,12),(18,11)],light)
            line([(23,10),(27,12),(29,11)],light)
            shape([(12,15),(16,16),(14,hem-6),(10,hem-5)],light)
            shape([(25,16),(28,17),(31,hem-5),(26,hem-7)],light)
            box((20,6,21,7),'#baaa90')
        elif style=='sweat':
            line([(17,8),(16,13),(18,15)],light)
        elif style=='culottes':
            shape([(13,7),(25,8),(22,22),(7,20)],mid)
    else:
        hem=31 if style=='lace' else 39
        edge=4 if style=='flare' else 10
        shape([(11,5),(27,5),(29,12),(39-edge,hem-2),(26,hem),(11,hem),(edge,hem-2),(9,12)],base,dark)
        box((11,6,27,8),mid)
        line([(12,12),(11,25),(11,hem-4)],light)
        line([(26,13),(27,26),(28,hem-3)],mid)
        if style in ('cream','slit'):
            box((11,6,26,7),dark);box((19,5,21,8),'#a99a75')
        if style=='slit':
            shape([(17,hem),(18,hem-16),(21,hem)],(0,0,0,0))
            line([(17,hem-1),(18,hem-16),(21,hem-1)],dark)
        if style=='flare':
            for x in [14,20,24]:line([(x,10),(x+(x-20)//2,hem-3)],mid)
        if style=='lace':
            box((11,hem-6,27,hem-2),light)
            for x in range(12,29,3):box((x,hem-5,x+1,hem-4),mid)
    out=io.BytesIO();im.save(out,'PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()
items=[]
for label,(cat,styles) in groups.items():
    for i,(name,color,style) in enumerate(styles,1):
        assert Path(f'upload/{label}{i}.webp').is_file()
        items.append(dict(id=f'photo-{cat}-{i}',cat=cat,name=f'{label}{i} · {name}',color=color,season='manual',
                          fileName=f'{label}{i}.webp',sprite=sprite(cat,color,style)))
Path('work/pixelday/site/assets/test-garments.json').write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n')
