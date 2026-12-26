// Looks for what an eye misses: the engine through the bonnet, seats through the doors, parts in the ground, things in the wheels.
import {Kit,BONES} from '../wildter/kit.mjs'
import {build} from './car.mjs'
import {room as K0} from './inside.mjs'
for(const id of process.argv.slice(2)){
 const c=(await import(`./w${id}.mjs`)).default,out={},say=(w,q,d)=>{const o=out[w+' '+q.m.name]??={n:0,d:0};o.n++;if(d>o.d){o.d=d;o.at=q.p[0].map(v=>+v.toFixed(2))}}
 const part=p=>{const k=new Kit();let i;try{i=build(k,c,[p])}catch(e){console.log(id,p,e.message,e.stack.split('\n').filter(l=>/cars\//.test(l)).slice(0,3).join(' '))}return [k.t,i]}
 const [U,i]=part('under'),[I]=part('inside'),s=i.s,R0=K0(s)
 for(const q of U)for(const p of q.p){const b=BONES[q.b];if(/^(axle|hub|link|strut|knuckle)/.test(b))continue;if(!s.hoodless&&p[2]<s.N&&p[2]>s.A[0][0]+.06&&Math.abs(p[0])<s.FX){const d=p[1]-(s.hoodY(p[0],p[2])-.034);if(d>0)say('kaput',q,d)}if(p[1]<.13)say('yer',q,.13-p[1]);{const r=R0,tw=(r.tunnel??[.16,.12]);if(p[2]<r.fw-.04&&p[2]>r.back+.05&&Math.abs(p[0])<s.hw-.2&&!(Math.abs(p[0])>.30&&Math.abs(p[2]-s.F)<.32)&&!(r.dog&&Math.abs(p[0])<r.dog[0]&&p[1]<r.fl+r.dog[1]&&p[2]>r.dog[2]&&p[2]<r.dog[3])&&!(s.cab&&p[2]<s.cab[0]+.06)){const top=r.fl+(Math.abs(p[0])<tw[0]?tw[1]:0),dk=p[2]<r.deckZ+.05?Math.max(r.deckY,p[2]>-s.F-.5&&p[2]<-s.F+.5?0:0):0,d=p[1]-Math.max(top,dk);if(d>0)say('kabinde',q,d)}}if(p[1]<s.ys&&p[1]>s.sill&&p[2]<s.NOSE&&p[2]>s.TAIL0&&s.deck!=='bed'){const d=Math.abs(p[0])-s.flank(...s.at(p[2],p[1]))[0]+.002;if(d>0)say('yan',q,d)}}
 for(const q of I)for(const p of q.p){if(p[2]<s.TAIL0||p[2]>s.NOSE||s.C&&p[2]<s.C[0][0])  {if(s.C&&p[2]<Math.min(s.C[0][0],s.cab?.[0]??9)-.02&&s.deck==='bed')say('kabin arka',q,s.C[0][0]-p[2]);continue}const lo=s.foot(p[2]+.01,p[2]-.01)[0][1];const T=s.rail(p[2])-.02;if(p[1]>s.edge(p[2])+.02||p[1]<s.sill)continue;const d=Math.abs(p[0])-s.skin(...s.at(p[2],p[1]))[0]+.002;if(d>0&&q.m.name!=="seal")say('ic yan',q,d);
  for(const j of [1]){const a=s.arch(j,4),z=j?-s.F:s.F,X=(s.tub??Math.max(.42,s.hw-s.tw-.16));if(Math.abs(p[0])>X+.0&&Math.abs(p[0])<s.track+s.tw/2&&Math.hypot(p[2]-z,p[1]-s.R)<s.R+.015)say('teker ici',q,s.R+.02-Math.hypot(p[2]-z,p[1]-s.R))}}
 console.log(id,Object.entries(out).filter(([,o])=>o.d>.004).map(([w,o])=>`${w} ${o.n}/${o.d.toFixed(3)}@${o.at}`).join(' | ')||'temiz')
}
