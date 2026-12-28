// 외부 패키지 없이 새 복제본과 Git 인덱스의 문서를 동일 규칙으로 검사한다.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {dirname,resolve,relative,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
process.chdir(root)
const staged=process.argv.includes('--staged')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32e6})
function walk(p){
 return readdirSync(p,{withFileTypes:true}).flatMap(x=>{
  if(x.isSymbolicLink()||['node_modules','.git','private','__pycache__'].includes(x.name))return []
  const f=join(p,x.name)
  return x.isDirectory()?walk(f):[f]
 })
}
const files=new Set(staged?git('ls-files','-z').split('\0'):['AGENTS.md',...walk('GCC')])
const read=f=>staged?git('show',':'+f):readFileSync(f,'utf8')
const present=f=>staged?(files.has(f)||[...files].some(x=>x.startsWith(f+'/'))):existsSync(f)
const docs=[...files].filter(f=>/^(AGENTS\.md|GCC\/.*\.md)$/i.test(f))
let errors=0
function bad(f,n,t){console.error(f+':'+n+' '+t);errors++}
for(const f of ['AGENTS.md','GCC/START.md','GCC/README.md',...['NEXT','team','planning','finance','marketing','design','development','versions'].map(x=>'GCC/docs/'+x+'.md')]){
 if(!present(f))bad(f,1,'필수 문서 없음')
}
for(const f of docs){
 if(!present(f))continue
 const s=read(f).replaceAll('\r\n','\n')
 if(!s.endsWith('\n'))bad(f,1,'파일 끝에 줄바꿈 필요')
 let fence='',depth=0,h1=0
 for(const [i,line] of s.split('\n').entries()){
  const marker=line.match(/^\s*(`{3,}|~{3,})/)?.[1]
  if(marker){if(!fence)fence=marker;else if(marker===fence)fence='';continue}
  if(fence)continue
  if(/^(<<<<<<<|=======|>>>>>>>)/.test(line)||/\t| $/.test(line))bad(f,i+1,'충돌 표식, 탭 또는 줄 끝 공백')
  const level=line.match(/^(#{1,6})\s+\S/)?.[1].length
  if(level){if(level>depth+1)bad(f,i+1,'제목 단계 누락');depth=level;if(level===1)h1++}
  for(const m of line.matchAll(/\[[^\]]*\]\(([^ )]+)\)/g)){
   if(/^(?:https?:|mailto:|#)/.test(m[1]))continue
   const path=relative(root,resolve(dirname(f),decodeURI(m[1].split(/[?#]/)[0]))).replace(/\/$/,'')
   if(path.startsWith('..')||!present(path))bad(f,i+1,'로컬 링크 오류 '+m[1])
  }
 }
 if(fence||h1!==1)bad(f,1,'제목 1개 및 코드 블록 닫힘 확인')
}
if(errors)process.exit(1)
console.log('GCC Markdown lint OK · '+docs.length+' files'+(staged?' · staged':''))
