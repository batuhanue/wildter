// The art pass of the Godot build: what the game shares with the web is baked by page.ts; what only the Godot game shows
// is added to that bake here, without a browser. Runs again and again on the same bake: the first run keeps the original.
//  node tools/godot/art/apply.mjs [.cache/godot-bake]
import fs from 'node:fs'
import {fuel_station} from './fuel_station.ts'
import * as flora from './flora.ts'
import * as homes from './homes.ts'
import * as nature from './nature.ts'
import * as props from './props.ts'
import * as trade from './trade.ts'
import * as goods from './wares.ts'
import * as yard from './yard.ts'
import * as hangar from './hangar.ts'
import * as gear from './gear.ts'
import * as wild from './forage.ts'
import {forage,SIZE as WILD} from './forage.mjs'
import * as galley from './galley.ts'
import {forge,hearths,FIREWOOD,LIFE,lives,lone,mow,places,slabs,tidy,wares,wayside,within} from './places.mjs'
import * as cosy from './cosy.ts'
import {HOMES} from './skins.mjs'
import {meadow} from './meadow.mjs'
import {skins} from './skins.mjs'
import {occlusion} from './occlusion.mjs'
import {HAND} from './hand.ts'
const BOXES=JSON.parse(fs.readFileSync(new URL('./boxes.json',import.meta.url)))
// Boxes of the valley's buildings, as in valleyProps.ts and townPlans.ts; the wheel of the mill is in metres.
const SIZE={split_logs:FIREWOOD,dock:[3.2,.55,15],bench:[1.57,.96,.76],picnic_table:[1.8,.78,1.6],barn:[11.8,7.6,13.5],market:[11.4,8.3,10.8],repair_shop:[15.6,7.6,10.2],workshop:[12.7,6.2,8.3],lumber_mill:[20.3,10,12.5],wooden_cabin:[6.7,7.1,7.1],chapel:[7.3,18,12.45],church:[7.6,13.4,13],manor:[15.88,16.6,12.42],watermill:[10.3,9.5,10.3],mill_wheel:[1,1,1],
 mossy_rock:[1.39,.9,1.36],mossy_rock_2:[1.39,.9,1.36],mossy_rock_3:[1.39,.9,1.36],pebble:[1,.5,1],boulder:[1.5,1,1.3],tree_stump:[.88,.65,.88],tree_stump_2:[.88,.65,.88],fallen_log:[1.89,.54,.55],fallen_log_2:[1.89,.54,.55],
 wood_crate:[.85,.85,.8],oil_drum:[.62,.88,.62],water_tank:[1.05,1.25,1.1],camp_chair:[.68,.94,.62],concrete_barrier:[2.4,1,.76],oil_lantern:[.2,.38,.18],utility_pole:[3.2,9.2,.55],rowboat:[4.2,.97,1.87],
 fold_table:[1.1,.72,.62],camp_stove:[.46,.28,.32],camp_chest:[.9,.44,.46],camp_rug:[2.05,.03,1.3],hammock:[3.1,1.25,.9],water_keg:[.36,.46,.32],cooler:[.7,.4,.4],cezve:[.25,.1,.09],moka_pot:[.15,.2,.1],tea_pot:[.29,.21,.18],drip_jug:[.16,.2,.125],fry_pan:[.46,.06,.25],grill_grate:[.43,.06,.3],food_tin:[.08,.13,.08],camp_mug:[.115,.09,.085],tea_glass:[.095,.1,.095],breakfast_plate:[.25,.05,.25],grill_plate:[.25,.05,.25],camp_bowl:[.18,.09,.18],
 hangar:[13.4,9.4,15.4],hangar_door:[1,1,1],hangar_inside:[1,1,1],shed:[3.8,2.9,3.05],silo:[3.6,8.8,3.7],mailbox:[.26,1.37,.46],dumpster:[1.8,1.2,1.12],stone_wall:[3.3,.9,.56],...LIFE,
 ...Object.fromEntries(['','_10','_8','_6','_4','_2','_0'].map(n=>['wood_rack'+n,[2.1,1.8,1.02]]))}
