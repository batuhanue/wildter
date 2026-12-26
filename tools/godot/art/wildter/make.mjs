// Writes the truck for Godot: node tools/godot/art/wildter/make.mjs [<bake folder>] -> truck.json, truck.bin (read by godot/tools/truck.gd).
// The slow part, how much sky each point sees, is kept in .cache/wildter until one of these files changes.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
import {MeshoptEncoder} from 'meshoptimizer'
import {Kit,finish,BONES,LINK} from './kit.mjs'
import {build,SPARE} from './truck.mjs'
import {DOOR,FILL,CAN,WIPER,TILT,BACK,SCREEN,door,rearZ} from './body.mjs'
import {WHEEL,LEAN,DASH,DIAL,PEDAL,COMPASS,STICK} from './inside.mjs'
import {HUB} from './under.mjs'
import {round} from './kit.mjs'
const here=path.dirname(fileURLToPath(import.meta.url)),PARTS={body:['outside','inside'],under:['under'],wheels:['wheels']}
const add=(k,q)=>{const n=new Kit(k.far);n.t=q;return n}
/** One piece of the near truck, shaded by all of it; or the whole far one. */
async function piece(name){
 await MeshoptEncoder.ready
 const far=name==='far',k=new Kit(far),all=new Kit(true);build(k,far?Object.keys(PARTS).flatMap(p=>PARTS[p]):PARTS[name]);build(all,Object.keys(PARTS).flatMap(p=>PARTS[p]))
 const glassy=q=>q.m.name==='glass',o={},own=new Set(k.t)
 for(const [id,list] of [[name,k.t.filter(q=>!glassy(q))],[name+'_glass',k.t.filter(glassy)]]){
  if(!list.length)continue
  // What hides the sky: this piece as it is, the others in their simple form.
  const others=name==='body'?new Kit(true):null;if(others)build(others,['under']);else if(name==='under')build(all,[])
  const solid=[...k.t,...(others?.t??(name==='under'?all.t.filter(q=>!/^hub|^spare/.test(BONES[q.b])):[]))]
  const g=finish(add(k,list),{solid,rays:id.endsWith('glass')?1:+(process.env.RAYS??(far?24:48))}),n=g.pos.length/3
  // In the order the graphics card likes.
  const idx=Uint32Array.from(g.idx),[to,m]=MeshoptEncoder.reorderMesh(idx,true,true),lay=(a,w,C)=>{const r=new C(m*w);for(let i=0;i<n;i++)if(to[i]!==0xffffffff)for(let j=0;j<w;j++)r[to[i]*w+j]=a[i*w+j];return r}
  o[id]={pos:lay(g.pos,3,Float32Array),nor:lay(g.nor,3,Float32Array),uv:lay(g.uv,2,Float32Array),col:lay(g.col,4,Uint8Array),dat:lay(g.dat,4,Uint8Array),idx}
 }
 return o
}
/** What moves, round which point and which way; the numbers the game needs. */
function rig(){
 const X=[1,0,0],Yy=[0,1,0],Z=[0,0,1],s=Math.sin,c=Math.cos,at={},face=[0,s(.06),-c(.06)]
 for(const [n,x] of [['doorL',.888],['doorR',-.888]])at[n]={at:[x,0,.5],axis:Yy}
 at.hood={at:[0,.500,.548],axis:X};at.gate={at:[-.792,0,BACK-.044],axis:Yy};at.hatch={at:[0,1.022,rearZ(1.022)],axis:X};at.steering={at:WHEEL,axis:[0,s(LEAN),-c(LEAN)]}
 for(const b of ['gear','transfer'])at[b]={at:STICK[b],axis:X};for(const b in PEDAL)at[b]={at:[PEDAL[b],.10,.54],axis:X}
 for(const b in DIAL){const [x,y]=DIAL[b],t=-.06;at[b]={at:[DASH[0]-x,DASH[1]+y*c(t)-.005*s(t),DASH[2]-(y*s(t)+.005*c(t))],axis:face}}
 at.compass={at:COMPASS,axis:Yy};for(const b in WIPER)at[b]={at:WIPER[b],axis:[0,s(TILT),c(TILT)]};at.fan={at:[0,.085,0],axis:Z};at.crank={at:[0,-.095,0],axis:Z}
 for(let i=0;i<4;i++)at['hub'+i]={at:[i%2?HUB[0]:-HUB[0],HUB[1],i<2?HUB[2]:-HUB[2]],axis:X};for(let i=0;i<2;i++){at['knuckle'+i]=at['hub'+i];at['axle'+'FR'[i]]={at:[0,HUB[1],i?-HUB[2]:HUB[2]],axis:X}}
 at.spare={at:SPARE,axis:X}
 const edge=l=>round(l,0,4).map(([u,v])=>door(u,v))
 return {bones:BONES,link:LINK,rig:at,spare:SPARE,filler:FILL,can:CAN,edge:[edge(DOOR.line),edge(DOOR.pane)]}
}
export async function make(dir){
 const key=createHash('sha1');for(const f of fs.readdirSync(here).sort())if(f.endsWith('.mjs')&&f!=='see.mjs')key.update(fs.readFileSync(path.join(here,f)));key.update(process.env.RAYS??'');const file=`.cache/wildter/${key.digest('hex')}`
 if(!fs.existsSync(file+'.json')){
  const done=await Promise.all([...Object.keys(PARTS),'far'].map(n=>new Promise((yes,no)=>new Worker(fileURLToPath(import.meta.url),{workerData:n}).on('message',yes).on('error',no)))),meta={...rig(),parts:{}},bin=[];let at=0
  for(const o of done)for(const id in o){const p=meta.parts[id]={};for(const k in o[id]){const a=o[id][k],b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);p[k]={o:at,n:b.length};bin.push(b);at+=b.length}console.log(id,p.idx.n/12,'triangles',p.pos.n/12,'points')}
  fs.mkdirSync('.cache/wildter',{recursive:true});fs.writeFileSync(file+'.bin',Buffer.concat(bin));fs.writeFileSync(file+'.json',JSON.stringify(meta))
 }
 fs.mkdirSync(dir,{recursive:true});for(const e of ['json','bin'])fs.copyFileSync(`${file}.${e}`,`${dir}/truck.${e}`);return dir+'/truck.json'
}
if(!isMainThread)piece(workerData).then(o=>parentPort.postMessage(o));else if(process.argv[1]===fileURLToPath(import.meta.url))make(process.argv[2]??'.cache/godot-bake').then(console.log)
