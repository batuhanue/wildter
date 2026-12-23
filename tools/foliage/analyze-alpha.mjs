// F1: which part of a far-forest card can ever show a pixel, per species and mip level.
//   node tools/foliage/analyze-alpha.mjs card.rgba [threshold] [out.json]
// card.rgba is the whole RGBA8 mip chain, level after level (tools/foliage/dump-card.gd writes it).
// A texel under the cut-off cannot pass the alpha test, and a bilinear sample is a weighted mean, so a
// sample passes only where at least one contributing texel does. The support of level m is therefore the
// passing texels grown by one texel each way; trilinear filtering needs the union of the two levels it
// blends; and a pixel whose centre passes needs its whole footprint inside the outline, or MSAA would
// lose samples there. That is `margin` below: 0.71 px, at most one texel of the coarser level.
import {readFileSync,writeFileSync} from 'node:fs'
const [file,cut='.38',out]=process.argv.slice(2),W=1344,H=256,N=7,C=W/N
const names=['spruce','fir','scots_pine','larch','birch','birch_bent','oak'],data=readFileSync(file)
const least=Math.floor(Number(cut)*255)-2 // two steps of safety for rounding in the sampler
const levels=[]
for(let at=0,m=0;;m++){const w=Math.max(1,W>>m),h=Math.max(1,H>>m),from=at;levels.push({w,h,a:(x,y)=>data[from+(y*w+x)*4+3]});at+=w*h*4;if(w===1&&h===1)break}
/** Support of one level inside a species' tile, on the base texel grid. */
export function support(level,species,margin=1){
 const {w,h,a}=levels[level],keep=new Uint8Array(C*H),x0=species*C
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(a(x,y)<least)continue
  const u0=Math.floor((x-.5-margin*.71)*W/w),u1=Math.ceil((x+1.5+margin*.71)*W/w),v0=Math.floor((y-.5-margin*.71)*H/h),v1=Math.ceil((y+1.5+margin*.71)*H/h)
  if(u1<=x0||u0>=x0+C)continue
  for(let v=Math.max(0,v0);v<Math.min(H,v1);v++)keep.fill(1,v*C+Math.max(0,u0-x0),v*C+Math.min(C,u1-x0))
 }
 return keep
}
const share=k=>k.reduce((n,v)=>n+v,0)/k.length
// Convex hull of the kept cells (corners), then the area it covers of the tile.
function hull(keep){
 const p=[];for(let y=0;y<H;y++){let a=-1,b=-1;for(let x=0;x<C;x++)if(keep[y*C+x]){if(a<0)a=x;b=x+1}if(a>=0)p.push([a,y],[b,y],[a,y+1],[b,y+1])}
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=l=>{const r=[];for(const q of l){while(r.length>1&&(r.at(-1)[0]-r.at(-2)[0])*(q[1]-r.at(-2)[1])-(r.at(-1)[1]-r.at(-2)[1])*(q[0]-r.at(-2)[0])<=0)r.pop();r.push(q)}r.pop();return r}
 return [...half(p),...half(p.reverse())]
}
const area=p=>Math.abs(p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1]},0))/2/(C*H)
const report={schema:'wt-foliage/1',cut:Number(cut),tile:[C,H],species:{}}
for(let s=0;s<N;s++){
 const acc=new Uint8Array(C*H),rows=[]
 for(let m=0;m<levels.length&&m<=8;m++){
  const k=support(m,s);for(let i=0;i<k.length;i++)acc[i]|=k[i]
  let pass=0;for(let y=0;y<levels[m].h;y++)for(let x=Math.floor(s*levels[m].w/N);x<Math.ceil((s+1)*levels[m].w/N);x++)pass+=levels[m].a(x,y)>=Number(cut)*255
  rows.push({level:m,visible:+(pass/(levels[m].w/N*levels[m].h)).toFixed(3),support:+share(k).toFixed(3),upTo:+share(acc).toFixed(3),hull:+area(hull(acc)).toFixed(3),corners:hull(acc).length})
 }
 report.species[names[s]]=rows
}
if(out)writeFileSync(out,JSON.stringify(report,null,1)+'\n')
console.log('tür           mip: görünür / o düzeye kadar destek / dış bükey örtü')
for(const [k,r] of Object.entries(report.species))console.log(k.padEnd(11),r.map(q=>`${q.level}: ${(q.visible*100).toFixed(0)}/${(q.upTo*100).toFixed(0)}/${(q.hull*100).toFixed(0)}`).join('  '))
