// One car put together: its measures and its own pieces come from its file (w01.mjs …).
import {shape} from './shape.mjs'
import {shell} from './shell.mjs'
import {inside} from './inside.mjs'
import {under} from './under.mjs'
import {wheels,loose} from './wheel.mjs'
import {header} from './tail.mjs'
import {Kit,MATS,BONES,round,grow} from '../wildter/kit.mjs'
const OWN={...MATS,badge:[0x1c3550,.25,.2,'paint'],paint2:[0xe9dfc6,.24,0,'paint'],inpaint2:[0xcfc6ae,.4,0,'plain',1],clad:[0x34373a,.68,0],cloth:[0x6f7f6a,.9,0,'canvas',1],cloth2:[0x55624f,.92,0,'canvas',1],vinyl:[0x6b4a30,.5,0,'leather',1],soft:[0x2b2c2e,.62,0,'leather',1],hard:[0x3a3b3d,.55,0,'plain',1],hard2:[0x55565a,.5,0,'plain',1],screenlit:[0x1d3d52,.2,0,'dial',1],carpet:[0x3b3835,.95,0,'canvas',1],silver:[0xa8abac,.32,.55],insilver:[0xa8abac,.34,.55,'plain',1],pan:[0x736c60,.62,.1],engine:[0x6d7172,.5,.5],cover:[0x1d1e20,.5,0],reflector:[0xd9dcdd,.12,1]}
/** Every car has its own colours: they are put in the list of stuffs before it is built. */
function colours(c){for(const n in OWN)MATS[n]=[...OWN[n]];const P=c.colours??{};for(const n in P){const v=P[n];MATS[n]=Array.isArray(v)?v:[v,...OWN[n].slice(1)]}if(P.paint&&!P.inpaint)MATS.inpaint[0]=dim(MATS.paint[0],.86)}
/** The lid over the neck of the tank, on the driver's side (side:-1 the other): over the rear wheel or behind it. Taken off, the cap shows. */
function filler(k,s,o={}){
 if(o.p){s.fill=o.p;return}
 const z=o.z??-s.F-Math.min(.30,(-s.F-s.TAIL0)*.42),e=s.edge(z),w=o.w??.115,y=o.y??e-(s.deck?.17:.135),r=o.r??.018,g=o.side??1,h=o.h??w,p=s.skin(...s.at(z,y)),q=s.skin(...s.at(z,y+.04)),lean=Math.atan2(p[0]-q[0],.04);p[0]*=g;s.fill=[p[0]+.004*g,y,z]
 k.faint(()=>k.at(p,[0,g*Math.PI/2,0],()=>k.at([0,0,0],[-lean,0,0],()=>{const L=[[-w/2,-h/2,r],[w/2,-h/2,r],[w/2,h/2,r],[-w/2,h/2,r]],P=(o.round?Array.from({length:k.far?8:24},(_,i)=>{const a=i/(k.far?8:24)*2*Math.PI;return [Math.cos(a)*w/2,Math.sin(a)*w/2]}):round(L,0,k.far?1:5))
  if(!k.far){k.on('black').plate(P,[],{at:[0,0,.0012],deep:.001,r:0});k.on('silver').at([0,0,.001],[Math.PI/2,0,0],()=>k.lathe([[.036,0],[.036,.004],[.030,.0052],[0,.0055]],20))}
  if(!k.far)k.bone('cap',()=>k.on(o.stuff??s.stuff??'paint',o.hex).plate(grow(P,-.0035),[],{at:[0,0,.0075],deep:.006,r:.0022}))})))
}
/** What sits on a door of the tail (its lamps, the plate, a badge) belongs to that door, and opens with it. */
function settle(k){
 for(const name of ['gate','hatch']){
  const b=BONES.indexOf(name),lid=[],lo=[9,9,9],hi=[-9,-9,-9];for(const q of k.t)if(q.b===b&&q.m.name!=='steel')for(const p of q.p){lid.push(p);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  if(!lid.length)continue
  const G=new Map();for(const q of k.t)if(q.b===0){const g=G.get(q.g)??G.set(q.g,{t:[],lo:[9,9,9],hi:[-9,-9,-9]}).get(q.g);g.t.push(q);for(const p of q.p)for(let j=0;j<3;j++){g.lo[j]=Math.min(g.lo[j],p[j]);g.hi[j]=Math.max(g.hi[j],p[j])}}
  for(const g of G.values()){
   if(g.lo[0]<lo[0]-.012||g.hi[0]>hi[0]+.012||g.lo[1]<lo[1]-.012||g.hi[1]>hi[1]+.05||g.lo[2]<lo[2]-.16||g.lo[2]>hi[2])continue
   // Only what lies on its outer side: behind the skin where it is.
   const x=(g.lo[0]+g.hi[0])/2,y=(g.lo[1]+g.hi[1])/2;let near=9,z=9;for(const p of lid){const d=Math.max(Math.abs(p[0]-x),Math.abs(p[1]-y));if(d<near-.03){near=d;z=p[2]}else if(d<near+.03){near=Math.min(near,d);z=Math.min(z,p[2])}}
   if(g.hi[2]<z+.055)for(const q of g.t)q.b=b
  }
 }
}
/** The paint as the pictures have it: weathered, the cool colours more than the warm ones (measured against them in the light of the game). */
const calmed=new WeakSet()
function calm(k,by){
 const L=new Map(),of=h=>{if(L.has(h))return L.get(h);const c=[h>>16&255,h>>8&255,h&255],hi=Math.max(...c),lo=Math.min(...c),d=hi-lo;let o=h;if(d>3){const [r,g,b]=c,H=60*(hi===r?((g-b)/d+6)%6:hi===g?(b-r)/d+2:(r-g)/d+4),q=by??(H>75&&H<265?.68:.87),l=.30*r+.59*g+.11*b;o=c.reduce((a,v,i)=>a|Math.max(0,Math.min(255,Math.round(l+(v-l)*q)))<<16-i*8,0)}L.set(h,o);return o}
 for(const q of k.t)if(/^(in)?paint2?$/.test(q.m.name)&&!calmed.has(q.m)){calmed.add(q.m);q.m.hex=of(q.m.hex)}
}
const dim=(h,t)=>[16,8,0].reduce((o,s)=>o|Math.round((h>>s&255)*t)<<s,0)
export function build(k,c,parts=['body','inside','under','wheels']){
 colours(c);const s=shape(c);s.far=k.far;const info={s}
 if(c.spare)k.spare=c.spare;const cab=s.C?.[0]?.[0]??-.9;k.deck=(x,z)=>s.bedY||c.tray?z<cab?(c.tray??s.bedY)-.03:9:!s.noroof&&z<s.A[1][0]&&z>s.TAIL0?s.roof(0,z)[1]-.03:9 // over this lies what is carried
 if(parts.includes('body')){k.fit=k.far?0:c.fit??.06;shell(k,s);c.body?.(k,s,info);header(k,s);filler(k,s,c.filler);settle(k);k.fit=0}
 if(parts.includes('inside')){if(!s.glassF)shell(new Kit(k.far),s);const r=inside(k,s);info.r=r;info.eye=r.eye;info.look=[r.eye[0]*.62,r.eye[1]-.32,r.eye[2]+1];c.within?.(k,s,r)}
 // Every car carries a fifth wheel: where none is to be seen it lies on the floor of the boot.
 if(info.r&&!k.far){let has=k.spare;if(!has){const t=new Kit(true);under(t,s,c);has=t.spare}if(!has)loose(k,{R:s.R*.97,tw:s.tw*.86,rr:s.rr,...s.wheel},c.fifth??[0,info.r.deckY+s.tw*.45,s.TAIL0+s.R+.10],[0,c.fifth?-1:1,0])}
 if(parts.includes('under'))under(k,s,c)
 if(parts.includes('wheels'))wheels(k,s,c)
 calm(k,c.calm)
 return info
}