// Plants: the boxes the game stretches them with (SHAPE in cover.gd), and how the shore's reeds stand.
const PLANTS={heather:[1.48,1,1.05],daisies:[.65,1,.55],fern_plant:[1.45,1,1.38],berry_bush:[1.27,1,1.05],bell_spikes:[.95,1,.95],grass_clump:[2.2,1,2.2],tall_grass:[1,1,.88],arnica:[.8,1,.8],fallen_leaves:[1,1,1],cattail_reeds:[1.12,1.08,1.11]}
// Things there are thousands of come in several shapes: each place keeps its own, chosen by where it lies.
const KIN={mossy_rock:['mossy_rock','mossy_rock_2','mossy_rock','mossy_rock_3','mossy_rock_3'],tree_stump:['tree_stump','tree_stump_2','tree_stump'],fallen_log:['fallen_log','fallen_log_2']},TONE=[0xffffff,0xf1ebe0,0xe4e8ea,0xfff6e6,0xdcd8d0]
// The old white sheds were coloured by their tint; the new ones have their own boards and only lean towards it.
const LEAN={0xb5493a:0xf0cdbf,0x9aa0a4:0xdde0e0,0x4d5b6a:0xc9d2da,0xd05a4a:0xf0c0b2}
function kin(w,f32,put){
 for(const s of w.sites)if(s.id==='shed'||s.id==='silo'||s.id==='mailbox'){const d=f32(s.data);for(let i=7;i<d.length;i+=8)d[i]=LEAN[d[i]]??d[i];s.data=put(d,'f32')}
 for(const id in KIN){
  const k=w.sites.findIndex(s=>s.id===id),d=f32(w.sites[k].data),out={}
  for(let i=0;i<d.length;i+=8){const h=Math.abs(Math.sin(d[i]*12.9898+d[i+2]*78.233)*43758.5453)%1,l=KIN[id],row=[...d.subarray(i,i+8)];if(id==='mossy_rock')row[7]=TONE[Math.floor(h*977)%TONE.length];(out[l[Math.floor(h*l.length)]]??=[]).push(...row)}
  w.sites.splice(k,1,...Object.keys(out).sort().map(id=>({...w.sites[k],id,data:put(out[id],'f32')})));console.log(id,Object.entries(out).map(([n,v])=>n+' '+v.length/8).join(', '))
 }
}
export async function apply(dir){
 const file=dir+'/world.json',kept=dir+'/world.base.json',bin=dir+'/world.bin'
 const fresh=!fs.existsSync(kept)||!JSON.parse(fs.readFileSync(file)).art;if(fresh)fs.copyFileSync(file,kept)
 const w=JSON.parse(fs.readFileSync(kept));w.art??={base:fs.statSync(bin).size}
 // The first run knows how long the bake was; later runs cut their own tail off again.
 const old=JSON.parse(fs.readFileSync(file)).art;if(old){w.art=old;fs.truncateSync(bin,old.base)}
 let at=w.art.base;const tail=[],laid=new Map()
 const put=(a,t)=>{const v=t==='u32'?Uint32Array.from(a):Float32Array.from(a),b=Buffer.from(v.buffer);const r={o:at,n:v.length,t};tail.push(b);if(b.length)laid.set(at,b);at+=b.length;return r}
 const mat={...w.models.garage_house[0].mat}
 const model=(id,twins,[W,H,D],paint=mat)=>{
  w.models[id]=twins.map(list=>{
   const pos=[],nor=[],uv=[],col=[]
   for(let g of list){
    if(g.index)g=g.toNonIndexed();const {position:p,normal:n,uv:u,color:c}=g.attributes
    for(let i=0;i<p.count;i++){
     pos.push(p.getX(i)/W,p.getY(i)/H,p.getZ(i)/D);const N=[n.getX(i)*W,n.getY(i)*H,n.getZ(i)*D],l=Math.hypot(...N)||1;nor.push(N[0]/l,N[1]/l,N[2]/l)
     uv.push(u?u.getX(i):0,u?u.getY(i):0);col.push(...[c.getX(i),c.getY(i),c.getZ(i)])
    }
   }
   // Godot fronts are clockwise: every triangle turns round.
   const n=pos.length/3;console.log(id,n/3,'triangles',box(pos,[W,H,D]))
   return {pos:{...put(pos,'f32'),k:3},nor:{...put(nor,'f32'),k:3},uv:{...put(uv,'f32'),k:2},col:{...put(col,'f32'),k:3},tan:null,idx:put(Array.from({length:n},(_,i)=>i%3?i-i%3+3-i%3:i),'u32'),mat:paint,lod:0,proc:true}
  })
 }
 model('fuel_station',fuel_station(),[13.3,8.2,14.5])
 for(const [id,size] of Object.entries({...SIZE,...WILD}))model(id,(wild[id]??hangar[id]??gear[id]??galley[id]??cosy[id]??trade[id]??homes[id]??nature[id]??props[id]??yard[id]??goods[id])(),size)
 for(const [id,size] of Object.entries(PLANTS))model(id,flora[id](),size,{...mat,side:2,rough:1})
 // What this pass has put away is not in the file yet.
 const data=fs.readFileSync(bin),f32=a=>{const b=a.n?laid.get(a.o)??data.subarray(a.o,a.o+a.n*4):Buffer.alloc(0);return new Float32Array(Uint8Array.from(b).buffer)}
 // The loose things of the valley, made anew by one hand (atelier.ts). Each fills the box of the model it replaces, so the
 // game finds it where and as large as before; its normals and what it is made of come from the maker, not from a guess.
 for(const [id,make] of Object.entries(HAND)){
  const D=make.dims,old=w.models[id]??(D?[{idx:{n:0}}]:null),B=D?[[-.5,0,-.5],[.5,1,.5]]:BOXES[id];if(!old||!B){console.log('hand: nothing to replace for',id);continue} // one with a size and no forerunner is new: the game sets it where it wants it
  const twins=make(),lo=D?[-D[0]/2,0,-D[2]/2]:[1e9,1e9,1e9],hi=D?[D[0]/2,D[1],D[2]/2]:[-1e9,-1e9,-1e9];if(!D)for(const g of twins[0]){const q=g.attributes.position.array;for(let i=0;i<q.length;i++){lo[i%3]=Math.min(lo[i%3],q[i]);hi[i%3]=Math.max(hi[i%3],q[i])}}
  const k=[0,1,2].map(i=>(B[1][i]-B[0][i])/(hi[i]-lo[i]||1))
  w.models[id]=twins.slice(0,old.length).map(list=>{
   const pos=[],nor=[],uv=[],uv2=[],col=[]
   for(const g of list){const {position:q,normal:n,uv:u,uv2:v,color:c}=g.attributes
    for(let i=0;i<q.count;i++){
     pos.push(B[0][0]+(q.getX(i)-lo[0])*k[0],B[0][1]+(q.getY(i)-lo[1])*k[1],B[0][2]+(q.getZ(i)-lo[2])*k[2]);const N=[n.getX(i)/k[0],n.getY(i)/k[1],n.getZ(i)/k[2]],l=Math.hypot(...N)||1;nor.push(N[0]/l,N[1]/l,N[2]/l)
     uv.push(u.getX(i),u.getY(i));uv2.push(v.getX(i),v.getY(i));col.push(c.getX(i),c.getY(i),c.getZ(i))
    }}
   const m=pos.length/3
   return {pos:{...put(pos,'f32'),k:3},nor:{...put(nor,'f32'),k:3},uv:{...put(uv,'f32'),k:2},uv2:{...put(uv2,'f32'),k:2},col:{...put(col,'f32'),k:3},tan:null,idx:put(Array.from({length:m},(_,i)=>i%3?i-i%3+3-i%3:i),'u32'),mat:{...mat},lod:0,proc:true,hand:true}
  })
  console.log('hand',id,twins.map(l=>l.reduce((s,g)=>s+g.attributes.position.count/3,0)).join('/'),'triangles, was',old.map(o=>o.idx.n/3).join('/'))
 }
 const lot=forge(w,f32,put,hangar.SOLID,SIZE.hangar);await yards(w,f32,put);places(w,f32,put);within(w,f32,put,trade.SOLIDS);kin(w,f32,put);lone(w,f32,put);const spots=lives(w,f32,put);spots.push(...lot,...hearths(w,f32,put,HOMES),...wayside(w,f32,put),...wares(w,f32,put),...tidy(w,f32,put));mow(dir,w,fresh,spots);mouths(w,f32,put);slabs(w,f32,put)
 const reeds=await meadow(dir,w,fresh,f32,spots),r=w.sites.find(s=>s.id==='cattail_reeds'),old_=[...f32(r.data)]
 for(let i=0;i<old_.length;i+=8){const h=old_[i+5];old_[i+4]=h*.52;old_[i+6]=h*.52}
 r.data=put([...old_,...reeds.flatMap(([x,y,z,a,h])=>[x,y,z,a,h*.52,h,h*.52,0xffffff])],'f32')
 forage(w,f32,put,dir);skins(w,f32,put)
 fs.appendFileSync(bin,Buffer.concat(tail));fs.writeFileSync(file,JSON.stringify(w))
 await (await import('./wildter/make.mjs')).make(dir)
 await (await import('./cars/make.mjs')).make(dir+'/cars')
 return process.env.QUICK?{}:occlusion(dir) // QUICK: only models changed, the shade on the ground is still right
}
// Where the smoke leaves the chimneys that moved: [right, front, up] in metres from the foot of the lot.
const MOUTHS={wooden_cabin:[1.35,-1,7.15],market:[2.9,-2.05,8.15],workshop:[3.4,-.9,6.75],manor:[3.25,-1.85,12.75],watermill:[-2.55,-1.65,9.1]},PUFFS=16
function mouths(w,f32,put){
 const pos=[...f32(w.smoke.pos)],puff=[...f32(w.smoke.puff)],all=[];let n=puff.length/2/PUFFS
 for(const id in MOUTHS){const d=f32(w.sites.find(s=>s.id===id).data);for(let i=0;i<d.length;i+=8)all.push([id,d[i],d[i+1],d[i+2],d[i+3]])}
 const mouth=([id,x,y,z,a])=>{const [u,v,h]=MOUTHS[id];return [x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a)]}
 // A chimney belongs to the house it stands over; those of the other houses are far enough away.
 for(let i=0;i<pos.length;i+=PUFFS*3){const s=all.find(s=>Math.hypot(s[1]-pos[i],s[3]-pos[i+2])<4.75);if(!s)continue;s.lit=true;const p=mouth(s);for(let k=0;k<PUFFS;k++)pos.splice(i+k*3,3,...p)}
 for(const s of all)if(!s.lit&&(s[0]==='watermill'||s[0]==='workshop'&&n%3)){const p=mouth(s);for(let k=0;k<PUFFS;k++){pos.push(...p);puff.push(k/PUFFS,(n*.37+k*.618)%1)};n++}else if(!s.lit)n++
 w.smoke={pos:{...put(pos,'f32'),...(w.smoke.pos.k?{k:3}:{})},puff:{...put(puff,'f32'),...(w.smoke.puff.k?{k:2}:{})}}
 console.log('chimneys',pos.length/3/PUFFS)
}
// Squares and yards, cut once more along the land's own triangles: page.ts loads the cutter before the map has its full
// size, so its cuts fall between those of the land and grass comes up through the asphalt.
async function yards(w,f32,put){
 const {useValley}=await import('../../../src/valley.ts');useValley(true)
 const T=await import('three'),{townGround}=await import('../../../src/client/townGround.ts'),s=new T.Scene(),H=f32(w.height),stat=townGround(s,new T.Material()).stats
 const land=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*1153+a];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 let lift=9;const own=w.ground.filter(g=>g.name==='slabs');w.ground=s.children.map(m=>{
  const g=m.geometry.attributes,p=g.position.array,n=p.length/3,up=m.name==='town-paint'?.075:.03
  for(let i=0;i<p.length;i+=3){const y=land(p[i],p[i+2])+up;lift=Math.min(lift,p[i+1]-y+up);p[i+1]=y}
  return {name:m.name,pos:{...put(p,'f32'),k:3},nor:{...put(g.normal.array,'f32'),k:3},uv:null,col:{...put(g.color.array,'f32'),k:3},tan:null,aSurf:{...put(g.aSurf.array,'f32'),k:3},idx:put(Array.from({length:n},(_,i)=>i%3?i-i%3+3-i%3:i),'u32')}
 })
 w.ground.push(...own);console.log('yards',stat.triangles,'triangles, lowest',lift.toFixed(3))
}
const box=(p,s)=>[0,1,2].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<p.length;i+=3){a=Math.min(a,p[i]);b=Math.max(b,p[i])}return (a*s[k]).toFixed(2)+'..'+(b*s[k]).toFixed(2)}).join(' ')
if(process.argv[1]?.endsWith('apply.mjs'))apply(process.argv[2]??'.cache/godot-bake').then(console.log)
