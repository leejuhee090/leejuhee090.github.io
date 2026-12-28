import './lint-md.mjs'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
if(process.argv.includes('--install')){
 const current=git('config','--get-regexp','^core[.]hookspath$|^core[.]repositoryformatversion$')
 const hooks=git('rev-parse','--git-path','hooks')
 const custom=existsSync(hooks)&&readdirSync(hooks).some(x=>!x.endsWith('.sample'))
 if(resolve(hooks)!==resolve('.githooks')){
  if(/core\.hookspath/i.test(current)||custom)throw Error('기존 Git 훅을 보존했습니다. 기존 훅에서 node GCC/tools/lint-md.mjs --staged 호출을 연결하세요.')
  git('config','--local','core.hooksPath','.githooks')
 }
 console.log('로컬 훅 활성화 · .githooks')
}
for(const file of ['GCC/START.md','GCC/docs/team.md','GCC/docs/NEXT.md'])console.log(readFileSync(file,'utf8'))
