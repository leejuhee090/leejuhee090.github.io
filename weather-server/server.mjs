import {createServer} from 'node:http';
import {readFileSync, writeFileSync, renameSync} from 'node:fs';

const env=process.env;
const counterFile=env.WEATHER_COUNTER_FILE || './weather-quota.json';
let counters;
try { counters=JSON.parse(readFileSync(counterFile,'utf8')); }
catch(e){if(e.code!=='ENOENT')throw e;counters={};}
const cache=new Map(), active=new Map();
const integerLimit=(value,maximum)=>value===undefined?maximum:/^\d+$/.test(value)?Math.min(Number(value),maximum):0;
const providers=[
  {id:'weatherapi',key:env.WEATHERAPI_KEY,max:integerLimit(env.WEATHERAPI_MONTHLY_LIMIT,100000),get:weatherApi},
  {id:'google',key:env.GOOGLE_WEATHER_KEY,max:integerLimit(env.GOOGLE_WEATHER_MONTHLY_LIMIT,10000),get:google},
  {id:'kma',key:env.KMA_SERVICE_KEY,get:kma}
];

function reserve(provider){
  if(provider.max===undefined)return true;
  const zone=provider.id==='google'?'America/Los_Angeles':'UTC';
  const now=new Date();
  const month=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit'}).format(now);
  const previous=counters[provider.id];
  const count=previous?.month===month?previous.count:0;
  if(count>=provider.max)return false;
  const next={...counters,[provider.id]:{month,count:count+1}};
  writeFileSync(counterFile+'.tmp',JSON.stringify(next),{mode:0o600});
  renameSync(counterFile+'.tmp',counterFile);counters=next;
  return true;
}
async function json(base,query){
  const response=await fetch(base+'?'+new URLSearchParams(query),{signal:AbortSignal.timeout(6500)});
  if(!response.ok)throw Error('upstream');
  return response.json();
}
const numeric=(value)=>typeof value==='string'&&value.trim()!==''?Number(value):value;
function normalize(source,temp,feel,prob,rain,wind,code){
  if(!Number.isFinite(temp)||!Number.isFinite(wind))throw Error('missing data');
  return {source,temp,feel:Number.isFinite(feel)?feel:temp,prob:Number.isFinite(prob)?prob:null,
    rain:Number.isFinite(rain)?rain:0,wind,code};
}
const weatherApiCodes={
  1000:0,1003:2,1006:3,1009:3,1030:45,1063:51,1066:71,1069:71,1072:51,1087:95,
  1114:75,1117:75,1135:45,1147:48,1150:51,1153:51,1168:51,1171:53,1180:51,
  1183:51,1186:61,1189:61,1192:65,1195:65,1198:51,1201:61,1204:71,1207:75,
  1210:71,1213:71,1216:73,1219:73,1222:75,1225:75,1237:77,1240:51,1243:65,
  1246:65,1249:71,1252:75,1255:71,1258:75,1261:77,1264:77,1273:95,1276:95,1279:95,1282:95
};
async function weatherApi(lat,lon,key,slot){
  const data=await json('https://api.weatherapi.com/v1/forecast.json',{key,q:lat+','+lon,days:slot?.kind==='tomorrow'?2:1,aqi:'no',alerts:'no'});
  const c=data.current;
  const forecast=data.forecast?.forecastday?.[slot?.kind==='tomorrow'?1:0];
  const wanted=slot?forecast?.date+' '+slot.time.slice(0,2)+':00':data.location?.localtime?.slice(0,13)+':00';
  const hour=forecast?.hour?.find(h=>h.time===wanted);
  if(slot?.kind==='tomorrow'&&!hour)throw Error('missing forecast');
  const view=hour&&slot&&(slot.kind==='tomorrow'||wanted>=data.location?.localtime)?hour:c;
  return normalize('WeatherAPI.com',view.temp_c,view.feelslike_c,hour?.chance_of_rain,view.precip_mm,view.wind_kph/3.6,weatherApiCodes[view.condition?.code]??3);

}
function googleCode(type=''){
  if(type.includes('THUNDER'))return 95;
  if(type.includes('HEAVY_SNOW')||type==='BLIZZARD')return 75;
  if(type.includes('SNOW')||type.includes('SLEET'))return 71;
  if(type.includes('HEAVY_RAIN')||type.includes('HEAVY_SHOWERS'))return 65;
  if(type.includes('LIGHT_RAIN')||type.includes('DRIZZLE'))return 51;
  if(type.includes('RAIN')||type.includes('SHOWERS'))return 61;
  if(type.includes('FOG')||type==='HAZE')return 45;
  if(type==='CLEAR'||type==='MOSTLY_CLEAR')return 0;
  return type==='PARTLY_CLOUDY'?2:3;
}
async function google(lat,lon,key){
  const c=await json('https://weather.googleapis.com/v1/currentConditions:lookup',
    {key,'location.latitude':lat,'location.longitude':lon,unitsSystem:'METRIC'});
  return normalize('Google Maps',c.temperature?.degrees,c.feelsLikeTemperature?.degrees,
    c.precipitation?.probability?.percent,c.precipitation?.qpf?.quantity,c.wind?.speed?.value/3.6,googleCode(c.weatherCondition?.type));
}
function grid(lat,lon){
  const rad=Math.PI/180, earth=6371.00877/5, p1=30*rad,p2=60*rad,p0=38*rad;
  const tangent=p=>Math.tan(Math.PI*.25+p*.5);
  const n=Math.log(Math.cos(p1)/Math.cos(p2))/Math.log(tangent(p2)/tangent(p1));
  const f=tangent(p1)**n*Math.cos(p1)/n;
  const r=earth*f/tangent(lat*rad)**n, origin=earth*f/tangent(p0)**n;
  const theta=(lon-126)*rad*n;
  return [Math.round(r*Math.sin(theta)+43),Math.round(origin-r*Math.cos(theta)+136)];
}
async function kma(lat,lon,key){
  const [nx,ny]=grid(lat,lon);
  const time=new Date(Date.now()+9*3600000-15*60000).toISOString();
  const data=await json('https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst',
    {serviceKey:key,base_date:time.slice(0,10).replaceAll('-',''),base_time:time.slice(11,13)+'00',nx,ny,numOfRows:20,dataType:'JSON'});
  const entries=data.response?.body?.items?.item;
  if(!entries)throw Error('missing data');
  const value=Object.fromEntries(entries.map(i=>[i.category,i.obsrValue]));
  const rain=numeric(value.RN1),type=Number(value.PTY);
  if(!Number.isFinite(type))throw Error('missing weather condition');
  // Clear skies cannot be inferred from an absence of precipitation.
  return normalize('기상청 초단기실황',numeric(value.T1H),null,null,rain,numeric(value.WSD),[-1,rain>=8?65:61,71,71,3,51,71,71][type]??3);
}
async function lookup(lat,lon,korean,slot){
  for(const provider of providers){
    if(!provider.key||(provider.id==='kma'&&!korean)||(slot?.kind==='tomorrow'&&provider.id!=='weatherapi'))continue;
    try{if(reserve(provider))return await provider.get(lat,lon,provider.key,slot);}
    catch{ /* Try the next configured provider without exposing upstream URLs or keys. */ }
  }
  return null;
}
function cachedLookup(lat,lon,korean,slot){
  const key=[lat,lon,korean,slot?.kind,slot?.time].join(',');
  const saved=cache.get(key);
  if(saved&&saved.expires<=Date.now())cache.delete(key);
  if(saved?.expires>Date.now())return Promise.resolve(saved.weather);
  if(active.has(key))return active.get(key);
  const job=lookup(lat,lon,korean,slot).then(weather=>{
    if(cache.size>=2000)cache.delete(cache.keys().next().value);
    const ttl=weather?15*60000:30*1000;
    const entry={weather,expires:Date.now()+ttl};
    cache.set(key,entry);
    setTimeout(()=>{if(cache.get(key)===entry)cache.delete(key);},ttl).unref();
    return weather;
  }).finally(()=>active.delete(key));
  active.set(key,job);return job;
}
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const origin=req.headers.origin;
  if(env.WEATHER_WEB_ORIGIN&&origin===env.WEATHER_WEB_ORIGIN)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const send=(status,body)=>{res.writeHead(status);res.end(JSON.stringify(body));};
  if(req.method!=='GET'||url.pathname!=='/weather')return send(404,{error:'not_found'});
  const lat=Number(url.searchParams.get('lat')??NaN),lon=Number(url.searchParams.get('lon')??NaN);
  if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)return send(400,{error:'invalid_coordinates'});
  const korean=url.searchParams.get('country')==='KR'&&lat>=33&&lat<=39&&lon>=124&&lon<=132;
  const kind=url.searchParams.get('slot'),time=url.searchParams.get('time');
  const slot=['today','tomorrow'].includes(kind)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?{kind,time}:undefined;
  try{
    const result=await cachedLookup(Number(lat.toFixed(2)),Number(lon.toFixed(2)),korean,slot);
    return result?send(200,result):send(503,{error:'weather_unavailable'});
  }catch{return send(503,{error:'weather_unavailable'});}
}).listen(Number(env.PORT||8787));
