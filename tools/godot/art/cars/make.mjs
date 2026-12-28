// Writes the fifty cars for Godot: node tools/godot/art/cars/make.mjs <folder> [ids] -> car_NN.json, car_NN.bin (read by godot/tools/truck.gd).
// The slow part, how much sky each point sees, is kept in .cache/cars for as long as the triangles of that piece stand where they do; colours may change freely.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
import {deserialize,serialize} from 'node:v8'
import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {MeshoptEncoder} from 'meshoptimizer'
import {Kit,finish,BONES,LINK,round} from '../wildter/kit.mjs'
import {build} from './car.mjs'
import {doorLine} from './shell.mjs'
import {spots} from './spots.mjs'
import {SPECS} from './specs.mjs'
const PARTS={body:['body','inside'],under:['under'],wheels:['wheels']},ALL=['body','inside','under','wheels'],{sin,cos,min,max,abs}=Math
const load=async id=>(await import(`./w${id}.mjs`)).default,r4=v=>Math.round(v*1e4)/1e4
/** The triangles as one number: the same number, the same shading. */
function mark(...lists){const h=createHash('sha1'),b=new Float64Array(9e4);let n=0;const push=v=>{b[n++]=v;if(n===b.length){h.update(b);n=0}};for(const l of lists)for(const q of l){for(const p of q.p)for(const v of p)push(v);if(q.n)for(const p of q.n)for(const v of p)push(v);if(q.w)for(const v of q.w)push(v);push(q.b);push(q.g);push(q.fine?1:0);push(q.m.name==='glass'?1:0)}h.update(Buffer.from(b.slice(0,n).buffer));h.update('2'+(process.env.RAYS??''));return h.digest('hex').slice(0,20)}
/** One piece of the near car, shaded by all of it; or the whole far one. */
async function piece(id,name){
 await MeshoptEncoder.ready;const c=await load(id),far=name==='far',k=new Kit(far),all=new Kit(true),D=build(k,c,far?ALL:PARTS[name]).s;build(all,c,ALL)
 const kept=`.cache/cars/${id}-${name}-${mark(k.t,all.t)}`,had=fs.existsSync(kept)?deserialize(fs.readFileSync(kept)):null,keep={}
 const glassy=q=>q.m.name==='glass',o={},drop=.43+D.R
 for(const [n_,list] of [[name,k.t.filter(q=>!glassy(q))],[name+'_glass',k.t.filter(glassy)]]){
  if(!list.length)continue
  const others=name==='body'?all.t.filter(q=>/^(body|axle|tie)/.test(BONES[q.b])&&max(q.p[0][1],q.p[1][1],q.p[2][1])<(D.g?.mid??.5)):name==='under'?all.t.filter(q=>!/^hub|^spare/.test(BONES[q.b])):[]
  const q=new Kit(far);q.t=list;const g=finish(q,{solid:[...k.t,...others],kept:had?.[n_],rays:n_.endsWith('glass')?1:+(process.env.RAYS??(far?24:48))}),n=g.pos.length/3;keep[n_]=Uint8Array.from(list.flatMap(q=>q.a.map(v=>Math.round(v*255))));for(let i=1;i<g.pos.length;i+=3)g.pos[i]-=drop
  if(g.pos.some(v=>!Number.isFinite(v)))throw Error(id+' '+n_+': a point that is nowhere')
  const idx=Uint32Array.from(g.idx),[to,m]=MeshoptEncoder.reorderMesh(idx,true,true),lay=(a,w,C)=>{const r=new C(m*w);for(let i=0;i<n;i++)if(to[i]!==0xffffffff)for(let j=0;j<w;j++)r[to[i]*w+j]=a[i*w+j];return r}
  o[n_]={pos:lay(g.pos,3,Float32Array),nor:lay(g.nor,3,Float32Array),uv:lay(g.uv,2,Float32Array),col:lay(g.col,4,Uint8Array),dat:lay(g.dat,4,Uint8Array),idx}
 }
 if(!had){for(const f of fs.readdirSync('.cache/cars'))if(f.startsWith(`${id}-${name}-`))fs.rmSync('.cache/cars/'+f);fs.writeFileSync(kept,serialize(keep))}return o
}
/** What moves, round which point and which way; where lamps and dials are; the numbers the game needs. */
async function rig(id){
 const c=await load(id),k=new Kit(),info=build(k,c),{s,r}=info,D=.43+s.R,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],at={},out=p=>[r4(p[0]),r4(p[1]-D),r4(p[2])],put=(b,p,axis,more)=>{at[b]={at:out(p),axis,...more}}
 const of=b=>{const i=BONES.indexOf(b),lo=[9,9,9],hi=[-9,-9,-9];for(const q of k.t)if(q.b===i)for(const p of q.p)for(let j=0;j<3;j++){lo[j]=min(lo[j],p[j]);hi[j]=max(hi[j],p[j])}return lo[0]>8?null:lo.map((v,j)=>(v+hi[j])/2)}
 const d=s.doors[0],line=doorLine(s,0),dx=s.skin(...s.at(d.a,s.T0-.12))[0]-.03;for(const [n,q] of [['doorL',1],['doorR',-1]])put(n,[dx*q,.9,d.a+.015],Y)
 const z0=s.hz??s.A[0][0]+.03;put('hood',[0,s.hoodY(0,z0)-.01,z0],X);for(const b of ['gate','hatch']){const h=s.hinge?.[b];if(h)put(b,h.at,h.axis,{open:h.open});else put(b,[0,1,s.TAIL0],X,{open:0})}
 const L=r.lean??.42;put('steering',r.wc,[0,sin(L),-cos(L)]);for(const b of ['gear','transfer'])put(b,r.sticks?.[b]??r.wc,X);for(const b of ['gas','brake','clutch'])put(b,r.pedals[b]??r.wc,X)
 // The dials lie in the dash's own frame (inside.mjs, dash).
 const M=new Matrix4().compose(new Vector3(0,r.D[1],r.D[2]),new Quaternion().setFromEuler(new Euler(-r.tilt,Math.PI,0,'YXZ')),new Vector3(1,1,1)).multiply(new Matrix4().compose(new Vector3(0,0,-.030),new Quaternion().setFromEuler(new Euler(.06,0,0,'YXZ')),new Vector3(1,1,1))),face=new Vector3(0,0,1).transformDirection(M).toArray().map(r4)
 for(const b of ['speed','revs','fuel','heat']){const q=r.dials[b]??r.dials.speed,p=new Vector3(q[0],q[1],.006).applyMatrix4(M);put(b,[p.x,p.y,p.z],face)}
 put('compass',[0,1,1],Y);const t=s.screen.tilt??.5;for(const b of ['wiperL','wiperR'])put(b,s.wiper?.[b]??[0,1,1],[0,r4(sin(t)),r4(cos(t))]);for(const b of ['fan','crank'])put(b,of(b)??[0,.5,s.F],Z)
 for(let i=0;i<4;i++)put('hub'+i,[(i%2?1:-1)*(i>1?s.trackB??s.track:s.track),s.R,i<2?s.F:-s.F],X);for(let i=0;i<2;i++){at['knuckle'+i]=at['hub'+i];at['knuckle'+(i+2)]=at['hub'+(i+2)];put('axle'+'FR'[i],[0,s.R,i?-s.F:s.F],X)}
 for(let i=0;i<4;i++)at['link'+i]=at['hub'+i];const S=spots(k,info,c);put('spare',k.spare?.at??[0,1,s.TAIL0],X)
 if(s.camp?.top){const q=s.camp;if(q.angle!==undefined){put('poptop',q.top,X,{open:q.angle});put('tent',q.top,X,{base:r4(q.base-D)})}else put('tent',q.top,Y,{base:r4(q.base-D)})}if(s.camp?.sail){const q=s.camp;put('awning',q.sail,Z,{side:q.side,reach:q.reach,drop:q.drop});put('poles',q.sail,Z,{side:q.side,reach:q.reach,drop:q.drop})}
 // The lit glasses: middle and half size of each, on one side.
 const lens=new Map();for(const q of k.t)if(q.m.name==='lamp'||q.m.kind%16===6){const g=Math.floor(q.g),b=lens.get(g)??lens.set(g,[9,9,-9,-9,0]).get(g);for(const p of q.p){b[0]=min(b[0],abs(p[0]));b[1]=min(b[1],p[1]);b[2]=max(b[2],abs(p[0]));b[3]=max(b[3],p[1]);b[4]=p[2]}}
 const lamps=[];for(const b of [...lens.values()].sort((a,b)=>(b[2]-b[0])*(b[3]-b[1])-(a[2]-a[0])*(a[3]-a[1]))){const w=(b[2]-b[0])/2,h=(b[3]-b[1])/2,x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;if(min(w,h)>.012&&!lamps.some(l=>abs(l[0]-x)<l[2]&&abs(l[1]-(y-D))<l[3]))lamps.push([x,y-D,w,h].map(r4))}
 const dome=k.t.filter(q=>q.m.kind%16===8).map(q=>q.p[0]),lo=[9,9,9],hi=[-9,-9,-9];for(const q of k.t)for(const p of q.p)for(let j=0;j<3;j++){lo[j]=min(lo[j],p[j]);hi[j]=max(hi[j],p[j])}
 const edge=[line.line,...line.win].map(l=>round(l,0,4).map(([u,v])=>out(s.skin(u,v))))
 const hex=c.crust?.[0],lin=v=>r4((v/255)<=.04045?v/255/12.92:((v/255+.055)/1.055)**2.4);
 return {...(c.age?{age:c.age}:{}),...(hex!==undefined?{crust:[lin(hex>>16),lin(hex>>8&255),lin(hex&255),r4(c.crust[1]-D)]}:{}),bones:BONES,link:LINK,rig:at,spare:S.spare,filler:S.fill,can:S.shelf,edge,out:S.out,carried:S.carried,tyre:[c.rr+.005,r4(c.R-c.rr-.025),c.R],tail:r4(s.TAIL0+.45),lamps:lamps.slice(0,6),dome:dome[0]?out(dome[0]):out([0,s.roof(0,-.3)[1]-.08,-.3]),dials:{max:r.dials.max,rev:r.dials.rev,small:r.dials.revs&&c.in?.dash?.cluster?.kind==='one'||c.in?.dash?.cluster?.kind==='wide'?1:0},box:[lo.map((v,j)=>r4(v-(j===1?D+.45:.35))),hi.map((v,j)=>r4(v-(j===1?D-.35:-.35)))]}
}
export async function make(dir,ids=Object.keys(SPECS).sort(),hands=4){
 fs.mkdirSync('.cache/cars',{recursive:true});fs.mkdirSync(dir,{recursive:true});const NAMES=['body','under','wheels','far'],cars=ids.map(id=>({id,o:{},left:4})),jobs=cars.flatMap(c=>NAMES.map(n=>[c,n]))
 const save=async car=>{const meta={...await rig(car.id),parts:{}},bin=[];let at=0,say=[];for(const n of ['body','body_glass','under','under_glass','wheels','wheels_glass','far','far_glass']){const q=car.o[n];if(!q)continue;const p=meta.parts[n]={};for(const k in q){const a=q[k],b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);p[k]={o:at,n:b.length};bin.push(b);at+=b.length}say.push(`${n} ${p.idx.n/12}`)}car.o=null;fs.writeFileSync(`${dir}/car_${car.id}.bin`,Buffer.concat(bin));fs.writeFileSync(`${dir}/car_${car.id}.json`,JSON.stringify(meta));console.log(car.id,say.join(', '))}
 await Promise.all(Array.from({length:min(hands,jobs.length)},()=>new Promise((yes,no)=>{const w=new Worker(fileURLToPath(import.meta.url));let now;const next=()=>{now=jobs.shift();if(!now){w.terminate();yes();return}w.postMessage([now[0].id,now[1]])};w.on('error',no).on('message',async o=>{try{Object.assign(now[0].o,o);if(!--now[0].left)await save(now[0]);next()}catch(e){no(e)}});next()})))
 return ids
}
if(!isMainThread)parentPort.on('message',async([id,n])=>parentPort.postMessage(await piece(id,n)));else if(process.argv[1]===fileURLToPath(import.meta.url))make(process.argv[2]??'.cache/godot-bake',process.argv[3]?.split(','),+(process.env.HANDS??4)).then(l=>console.log(l.length,'cars'))
