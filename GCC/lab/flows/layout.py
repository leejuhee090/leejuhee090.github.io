import json
import re
import subprocess
from pathlib import Path

base = Path(__file__).parent
charts = []
for chunk in (base / 'flows.txt').read_text().split('## ')[1:]:
    header, *lines = chunk.strip().splitlines()
    code, title, source = header.split(' | ')
    nodes, edges = {}, []
    for line in lines:
        fields = line.split(' > ')
        def parse(token):
            match = re.fullmatch(r'([@?]?)(\w+)(?:=(.*))?', token)
            if not match:
                raise ValueError((code, token))
            kind, key, label = match.groups()
            if label is not None:
                if key in nodes:
                    raise ValueError((code, key))
                nodes[key] = (kind, label)
            return key
        parent = parse(fields[0])
        for field in fields[1:]:
            label = ''
            if field.startswith('['):
                label, field = field[1:].split('] ', 1)
            child = parse(field)
            edges.append((parent, child, label))
            parent = child
    declared = set(nodes)
    assert all(a in declared and b in declared for a,b,_ in edges), (code, set((x for e in edges for x in e[:2]))-declared)
    for key,(kind,label) in nodes.items():
        if kind=='?':
            branches=[name for a,_,name in edges if a==key]
            assert len(branches)>=2 and all(branches), (code,key,branches)
    dot = ['digraph G {graph [rankdir=TB, nodesep=.32, ranksep=.36, pad=.07, splines=polyline];',
           'node [fixedsize=true, fontname="Noto Sans CJK KR", fontsize=13];',
           'edge [fontname="Noto Sans CJK KR", fontsize=11, arrowsize=.65];']
    for key,(kind,label) in nodes.items():
        ln=max(len(s) for s in label.split('<br>'))
        width=max(2.15,min(4.8,(ln*13+46)/72))
        if kind=='?': width=min(5.5,width*1.28)
        height=.57 if '<br>' not in label else .75
        shape='diamond' if kind=='?' else 'box'
        dot.append(f'{key} [label={json.dumps(label.replace("<br>",chr(10)),ensure_ascii=False)}, width={width:.2f},height={height:.2f},shape={shape}];')
    for a,b,label in edges:
        dot.append(f'{a} -> {b} [label={json.dumps(label,ensure_ascii=False)}];')
    data=json.loads(subprocess.check_output(['dot','-Tjson'],input=('\n'.join(dot)+'\n}').encode()))
    _,_,W,H=map(float,data['bb'].split(','))
    output=[]
    for n in data['objects']:
        x,y=map(float,n['pos'].split(','))
        w,h=72*float(n['width']),72*float(n['height'])
        kind,label=nodes[n['name']]
        output.append([kind,label,round(x-w/2,1),round(H-y-h/2,1),round(w,1),round(h,1)])
    lines=[]
    for edge in data['edges']:
        parts=[]
        for item in edge.get('_draw_',[])+edge.get('_hdraw_',[]):
            points=item.get('points')
            if not points:continue
            pts=[[round(x,1),round(H-y,1)] for x,y in points]
            parts.append([item['op'],pts])
        label=edge.get('label','')
        lx,ly=map(float,edge['lp'].split(',')) if label and 'lp' in edge else (0,H)
        lines.append([parts,label,round(lx,1),round(H-ly,1)])
    charts.append(dict(code=code,title=title,source=source,w=round(W,1),h=round(H,1),nodes=output,edges=lines))

for g in sorted(set(c['code'][0] for c in charts)):
    (base / f'{g}.json').write_text(json.dumps([c for c in charts if c['code'][0]==g],ensure_ascii=False,separators=(',',':')))
print('charts',len(charts),'nodes',sum(len(c['nodes']) for c in charts),'edges',sum(len(c['edges']) for c in charts))
print([(g,max(c['w'] for c in charts if c['code'][0]==g)) for g in sorted(set(c['code'][0] for c in charts))])
