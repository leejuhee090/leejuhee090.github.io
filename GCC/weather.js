export const cities={'서울':[37.57,126.98],'부산':[35.18,129.08],'인천':[37.46,126.71],'대구':[35.87,128.6],'대전':[36.35,127.38],'광주':[35.16,126.85],'울산':[35.54,129.31],'세종':[36.48,127.29],'춘천':[37.88,127.73],'강릉':[37.75,128.88],'수원':[37.26,127.03],'청주':[36.64,127.49],'전주':[35.82,127.15],'제주':[33.5,126.53],'도쿄':[35.68,139.76],'뉴욕':[40.71,-74.01],'런던':[51.51,-.13],'파리':[48.86,2.35],'시드니':[-33.87,151.21]};
export const samples={mild:{label:'맑은 날',desc:'맑음',temp:18,feel:17,prob:10,rain:0,wind:2.2,code:0},rain:{label:'비 오는 날',desc:'비',temp:16,feel:14,prob:85,rain:2.8,wind:3.5,code:61},cold:{label:'추운 날',desc:'구름 조금',temp:1,feel:-4,prob:10,rain:0,wind:5.8,code:2},hot:{label:'더운 날',desc:'맑음',temp:30,feel:32,prob:5,rain:0,wind:1.4,code:0},wind:{label:'바람 부는 날',desc:'구름 많음',temp:17,feel:12,prob:15,rain:0,wind:8,code:3}};
Object.assign(samples,{
  cloudy:{...samples.mild,label:'흐림',desc:'흐림',code:3},
  drizzle:{...samples.rain,label:'약한 비',desc:'약한 비',rain:.3,code:51},
  downpour:{...samples.rain,label:'폭우',desc:'폭우',rain:12,code:65},
  thunder:{...samples.rain,label:'천둥번개를 동반한 폭우',desc:'뇌우',rain:18,code:95},
  snow:{...samples.cold,label:'약한 눈',desc:'약한 눈',feel:-2,rain:.5,code:71},
  blizzard:{...samples.cold,label:'폭설',desc:'폭설',feel:-8,rain:5,code:75},
  breeze:{...samples.mild,label:'약한 바람',desc:'약한 바람',wind:4},
});
samples.rain.label='적당한 비';
samples.wind.label='강한 바람';
export function example(key){return {...samples[key],place:'서울',source:'예시 날씨',sample:key}}
export async function readWeather(lat,lon,place,signal,country,slot){
  const proxy=document.querySelector('meta[name="pixelday-weather-endpoint"]')?.content;
  if(proxy){
    const url=new URL(proxy,location.href);
    url.search=new URLSearchParams({lat:lat.toFixed(2),lon:lon.toFixed(2),...(country?{country}:{}),...(slot?{slot:slot.kind,time:slot.time}:{})});
    const response=await fetch(url,{signal});
    if(!response.ok)throw Error('weather');
    const result=await response.json();
    if(![result.temp,result.feel,result.wind,result.code].every(Number.isFinite))throw Error('weather');
    const code=result.code;
    const desc=code<0?'강수 없음':code===0?'맑음':code===2?'구름 조금':code===3?'흐림':code<=48?'안개':code>=95?'뇌우':(code>=71&&code<=77)||[85,86].includes(code)?'눈':'비';
    return {...result,desc,place};
  }

  const fields=['temperature_2m','apparent_temperature','precipitation','weather_code','wind_speed_10m'];
  const params=new URLSearchParams({latitude:lat.toFixed(2),longitude:lon.toFixed(2),current:fields.join(','),hourly:['precipitation_probability',...fields].join(','),wind_speed_unit:'ms',timezone:'auto',forecast_days:slot?.kind==='tomorrow'?'2':'1'});
  const res=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal});if(!res.ok)throw Error('weather');
  const data=await res.json(),c=data.current;if(!c||!fields.every(key=>Number.isFinite(c[key])))throw Error('weather');
  const time=data.hourly?.time||[];
  const day=slot?.kind==='tomorrow'?time.find(t=>t.slice(0,10)!==c.time.slice(0,10))?.slice(0,10):c.time.slice(0,10);
  const wanted=slot?day+'T'+slot.time.slice(0,2)+':00':c.time.slice(0,13)+':00';
  const idx=time.indexOf(wanted), hour=Object.fromEntries(fields.map(key=>[key,data.hourly?.[key]?.[idx]]));
  if(slot?.kind==='tomorrow'&&!fields.every(key=>Number.isFinite(hour[key])))throw Error('forecast');
  const view=slot&&fields.every(key=>Number.isFinite(hour[key]))&&wanted>=c.time?hour:c;
  const prob=data.hourly?.precipitation_probability?.[idx]??null,code=view.weather_code;
  const desc=code===0?'맑음':code<=2?'구름 조금':code===3?'흐림':code<=48?'안개':code>=95?'뇌우':(code>=71&&code<=77)||code===85||code===86?'눈':'비';
  return {place,source:'Open-Meteo · '+(view===hour?wanted.slice(11,16)+' 예보':c.time.slice(11,16)+' 실황'),temp:view.temperature_2m,feel:view.apparent_temperature,prob,rain:view.precipitation,wind:view.wind_speed_10m,code,desc};

}
const piece=(cat,name,color,style)=>({cat,name,color,style});
export function recommend(w) {
  const snow=(w.code>=71&&w.code<=77)||[85,86].includes(w.code);
  const wet=!snow&&(w.rain>0||w.prob>=60||w.code>=51),cold=w.feel<=6,hot=w.feel>=26,wind=w.wind>=6;
  const state=w.code>=95?'thunder':snow?([75,86].includes(w.code)?'blizzard':'snow'):
    wet?(w.rain>=8||[65,82].includes(w.code)?'downpour':w.rain<=.5&&w.code<61?'drizzle':'rain'):
    wind?'wind':hot?'hot':w.wind>=3?'breeze':w.code>=2?'cloudy':'mild';
  const season=wet?'rain':cold?'cold':hot?'hot':'mild';
  const outfit={
    top:piece('top',cold?'도톰한 니트':hot?'반소매 티셔츠':'코튼 긴소매 티',cold?'#a8836b':hot?'#b8d3b8':'#e1caa6',hot?'tee':'long'),
    bottom:piece('bottom',hot?'린넨 반바지':cold?'기모 팬츠':'스트레이트 팬츠',hot?'#b5a482':'#687c83',hot?'shorts':'pants'),
    shoes:piece('shoes',wet?'방수 부츠':cold?'안감 부츠':'캔버스 운동화',wet?'#9c825b':'#e0d2b2','shoe')};
  if(cold)outfit.outer=piece('outer','도톰한 패딩','#8d9d86','puffer');
  else if(wet||wind||w.feel<20)outfit.outer=piece('outer',wet?'레인코트':wind?'바람막이':'세이지 카디건',wet?'#c6a05c':wind?'#6e90a0':'#87a086','jacket');
  if(wet)outfit.accessory=piece('accessory','접이식 우산','#b97253','umbrella');
  else if(cold)outfit.scarf=piece('scarf','울 머플러','#b87759','scarf');
  else outfit.bag=piece('bag','미니 크로스백','#b67c56','bag');
  const note=cold?'체감온도가 낮아요. 도톰한 겉옷을 챙겨요.':hot?'통풍이 잘되는 얇은 옷을 입기 좋은 날이에요.':wind?'바람이 강해요. 가벼운 바람막이를 걸쳐요.':w.feel<20?'선선한 공기에 가벼운 겉옷 한 겹이 잘 어울려요.':'가벼운 상의에 편한 팬츠를 매치해요.';
  if(state==='mild'&&!cold){
    outfit.top=piece('top','파란 줄무늬 셔츠','#7499d5','street-shirt');
    outfit.bottom=piece('bottom','검은 와이드 팬츠','#292631','street-pants');
    outfit.shoes=piece('shoes','검은 포인티드 힐','#24212a','street-heels');
    delete outfit.outer;
    delete outfit.bag;
  }
  return {outfit,state,season,advice:note+(wet?' 우산과 방수 신발도 챙겨요.':'')};
}
