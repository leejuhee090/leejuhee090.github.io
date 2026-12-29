() => {
 const out=[], root=document.documentElement;
 const reflect=(s)=>s?.match(/[\d.]+/g)?.map(Number);
 const paint=s=>{const v=reflect(s);return v&&v.length>=3&&(v[3]??1)>0?v:null};
 const box=r=>[r.x,r.y+scrollY,r.width,r.height].map(v=>Math.round(v*100)/100);
 const pushText=(str,r,s)=>{
   if(!str.trim()||!r.width||!r.height)return;
   out.push({t:'t',v:str,b:box(r),c:paint(s.color),f:parseFloat(s.fontSize),weight:Number(s.fontWeight),ls:parseFloat(s.letterSpacing)||0});
 };
 const read=(el)=>{
   const s=getComputedStyle(el),r=el.getBoundingClientRect(),tag=el.tagName.toLowerCase();
   if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0||!r.width||!r.height||r.bottom<0)return;
   const bg=paint(s.backgroundColor),bd=paint(s.borderTopColor),sw=parseFloat(s.borderTopWidth)||0,rad=parseFloat(s.borderTopLeftRadius)||0;
   if(bg||sw)out.push({t:'b',n:el.id||tag,b:box(r),bg,bd,sw,rad});
   if(tag==='dialog'){
     const back=paint(getComputedStyle(el,'::backdrop').backgroundColor);
     if(back)out.splice(out.length-(bg||sw?1:0),0,{t:'b',n:'모달 배경',b:[0,0,innerWidth,innerHeight],bg:back,sw:0,rad:0});
   }
   if(tag==='canvas'){out.push({t:'im',n:el.id||'픽셀 스프라이트',b:box(r),v:el.toDataURL().split(',')[1]});return;}
   if(tag==='img'){
     const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
     if(c.width&&c.height){c.getContext('2d').drawImage(el,0,0);out.push({t:'im',n:el.alt||'이미지',b:box(r),v:c.toDataURL().split(',')[1]});}
     return;
   }
   if(tag==='svg'){
     const copy=el.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('color',s.color);
     out.push({t:'v',n:'아이콘',b:box(r),v:copy.outerHTML});return;
   }
   if(tag==='input'&&el.type==='range'){
      const cs=['#fff0df','#f7d9c0','#edbf9d','#daa37d','#c28963','#a76d4f','#89563e','#6d4132','#503127'];
      out.push({t:'range',n:'피부색 팔레트',b:box(r),cs,value:+el.value});return;
   }
   if(tag==='input'||tag==='select'){
      const val=el.selectedOptions?.[0]?.textContent||el.value||el.placeholder;
      if(val)pushText(val,{x:r.x+10,y:r.y+(r.height-parseFloat(s.fontSize))/2,width:r.width-17,height:parseFloat(s.fontSize)*1.25},s);
      return;
   }
   for(const child of el.childNodes){
     if(child.nodeType===1){if(child.tagName==='DIALOG'&&!child.open)continue;read(child);continue;}
     if(child.nodeType!==3||!child.data.trim())continue;
     const value=child.data, range=document.createRange();
     let line='', rect=null;
     const flush=()=>{if(rect)pushText(line,rect,s);line='';rect=null;};
     for(let i=0;i<value.length;i++){
       range.setStart(child,i);range.setEnd(child,i+1);const q=range.getBoundingClientRect();
       if(!q.width)continue;
       if(rect&&Math.abs(q.y-rect.y)>2)flush();
       if(!rect)rect={x:q.x,y:q.y,width:q.width,height:q.height};
       else rect.width=Math.max(rect.width,q.right-rect.x);
       line+=value[i];
     }
     flush();
   }
 };
 read(document.body);
 return {w:innerWidth,h:Math.max(innerHeight,root.scrollHeight),bg:paint(getComputedStyle(root).backgroundColor),nodes:out};
}
