// 계정과 요청별로 폴더를 분리한다. 브라우저가 파일 경로를 지정할 수 없다.
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
const {O_RDONLY,O_NOFOLLOW,O_NONBLOCK}=fs.constants
function make(dir){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 if(!fs.lstatSync(dir).isDirectory())throw Error('관리 폴더를 확인하세요.')
 return dir
}
export function folders(dir,db){
 const root=make(path.join(dir,'Requests'))
 for(const {id} of db.prepare('SELECT id FROM users').all())make(path.join(root,id))
 // 재시작 시 이전 실행의 작업 폴더만 정리한다.
 const clean=()=>{
  for(const {id,who} of db.prepare("SELECT id,who FROM jobs WHERE mode='manual'").all()){
   if(!/^id0[1-5]$/.test(who)||!/^req-[a-f0-9-]{36}$/.test('req-'+id))continue
   const folder=path.join(root,who,'req-'+id)
   if(fs.existsSync(path.join(folder,'.pixelday')))fs.rmSync(folder,{recursive:true,force:true})
  }
 }
 clean()
 return (user,id,photos,hair,finish)=>{
  const folder=path.join(root,user,'req-'+id)
  fs.mkdirSync(folder,{mode:0o700})
  let timer
  const remove=()=>{
   clearInterval(timer)
   try{fs.rmSync(folder,{recursive:true,force:true})}catch{console.error('작업 폴더 정리 필요',folder)}
  }
  try{
   fs.writeFileSync(path.join(folder,'.pixelday'),'1')
   const input=make(path.join(folder,'01-IN')),output=make(path.join(folder,'02-OUT'))
   photos.forEach((p,i)=>fs.writeFileSync(path.join(input,'face-'+(i+1)+'.jpg'),Buffer.from(p.split(',')[1],'base64')))
   fs.writeFileSync(path.join(folder,'prompt.txt'),
    '첨부한 사진 속 성인 본인의 얼굴형, 이목구비, 나이와 피부색을 유지한 실사 아바타 한 장을 만들어줘. 정면 응시, 고개 기울기 없이 눈과 어깨 수평, 자연스러운 표정. 머리 전체가 보이는 가슴 위 구도, '+['긴 생머리','단발','낮은 묶음머리와 가벼운 앞머리'][hair]+'. 회색 스튜디오 배경, 올리브 카디건. 셀카 각도, 다른 인물, 장신구와 원본 배경은 제외해줘.')
   let last=''
   timer=setInterval(()=>{
    try{
     if(!fs.lstatSync(output).isDirectory())return
     const files=fs.readdirSync(output).filter(x=>!x.startsWith('.')&&/\.(png|jpe?g|webp)$/i.test(x))
     if(files.length!==1){last='';return}
     const file=path.join(output,files[0]),st=fs.lstatSync(file)
     if(!st.isFile()||st.nlink!==1||st.size<16||st.size>12*1024*1024)return
     const stamp=JSON.stringify([file,st.size,st.mtimeMs])
     if(last!==stamp){last=stamp;return}
     const fd=fs.openSync(file,O_RDONLY|O_NOFOLLOW|O_NONBLOCK)
     let b
     try{
      const check=fs.fstatSync(fd)
      if(!check.isFile()||check.ino!==st.ino||check.size!==st.size)return
      b=fs.readFileSync(fd)
     }finally{fs.closeSync(fd)}
     // 다운로드가 아직 진행 중인 파일은 전송하지 않는다.
     const type=b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.subarray(-8).toString('hex')==='49454e44ae426082'?'png':
      b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9?'jpeg':
      b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length?'webp':null
     if(type)finish('data:image/'+type+';base64,'+b.toString('base64'))
    }catch{/* 파일 이동 중에는 다음 주기에 다시 확인 */}
   },1500)
   const open=()=>{if(process.platform==='darwin')spawn('open',[folder])}
   open()
   return {remove,open}
  }catch(e){remove();throw e}
 }
}
