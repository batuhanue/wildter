// Where mushrooms come up (K7): each kind where it grows, not scattered by chance. Saffron milk caps at the foot of
// spruce, fir and pine; fly agarics beside birches and here and there under a spruce; field mushrooms in the grass the
// cows and sheep graze: those pastures lie at the edge of the villages, so a field mushroom may stand inside a
// village's bounds, the two of the wood may not. Never on a road, in water, on a steep bank or inside another thing.
// The same trees give the same mushrooms every time the world is made.
import fs from 'node:fs'
// Twice the size of the real ones: the valley's grass stands knee high and its flowers are a hand across, and a
// mushroom has to be found by eye from a walker's height.
export const SIZE={mushroom_pine:[.62,.2,.48],mushroom_field:[.52,.17,.44],mushroom_fly:[.5,.32,.46]}
const hash=(x,z,k=0)=>{const s=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return s-Math.floor(s)}
export function forage(w,f32,put,dir){
 const H=f32(w.height),N=1153,land=(x,z)=>{const fx=(x+1440)/2.5,fz=(z+1440)/2.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,h=(a,b)=>H[b*N+a];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)}
 // Roads, brooks and the river, as points two metres apart in a grid of cells.
 const cell=new Map(),mark=(x,z,r)=>{const k=Math.floor(x/16)+','+Math.floor(z/16);(cell.get(k)??cell.set(k,[]).get(k)).push(x,z,r)}
 const line=(xs,zs,half)=>{for(let i=1;i<xs.length;i++){const n=Math.max(1,Math.ceil(Math.hypot(xs[i]-xs[i-1],zs[i]-zs[i-1])/2));for(let k=0;k<n;k++)mark(xs[i-1]+(xs[i]-xs[i-1])*k/n,zs[i-1]+(zs[i]-zs[i-1])*k/n,half)}}
 for(const r of w.roads)line(f32(r.x),f32(r.z),r.width/2+1.4)
 for(const b of w.brooks??[])line(f32(b.x),f32(b.z),b.half+1.2)
 {const z=f32(w.riverZ),x=w.river?.x?f32(w.river.x):Array.from(z,(_, i)=>-1440+2880*i/(z.length-1));line(x,z,15)}
 const onWay=(x,z)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=cell.get((Math.floor(x/16)+a)+','+(Math.floor(z/16)+b));if(l)for(let i=0;i<l.length;i+=3)if(Math.hypot(l[i]-x,l[i+1]-z)<l[i+2])return true}return false}
 // What already stands there: every thing by its footprint, a tree by its trunk.
 const TRUNK=/^(spruce|fir|larch|scots_pine|birch|birch_bent|oak)$/,stand=new Map()
 for(const s of w.sites){if(/^mushroom/.test(s.id))continue;const d=f32(s.data),tree=TRUNK.test(s.id);for(let i=0;i<d.length;i+=8){const r=tree?.38:Math.hypot(d[i+4],d[i+6])/2+.15,k=Math.floor(d[i]/8)+','+Math.floor(d[i+2]/8);if(r<7)(stand.get(k)??stand.set(k,[]).get(k)).push(d[i],d[i+2],r)}}
 for(const l of w.lots){const k=Math.floor(l.x/8)+','+Math.floor(l.z/8);(stand.get(k)??stand.set(k,[]).get(k)).push(l.x,l.z,Math.min(6.9,Math.hypot(l.w,l.d)/2+1.5))}
 const inThing=(x,z)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=stand.get((Math.floor(x/8)+a)+','+(Math.floor(z/8)+b));if(l)for(let i=0;i<l.length;i+=3)if(Math.hypot(l[i]-x,l[i+1]-z)<l[i+2])return true}return false}
 // The ground itself, a metre to the cell: grass for the field mushroom, grass or bare earth under the trees.
 const surf=fs.readFileSync(dir+'/surface.bin'),soil=(x,z)=>surf[Math.min(2879,Math.max(0,Math.floor(z+1440)))*2880+Math.min(2879,Math.max(0,Math.floor(x+1440)))]
 const ok=(x,z,village)=>{
  if(Math.abs(x)>1370||Math.abs(z)>1370||onWay(x,z)||inThing(x,z))return false
  const k=soil(x,z);if(k!==5&&(village||(k!==2&&k!==3)))return false
  if(!village)for(const t of w.towns)if(Math.hypot(x-t.x,z-t.z)<t.span+12)return false
  const y=land(x,z);for(const l of w.lakes)if(((x-l.x)/(l.rx+4))**2+((z-l.z)/(l.rz+4))**2<1&&y<l.level+.5)return false
  return Math.abs(land(x+.4,z)-land(x-.4,z))<.42&&Math.abs(land(x,z+.4)-land(x,z-.4))<.42
 }
 const out={mushroom_pine:[],mushroom_field:[],mushroom_fly:[]},at=id=>{const s=w.sites.find(s=>s.id===id),d=s?f32(s.data):[];const l=[];for(let i=0;i<d.length;i+=8)l.push([d[i],d[i+2],d[i+4]]);return l}
 const lay=(id,x,z,village)=>{if(!ok(x,z,village))return;const [W,h,D]=SIZE[id],s=.8+.5*hash(x,z,5);out[id].push(x,land(x,z)-.004,z,hash(x,z,7)*6.283,W*s,h*s,D*s,0xffffff)}
 // At the foot of a tree: a step or two from the trunk, on the side the hash gives.
 const foot=(id,trees,share,k)=>{for(const [x,z,wide] of trees){if(hash(x,z,k)>=share)continue;const a=hash(x,z,k+1)*6.283,r=.55+.5*hash(x,z,k+2)+Math.min(.5,wide*.03);lay(id,x+Math.cos(a)*r,z+Math.sin(a)*r)}}
 foot('mushroom_pine',[...at('spruce'),...at('fir'),...at('scots_pine')],.024,1)
 foot('mushroom_fly',[...at('birch'),...at('birch_bent')],.075,11);foot('mushroom_fly',at('spruce'),.0075,21)
 // In the pasture: by the places a cow or a sheep stops to graze.
 for(const h of w.herds)if(h.kind!=='reindeer')for(let i=0;i<h.spots.length;i+=2){const [x,z]=h.spots[i],a=hash(x,z,31)*6.283,r=3+6*hash(x,z,32);lay('mushroom_field',x+Math.cos(a)*r,z+Math.sin(a)*r,true)}
 for(const id in out){w.sites=w.sites.filter(s=>s.id!==id);w.sites.push({id,data:put(out[id],'f32'),station:false})}
 console.log('mushrooms',Object.entries(out).map(([k,v])=>k.slice(9)+' '+v.length/8).join(', '))
}
