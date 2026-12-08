import {createServer} from 'node:http';
import {stat,readFile,writeFile,mkdtemp,rm,realpath} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir,availableParallelism} from 'node:os';
import {join,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const env=process.env;
const root=await realpath(env.PIXELDAY_WEB_ROOT||fileURLToPath(new URL('../GCC/',import.meta.url)));
const modelPaths=[env.PIXELDAY_FLUX_MODEL,env.PIXELDAY_FLUX_VAE,env.PIXELDAY_FLUX_TEXT].map(path=>path&&resolve(path));
const executable=env.PIXELDAY_SD_CLI&&resolve(env.PIXELDAY_SD_CLI);
const style=join(root,'assets','street-pixel.png');
const required=[executable,...modelPaths,style];
const configured=(await Promise.all(required.map(async path=>path&&(await stat(path).catch(()=>null))?.isFile()))).every(Boolean);
const port=Number(env.PIXELDAY_PORT||8788);
const threads=Math.min(availableParallelism(),Math.max(1,Number(env.PIXELDAY_CPU_THREADS)||availableParallelism()-1));
const limit=4*1024*1024;
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
const prompt='Make one full-body authentic pixel-art game sprite. The first reference is the subject: preserve their face, hairstyle, clothing and pose where visible. The second reference is style only: match its deliberately drawn coarse pixel clusters, stepped ink outlines, fashion proportions and flat limited palette. Show the entire character, centered with ample margins, on a completely uniform solid bright magenta (#FF00FF) background. No scenery, text, decoration, ground shadow or border. Do not use magenta on the character.';
let busy=false;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.webmanifest':'application/manifest+json','.tflite':'application/octet-stream'};
function reply(res,status,value){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
async function input(req){
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>limit)throw Error('large');chunks.push(chunk)}
  const body=Buffer.concat(chunks);
  if(body.length<24||!body.subarray(0,8).equals(signature)||body.toString('ascii',12,16)!=='IHDR')throw Error('png');
  const width=body.readUInt32BE(16),height=body.readUInt32BE(20);
  if(!width||!height||width>1024||height>1024)throw Error('dimensions');
  return body;
}
function generate(photo,result,signal){
  const [model,vae,text]=modelPaths;
  return new Promise((done,fail)=>{
    const child=spawn(executable,['--diffusion-model',model,'--vae',vae,'--llm',text,
      '-r',photo,'-r',style,'-p',prompt,'--cfg-scale','1','--sampling-method','euler','--steps','4',
      '-W','512','-H','768','-t',String(threads),'-s','42','-o',result],
      {stdio:['ignore','ignore','inherit'],windowsHide:true,signal});
    let failed;
    child.on('error',error=>{failed=error});
    child.on('close',code=>failed?fail(failed):code===0?done():fail(Error('renderer')));
  });
}
const server=createServer(async(req,res)=>{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){
    return reply(res,403,{error:'local_only'});
  }
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return reply(res,400,{error:'bad_path'})}
  if(req.method==='GET'&&pathname==='/api/avatar/status')return reply(res,200,{available:configured});
  if(req.method==='POST'&&pathname==='/api/avatar'){
    if(!['http://127.0.0.1:'+port,'http://localhost:'+port].includes(req.headers.origin))return reply(res,403,{error:'origin'});
    if(req.headers['content-type']!=='image/png')return reply(res,415,{error:'png_required'});
    if(!configured)return reply(res,503,{error:'models_missing'});
    if(busy)return reply(res,409,{error:'busy'});
    if(Number(req.headers['content-length'])>limit)return reply(res,413,{error:'image_too_large'});
    busy=true;
    let folder;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),45*60*1000).unref();
    res.once('close',()=>{if(!res.writableFinished)controller.abort()});
    try{
      const body=await input(req);
      folder=await mkdtemp(join(tmpdir(),'pixelday-avatar-'));
      const photo=join(folder,'source.png'),result=join(folder,'result.png');
      await writeFile(photo,body);await generate(photo,result,controller.signal);
      const png=await readFile(result);
      if(!png.subarray(0,8).equals(signature))throw Error('output');
      res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});res.end(png);
    }catch(error){
      if(!res.destroyed)reply(res,error.message==='large'?413:['png','dimensions'].includes(error.message)?400:502,{error:'avatar_generation_failed'});
    }finally{
      clearTimeout(timeout);
      if(folder)await rm(folder,{recursive:true,force:true}).catch(()=>{});
      busy=false;
    }
    return;
  }
  if(req.method!=='GET')return reply(res,405,{error:'method'});
  try{
    const file=await realpath(resolve(root,'.'+(pathname==='/'?'/index.html':pathname)));
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile())return reply(res,404,{error:'not_found'});
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    createReadStream(file).pipe(res);
  }catch{return reply(res,404,{error:'not_found'});}
});
server.listen(port,'127.0.0.1',()=>console.log('PIXEL DAY: http://127.0.0.1:'+port+' · '+(configured?'CPU renderer configured':'model files or sd-cli missing')));
