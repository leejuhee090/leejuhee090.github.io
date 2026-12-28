// 외부 모델 교체 지점. 키와 지시문은 브라우저에 전송하지 않는다.
export async function edit(photos,hair){
 const form=new FormData()
 form.set('model','gpt-image-2.6-flare')
 form.set('quality','low');form.set('size','1024x1024');form.set('n','1')
 form.set('prompt',`Create one photorealistic chest-up portrait of the adult in these reference images. Preserve identity, facial geometry, eyes, nose, lips, skin tone and age. Do not beautify or slim. Correct head tilt. Passport orientation, level eyes and shoulders, look straight at camera, neutral closed lips. Entire head visible. Hairstyle: ${hair}. Olive crew neck cardigan. Light gray seamless background, soft daylight. Ignore source pose, clothes, accessories and background. No other people or text.`)
 photos.forEach((p,i)=>form.append('image[]',new Blob([Buffer.from(p.split(',')[1],'base64')],{type:'image/jpeg'}),'face'+i+'.jpg'))
 const r=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},body:form,signal:AbortSignal.timeout(180000)})
 if(!r.ok)throw Error('OpenAI HTTP '+r.status+' · 관리자에게 문의하세요.')
 const {data,usage}=await r.json()
 if(!data?.[0]?.b64_json)throw Error('no image')
 return {image:'data:image/png;base64,'+data[0].b64_json,usage}
}
