// Local diagnostic UI: no identifiers, no analytics, no network or persistent storage.
const $=id=>document.getElementById(id)
const modes=$('renderQuality'),report=$('devicePerformance'),refresh=$('readPerformance')
function show(){
 const s=window.__room3d?.getPerformanceState?.()
 if(!s){report.textContent='이 기기에서 성능 진단을 불러오지 못했어요.';return}
 report.textContent=['화면 '+s.viewport.width+' × '+s.viewport.height+' px',
  'WebGL2 '+(s.webgl2?'지원':'미지원'),
  '기기 DPR '+s.deviceDpr+' · 현재 렌더 DPR '+s.dpr,
  '렌더링 '+(s.fps||0)+' FPS (현재 환경 측정)',
  '그리기 '+s.drawCalls+'회 · 삼각형 '+s.triangles.toLocaleString()+'개',
  '품질 '+({standard:'기본',battery:'절전',detail:'선명'})[s.quality]].join('\n')
}
modes?.addEventListener('change',()=>{
 try{window.__room3d?.setQuality?.(modes.value);show()}catch{report.textContent='설정을 적용하지 못했어요.'}
})
refresh?.addEventListener('click',show)
