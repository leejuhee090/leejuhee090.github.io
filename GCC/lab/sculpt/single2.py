from pathlib import Path
import json,re,base64,os
os.chdir('deploy')
def data(p,m):return 'data:'+m+';base64,'+base64.b64encode(Path(p).read_bytes()).decode()
def link(p):return 'data:text/javascript;base64,'+base64.b64encode(p.encode()).decode()
mods={}
def pack(name):
 if name in mods:return
 mods[name]=''
 s=Path(name).read_text()
 def sub(m):
  key=m[1];pack(key);return "from 'px-"+key+"'"
 s=re.sub(r"from ['\"]\./([\w.-]+\.js)(?:\?[^'\"]+)?['\"]",sub,s)
 s=s.replace("new URL('./looks120-' + i + '.json?v=photo38', import.meta.url)",'window.hairRows[i]').replace("'./assets/test-garments.json?v=photo38'",'window.stockFile').replace("'./type2/'+k+'.png'",'window.kitFiles[k]').replace('new URL(location.pathname, location.origin)','new URL(location.href)').replace("'pixelday.web.v1'","'pixelday.type2.demo.v1'")
 mods[name]=link(s)
pack('app120.js')
s=Path('index.html').read_text().replace('./assets/sun.png',data('assets/sun.png','image/png'))
s=re.sub('<link[^>]*>','',s)
s=s.replace('</head>','<style>'+Path('style.css').read_text()+Path('zig.css').read_text()+'</style></head>')
files={k:data('type2/'+k+'.png','image/png') for k in ['base','head','torso']}
t='<script>window.kitFiles='+json.dumps(files)+';window.hairRows='+json.dumps([data('looks120-%d.json'%i,'application/json') for i in range(5)])+';window.stockFile='+json.dumps(data('assets/test-garments.json','application/json'))+'</script>'
s=s.replace('<script type="module" src="./app120.js?v=type2"></script>',t+'<script type="importmap">'+json.dumps({'imports':{'px-'+k:v for k,v in mods.items()}})+'</script><script type="module">import "px-app120.js"</script>')
Path('/mnt/data/PIXEL-DAY-Switch.html').write_text(s)
