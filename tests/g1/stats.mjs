// Nearest-rank quantiles. Never infer percentiles from window means.
export function distribution(values) {
 if (!values.length) return null
 const sorted=Array.from(values).sort((a,b)=>a-b)
 if(!sorted.every(Number.isFinite))throw Error('Non-finite timing sample')
 const q=p=>sorted[Math.ceil(p*sorted.length)-1]
 return {count:sorted.length,mean:sorted.reduce((a,b)=>a+b,0)/sorted.length,
  p50:q(.50),p95:q(.95),p99:q(.99),max:sorted.at(-1)}
}
export function summarize(raw){
 const frame=distribution(raw.frame)
 return {frame, fps:frame?1000/frame.mean:null,physics:distribution(raw.physics),
  renderCPU:distribution(raw.renderCPU),gpu:distribution(raw.gpu),
  over33:raw.frame.filter(ms=>ms>1000/30).length,
  over50:raw.frame.filter(ms=>ms>50).length,longTasks:distribution(raw.longTasks)}
}

// Keep every sample, including stalls. Reject interrupted sessions separately
// from quality targets so poor frame rates never disappear from a report.
export function continuity(raw,durationMs){
 const issues=new Set()
 for(const [name] of raw.events){
  if(['hidden','resize','lost'].includes(name))issues.add(name)
 }
 let elapsed=0
 for(const dt of raw.frame){
  if(!Number.isFinite(dt)||dt<0)issues.add('clock')
  if(dt>=5000)issues.add('frame-gap')
  elapsed+=dt
 }
 if(!raw.frame.length||elapsed+1e-4<durationMs)issues.add('short')
 if(elapsed>durationMs+5000)issues.add('overrun')
 return {continuous:issues.size===0,issues:[...issues]}
}
