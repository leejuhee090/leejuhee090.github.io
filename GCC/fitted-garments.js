// Garment coordinates are measured on the approved 45 × 106 avatar.
const designs = {
  top: [
    ['#5a203c','deep'],['#242323','ribbon'],['#67707b','turtleneck'],
    ['#b0a393','puff'],['#d7cfb2','v']
  ],
  outer: [
    ['#d9c7a6','fur',65],['#39302e','coat',76],['#716440','rib',57],
    ['#e5d8c2','belt',71],['#c2d2df','puffer',62]
  ],
  bottom: [
    ['#385063','wide',97],['#473631','crop',90],['#405d7b','denim',99],
    ['#38383d','wrap',69],['#5a7491','wash',98]
  ],
  skirt: [
    ['#49505a','straight',87],['#3b3a41','slit',88],['#e2d3b6','belt',86],
    ['#25293e','flare',80],['#dcbec6','lace',76]
  ],
  dress: [['#e8e7e2','buttons',83],['#25314b','bow',86]],
  shoes: [['#352723','tall',74],['#27272a','buckle',85]],
  bag: [['#56526b','stripe'],['#4d3a32','boston']],
  jewelry: [['#b79358','pendant'],['#cabfc2','hoop']]
};

export function drawFittedGarment(item, surface, brush, tone) {
  const match=/^photo-([a-z]+)-(\d+)$/.exec(item.id||'');
  const design=match&&designs[item.cat]?.[Number(match[2])-1];
  if(!design||match[1]!==item.cat)return null;
  const [base,style,hem]=design;
  const canvas=surface(45,106);
  const {box,line,poly}=brush(canvas);
  const edge=tone(base,-.45),shadow=tone(base,-.19),light=tone(base,.29);
  const shape=(points,color=base)=>poly(points,color);
  const seam=(x,y,toX,toY,color=shadow)=>line(x,y,toX,toY,color);

  function sleeves(finish,puff=false){
    for(const mirror of [false,true]){
      const side=(x,y)=>[mirror?45-x:x,y];
      const points=[[13,32],[10,33],[puff?7:8,38],[7,46],[6,finish-2],[7,finish],[12,finish],[13,finish-2],[14,42],[16,35]];
      shape(points.map(([x,y])=>side(x,y)),edge);
      shape(points.map(([x,y])=>side(x+(x<11?1:0),y+(y===finish?-1:1))),base);
      seam(...side(9,40),...side(8,finish-3),light);
      seam(...side(8,finish-2),...side(12,finish-2),shadow);
    }
  }
  function upper(end,v){
    shape([[11,34],[17,30],[22,32+v],[28,30],[34,34],[31,44],[32,end],[13,end],[14,44]],edge);
    shape([[12,35],[17,32],[22,34+v],[28,32],[33,35],[30,44],[31,end-1],[14,end-1],[15,44]],base);
    seam(17,32,22,34+v,light);
    seam(22,34+v,28,32,light);
  }
  function buttons(start,end,step){
    for(let y=start;y<end;y+=step)box(22,y,1,1,light);
  }

  switch(item.cat){
    case 'top': {
      const end=style==='deep'?53:55;
      sleeves(57,style==='puff');
      upper(end,style==='deep'?9:style==='v'?5:1);
      seam(14,end-2,30,end-2,shadow);
      if(style==='turtleneck'){
        shape([[18,30],[19,27],[25,27],[26,31],[23,36],[19,34]],'#efeae0');
        seam(21,34,20,48,'#ded8cf');
      }
      if(style==='ribbon'){
        shape([[16,34],[21,37],[25,35],[30,33],[29,38],[24,39],[27,47],[22,42],[20,48],[20,39],[16,39]],'#888173');
      }
      if(style==='puff'){
        box(7,53,5,4,'#e7dcd0');box(33,53,5,4,'#e7dcd0');
      }
      break;
    }
    case 'outer': {
      sleeves(61,style==='fur'||style==='puffer');
      upper(hem,style==='rib'?7:2);
      if(style==='puffer'){
        shape([[15,33],[16,30],[20,29],[25,29],[29,31],[30,34],[26,37],[19,37]],shadow);
        for(let y=40;y<hem;y+=5)seam(14,y,31,y,shadow);
        seam(22,36,22,hem-1,edge);
      }else{
        seam(22,39,22,hem-1,edge);
        buttons(40,hem-2,4);
      }
      if(style==='rib'){
        for(const x of [16,18,25,27])seam(x,42,x,54,shadow);
      }
      if(style==='belt'){
        seam(13,50,31,50,edge);seam(14,51,30,51,light);
        shape([[23,50],[26,50],[24,62],[22,62]],shadow);
      }
      if(style==='coat'||style==='belt')seam(26,54,29,54,shadow);
      if(style==='fur'){
        for(const [x,y] of [[15,39],[18,43],[26,44],[30,41],[16,49],[29,52],[18,55],[27,58],[17,61],[25,63]])box(x,y,2,1,light);
      }
      break;
    }
    case 'bottom': {
      const width=style==='wide'||style==='denim'||style==='wash'?2:0;
      shape([[14,50],[30,50],[32,55],[33+width,hem],[24,hem],[22,68],[21,68],[20,hem],[11-width,hem],[12,57]],edge);
      shape([[15,51],[29,51],[31,56],[32+width,hem-1],[25,hem-1],[23,64],[20,64],[19,hem-1],[12-width,hem-1],[13,57]],base);
      seam(15,53,29,53,light);seam(22,54,22,62,shadow);
      seam(15,59,13-width,hem-3,light);seam(29,58,31+width,hem-3,shadow);
      if(style==='denim'||style==='wash'){
        shape([[15,60],[19,58],[18,78],[14,88]],light);
        shape([[25,59],[28,60],[31,87],[27,77]],light);
      }
      if(style==='wrap')seam(24,54,15,hem-2,light);
      break;
    }
    case 'skirt':
    case 'dress': {
      const dress=item.cat==='dress';
      if(dress){sleeves(60);upper(54,style==='bow'?3:1);}
      const spread=dress||style==='flare'?6:3;
      const points=[[14,50],[30,50],[34+spread,hem-2],[29,hem],[15,hem],[11-spread,hem-2]];
      shape(points,edge);
      shape([[15,52],[29,52],[33+spread,hem-2],[28,hem-1],[16,hem-1],[12-spread,hem-2]],base);
      seam(15,52,29,52,light);
      seam(18,55,14,hem-2,shadow);
      seam(27,55,31,hem-2,shadow);
      if(style==='slit')brush(canvas).ctx.clearRect(25,hem-8,2,8);
      if(style==='belt'){seam(14,52,30,52,'#373236');box(22,51,2,2,'#b2a383')}
      if(style==='lace')for(let x=10;x<34;x+=3)box(x,hem-2,2,1,light);
      if(style==='buttons'){seam(22,35,22,50,shadow);buttons(37,51,4);}
      if(style==='bow')shape([[15,33],[21,36],[26,33],[28,35],[25,38],[27,44],[22,40],[20,44],[19,39],[16,39]],'#685970');
      break;
    }
    case 'shoes':
      for(const x of [13,24]){
        shape([[x,hem],[x+7,hem],[x+7,98],[x+9,101],[x+8,105],[x-3,105],[x-4,103],[x,98]],edge);
        shape([[x+1,hem+1],[x+6,hem+1],[x+6,99],[x+8,102],[x+7,104],[x-2,104],[x-2,102],[x+1,98]],base);
        seam(x+2,hem+2,x+2,98,light);
        if(style==='buckle'){seam(x,94,x+7,94,edge);box(x+4,93,2,2,'#ada6a1')}
      }
      break;
    case 'bag':
      seam(30,43,34,58,edge);seam(40,43,41,58,edge);seam(30,43,40,43,edge);
      shape([[32,55],[42,55],[44,58],[44,70],[32,71],[30,68],[30,58]],edge);
      shape([[33,56],[41,56],[43,59],[43,69],[33,70],[31,67],[31,59]],base);
      if(style==='stripe')for(const x of [33,36,39,42])seam(x,57,x,69,light);
      else seam(32,60,42,60,light);
      break;
    case 'jewelry':
      if(style==='pendant'){seam(18,29,22,37,base);seam(27,29,22,37,base);box(21,37,2,2,light);}
      else{box(13,22,2,3,light);box(31,22,2,3,light);}
      break;
  }
  return canvas;
}
