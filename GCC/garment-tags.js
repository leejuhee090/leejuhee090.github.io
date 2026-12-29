import {stylesFor} from './photo-fit-rules.js'
import {GARMENT_KINDS,FITS,FIT_CATEGORIES,PUFFER_QUILTS,PUFFER_SHAPES,normalizeGarmentRecipe} from './garment-recipe.js'
let instance=0
export function setupGarmentTags({root,select,categories,initial=null,onChange=()=>{}}){
 const prefix='garment-tag-'+(++instance)
 let state={category:'',kind:'',fit:'regular',quilt:'',shape:'',style:''}
 const el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
 const sections={}
 function section(key,title,options,selected,change,required=false){
  const f=el('fieldset','garment-tag-section');f.dataset.tagGroup=key
  const legend=el('legend','garment-tag-legend',title)
  if(required){const star=el('span','garment-tag-required',' *');star.setAttribute('aria-label','필수');legend.append(star)}
  const list=el('div','garment-tag-list')
  for(const [value,label] of Object.entries(options)){
   const wrapper=el('label','garment-tag');const radio=document.createElement('input');radio.type='radio';radio.name=prefix+'-'+key;radio.value=value;radio.checked=value===selected;radio.required=required;radio.dataset.garmentTag=key+':'+value
   radio.addEventListener('change',()=>{if(radio.checked)change(value)})
   wrapper.append(radio,el('span','garment-tag-label',label));list.append(wrapper)
  }
  f.append(legend,list);sections[key]=f;return f
 }
 const replace=(key,f)=>{const old=root.querySelector('[data-tag-group="'+key+'"]');if(old)old.remove();if(f)root.append(f)}
 const focus=(key,value)=>root.querySelector('input[data-garment-tag="'+key+':'+value+'"]')?.focus({preventScroll:true})
 const read=()=>normalizeGarmentRecipe({schema:1,category:state.category,kind:state.kind,fit:state.fit,style:state.style,puffer:{quilt:state.quilt,shape:state.shape}},state.category)
 const emit=()=>onChange(read(),{...state})
 function renderDetails(){
  for(const key of ['kind','fit','quilt','shape','style','note'])replace(key,null)
  const c=state.category;if(!Object.hasOwn(GARMENT_KINDS,c))return
  root.append(section('kind','세부 종류',GARMENT_KINDS[c],state.kind,v=>{state.kind=v;state.quilt='';state.shape='';state.style='';renderDetails();focus('kind',v);emit()},true))
  if(c==='outer'&&state.kind==='puffer'){
   root.append(section('quilt','퀼팅 모양',PUFFER_QUILTS,state.quilt,v=>{state.quilt=v;emit()},true))
   root.append(section('shape','패딩 형태',PUFFER_SHAPES,state.shape,v=>{state.shape=v;emit()},true))
  }
  if(state.kind&&Object.keys(stylesFor(c)).length&&state.kind!=='puffer')root.append(section('style','세부 모양 (선택)',{auto:'자동',...stylesFor(c)},state.style||'auto',v=>{state.style=v==='auto'?'':v;emit()}))
  if(FIT_CATEGORIES.has(c))root.append(section('fit','핏',FITS,state.fit,v=>{state.fit=v;emit()}))
  if(c==='outer'&&state.kind==='puffer'){const n=el('p','garment-tag-hint','선택한 특징은 패딩의 3D 기본 틀을 고르는 기준으로 저장돼요.');n.dataset.tagGroup='note';root.append(n)}
 }
 function setCategory(c,{notify=true}={}){
  if(!Object.hasOwn(categories,c))c=''
  if(c!==state.category){state={category:c,kind:'',fit:'regular',quilt:'',shape:'',style:''};select.value=c;renderDetails()}
  root.querySelectorAll('input[data-garment-tag^="category:"]').forEach(r=>r.checked=r.value===c)
  if(notify)emit()
 }
 const unselected=new Option('종류를 선택하세요','');unselected.disabled=true
 select.replaceChildren(unselected,...Object.entries(categories).map(([k,v])=>new Option(v,k)))
 select.hidden=true;select.setAttribute('aria-hidden','true');select.tabIndex=-1
 root.append(section('category','옷 종류',categories,'',v=>setCategory(v),true))
 const prior=normalizeGarmentRecipe(initial,initial?.category)
 setCategory(prior?.category||initial?.category||'',{notify:false})
 if(prior){state={category:prior.category,kind:prior.kind,fit:prior.fit||'regular',quilt:prior.puffer?.quilt||'',shape:prior.puffer?.shape||'',style:prior.style||''};renderDetails()}
 select.onchange=()=>setCategory(select.value)
 return {read,reset(){setCategory('',{notify:false})},category:()=>state.category,selection:()=>({...state})}
}
