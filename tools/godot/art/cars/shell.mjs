// The painted metal of a car: wings, doors, quarters, pillars, bonnet, roof, face and tail, each cut from the skin.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from '../wildter/kit.mjs'
import {range,RL,LG} from './shape.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
export const RUB=[[-.010,-.004],[-.010,.004],[-.003,.007],[.006,.006],[.010,.002],[.010,-.004]],TRIM=[[-.014,-.004],[-.014,.005],[-.006,.009],[.005,.008],[.010,.003],[.010,-.004]]
/** The triangles l cut along the plane where axis c stands at h, so that two paints meet in a clean line. */
const slit=(l,c,h,e=.0012)=>l.flatMap(q=>{
 const d=q.p.map(p=>{const v=p[c]-h;return abs(v)<e?0:v});if(!d.some(v=>v>0)||!d.some(v=>v<0))return [q]
 const A=[],B=[];for(let i=0;i<3;i++){const j=(i+1)%3,P=[q.p[i],q.n?.[i]];if(d[i]>=0)A.push(P);if(d[i]<=0)B.push(P);if(d[i]*d[j]<0){const t=d[i]/(d[i]-d[j]),m=(a,b)=>a.map((v,n)=>lerp(v,b[n],t)),X=[m(q.p[i],q.p[j]),q.n&&m(q.n[i],q.n[j])];A.push(X);B.push(X)}}
 return [A,B].flatMap(F=>F.slice(2).map((_,i)=>({...q,p:[F[0][0],F[i+1][0],F[i+2][0]],n:q.n&&[F[0][1],F[i+1][1],F[i+2][1]]})))
})
/** Paint what was just made by height: [from, to, stuff, colour?] each, the ground at nought. */
export function toned(k,s,f,extra){
 const n=k.t.length;f();const T=[...(extra??[]),...(s.tone??[])];if(!T.length)return
 const was=k.m;if(!k.far&&T.length<12){const cut=(c,v)=>[...new Set(v)].filter(h=>h>.05&&h<4||c===2&&abs(h)<5).reduce((l,h)=>slit(l,c,h),k.t.splice(n));for(const [c,v] of [[1,T.flatMap(t=>[t[0],t[1]])],[2,T.flatMap(t=>t.slice(4))]])k.t.push(...cut(c,v))}
 for(const q of k.t.slice(n)){const y=(q.p[0][1]+q.p[1][1]+q.p[2][1])/3,z=(q.p[0][2]+q.p[1][2]+q.p[2][2])/3;if(q.m!==was)continue;for(const [a,b,m,hex,z0=-9,z1=9] of T)if(y>=a&&y<b&&z>z0&&z<z1){k.on(m,hex);q.m=k.m;break}}k.m=was
}
/** Where the sheets are cut: `lines`. What bends in between, `panel` cuts finer by itself. */
export function cuts(s,far){
 const {ys,K,T0,T1,TAIL0,NOSE,tr,cr}=s
 const dv=far?[lerp(s.sill,ys,.5),K,K+RL*.6,K+RL,T0,lerp(T0,T1,.5)]:[...range(s.sill,ys,s.bulge?.045:.06),...s.lines.flatMap(([y,,w])=>[y-w,y-w*.5,y,y+w*.5,y+w]).filter(y=>y>s.sill+.01&&y<ys-.004),...(s.sec.length>2?s.sec.slice(1,-1).map(p=>p[0]):[]),...(s.tone??[]).flatMap(t=>[t[0],t[1]]).filter(y=>y>.1&&y<ys),...(s.dv??[]),...(s.foldV??[]),...(s.blister??[]).flatMap(b=>range(min(b.a[1],b.b[1])-(b.up??.035)*.2,max(b.a[1],b.b[1])+(b.up??.035)*1.05,.017)).filter(y=>y<ys-.004),lerp(ys,K,.5),K,...(typeof s.roll?.[1]==='function'?[K-.012,K-.004,K+.002,K+.005,K+RL*.14]:[]),K+RL*.2,K+RL*.4,K+RL*.6,K+RL*.8,K+RL,T0-.003,T0+.003,lerp(T0,T1,.33),lerp(T0,T1,.66),T1-.02]
 const du=far?[NOSE,NOSE+cr*.8,TAIL0,TAIL0-tr*.8,...range(TAIL0,NOSE,.5)]:[...range(TAIL0+.02,NOSE-.02,.09),...(s.bulge?[0,1].flatMap(i=>{const L=s.arch(i,2),w=s.bulge[i]?.w??0,z=i?-s.F:s.F,a=Math.max(...L.map(p=>Math.abs(p[0]-z)))+w;return w?range(z-a,z+a,.045):[]}).filter(z=>z>TAIL0+.02&&z<NOSE-.02):[]),...[0,.2,.4,.6,.8,1,1.2,1.4,Q].map(a=>NOSE+cr*a),...[0,.3,.6,.9,1.2,Q].map(a=>TAIL0-tr*a),...(s.slim?s.slim[3]?range(s.slim[0],s.slim[0]+s.slim[3],.024):[s.slim[0],s.slim[0]+.012]:[])]
 // A window that floats in a tall side: lines close round it, or the shade of its rubber runs far over the sheet.
 if(!far)for(const w of s.side??[]){const Y=w.map(p=>p[1]),Z=w.map(p=>p[0]),a=Math.min(...Y)-.03,b=Math.max(...Y)+.03,near=(L,v)=>L.some(q=>Math.abs(q-v)<.035);if(b-a>.66*(T1-T0))continue;for(const y of [a,b])if(y>T0+.02&&y<T1-.03&&!near(dv,y))dv.push(y);for(const z of [Math.min(...Z)-.03,Math.max(...Z)+.03])if(!near(du,z))du.push(z)}
 return {du:[...new Set(du.map(v=>+v.toFixed(4)))],dv:[...new Set(dv.map(v=>+v.toFixed(4)))].filter(v=>v<ys||v>=ys)}
}
/** Along one v from u0 to u1. */
const run=(u0,u1,v,n=1)=>Array.from({length:n+1},(_,i)=>[lerp(u0,u1,i/n),v])
/** `way`: the rear seam of a door point by point, [y, z] from above its foot up to the belt. */
const swung=(s,d,a,b,e)=>d.way&&a===d.b?d.way.map(([y,z])=>s.at(z+e,y)):d.turn===undefined||a===b?[]:[0,.35,.65,.85].map(t=>{const y=lerp(d.turn,s.edge(b)-.012,t);return s.at(lerp(a,b,smooth(0,1,t)**1.3)+e,y)})
/** The outline of door i, its hole for the glass, and where it is hung. */
/** Where the front pillar gives way to the door's frame at the height y: `apil` behind the screen's edge, but never through the first door's own window. */
function need(s,y){
 if(s.needF===undefined){s.needF=null;const w=s.doors[0]?.win;if(w?.length)s.needF=w.flatMap(l=>round(l.map(([p,q,r])=>[p,q,r??.03]),0,4))}
 if(!s.needF)return -9;const k=(s.A[1][0]-s.A[0][0])/(s.A[1][1]-s.A[0][1]);let n=-9;for(const p of s.needF)n=max(n,p[0]+k*(y-p[1])-.25*abs(y-p[1]));return n+.017
}
export function postF(s,y){const a=s.lineA(y);return max(a-(s.apil??.05),min(a-.008,need(s,y)))}
/** Where the top of the first door's frame meets that pillar. */
function postTop(s){const top=z=>s.rail(z)-(s.top??.022),e=s.A[1][0]-.01;let z=Math.min(postF(s,top(s.A[1][0])),e);if(s.top>.1){z=e;for(let i=0;i<30;i++)z=lerp(z,postF(s,top(z)),.5)}return z}
const FT=[.125,.25,.375,.5,.625,.75,.875]
export function doorLine(s,i,gap=.0025){
 const d=s.doors[i],{T0,T1,at,edge,rail}=s,g=gap,zA=y=>postF(s,y),o=[]
 const b1=d.b1??d.b,b2=d.b2??b1,a1=d.a1??d.a,top=z=>rail(z)-(s.top??.022),sill=d.sill
 // `heel` [y,z]: behind the wheel the door ends at that height, from its rear seam forward to z.
 const ft=s.foot(d.a-g,d.heel?d.heel[1]:d.b+g,s.far?2:6,-.004-(d.arch??0),sill??0);if(d.heel)ft.push(at(d.heel[1],d.heel[0]),at(d.b+g,d.heel[0]));o.push([...ft[0],.02],...ft.slice(1,-1),[...ft.at(-1),.02])
 if(d.top==='none'){o.push([...at(b1+g,edge(b1)-.004)],at(a1-g,edge(a1)-.004));return {line:o,win:[]}}
 // `turn`: up to this height the seams stand as at the sill, only then do they swing over to where they meet the belt.
 const swing=(a,b,e)=>swung(s,d,a,b,e)
 o.push(...swing(d.b,b1,g),[b1+g,T0],at(b2+g,top(b2),d.rt??.02))
 if(i===0||d.lead){const z0=postTop(s);o.push(at(z0,top(z0),.03));for(const t of [...[...FT].reverse(),.06]){const [z,y]=doorFront(s,t,g,i);o.push(at(z,y))}o.push([a1-g,T0])}
 else o.push(at(d.a2??a1-g,top(d.a2??a1),.02),[a1-g,T0])
 o.push(...swing(d.a,a1,-g).reverse())
 const m=d.m??.045,mb=d.mb??.018,mt=d.mt??.045,r=d.r??.03;let win=[]
 if(d.win)win=d.win.map(w=>w.map(([z,y,q])=>at(z,y,q??r)))
 else if(d.win!==null){const yt=z=>rail(z)-mt-(s.top??.022),yb=z=>edge(z)+mb,L=y=>i===0||d.lead?zA(y)-m*1.05:lerp(a1,d.a2??a1,(y-edge(a1))/(rail(a1)-edge(a1)))-m,R=y=>lerp(b1,b2,(y-edge(b1))/(rail(b1)-edge(b1)))+m
  const zf=min(L(yb(a1)),a1-m);let zt=L(yt(L(rail(a1)-.05)));if(s.top>.1)for(let q=0;q<30;q++)zt=lerp(zt,L(yt(zt)),.5);win=[[at(zf,yb(zf),d.rf??.012),at(R(yb(b1)),yb(b1),r*.7),at(R(yt(b2)),yt(b2),r),at(zt,yt(zt),r)]]}
 return {line:o,win}
}
/** The front edge of the first door's frame, from the belt (0) to the rail (1): the pillar ends on it. */
export function doorFront(s,t,g=.0025,i=0){const d=s.doors[i],a1=d.a1??d.a,z0=postTop(s),y0=s.edge(a1),y=lerp(y0,s.rail(z0)-(s.top??.022),t),b=s.lineA(y0)-(s.apil??.05);return [max(lerp(min(a1-g,b),z0,t),t>0&&t<1?min(postF(s,y),i?-9:need(s,y)):-9),y]}
export function shell(k,s){
 const f=k.far,{du,dv}=cuts(s,f),{at,flank,cabin,skin,edge,rail,K,KR,T0,T1,RU,FU,F,NOSE,TAIL0,A,C,doors}=s,seg=f?2:6,opt={du,dv,flip:true,r:.004,deep:.024};s.far=f
 const paint=()=>k.on(s.stuff??'paint'),upper=()=>k.on(s.upper??s.stuff??'paint'),D0=doors[0],Dn=doors.at(-1),cut=(l,h,map,o)=>toned(k,s,()=>k.panel(l,h,map,{...opt,...o}))
 const bed=s.deck==='bed',cab=s.cab??[-99,0]// a pickup: the cabin ends at cab[0], the bed runs on behind it
 k.both(()=>{
  // Front wing: from the door round the corner to the face.
  if(D0.a<NOSE-.02){paint();const y0=s.lowF??s.sill,wl=[...s.foot(NOSE,D0.a+.0025,seg).reverse().map(p=>p),[FU+(s.faceIn??0),y0],[FU+(s.faceIn??0),s.hoodless?T0:KR-(s.shut?.0002:.003)],...(s.hoodless?[[A[0][0]+.0,T0]]:[]),[D0.a1??D0.a,s.hoodless?T0:KR],...swung(s,D0,D0.a,D0.a1??D0.a,.0025).reverse()]
   wl[wl.length-1][0]+=.0025;cut(wl,[],flank,{raw:p=>p[0]>FU-(p[1]>s.yt?.022:.002)||s.joined&&p[0]>FU+s.faceIn-.0005})}
  if(Dn.heel){paint();const [y,z]=Dn.heel;cut([...s.foot(z,Dn.b-.0025,seg),at(Dn.b-.0025,y-.005),at(z,y-.005)],[],flank)}
  // Rear quarter below the belt.
  // Without a deck behind, the quarter runs from the sill to the roof in one sheet, the windows cut in it.
  const whole=!s.deck&&!C&&!s.leafX&&!s.noquarter&&!s.noupper&&!s.split&&(s.upper??s.stuff??'paint')===(s.stuff??'paint'),wins=()=>(s.side??[]).map(w=>round(w.map(([z,y,r])=>at(z,y,r??.04)),0,f?1:5))
  if(whole){paint();const zr=(Dn.b1??Dn.b)-.0025,zt=(Dn.b2??Dn.b1??Dn.b)-.0025,pl=RU-(s.post??.05),pu=RU-(s.postU??s.post??.05);cut([...s.foot(Dn.b-.0025,TAIL0+.0,seg),[pl,s.lowB??s.sill],[pl,KR-.001],[pu,T0],[pu,T1],[zt,T1],[zr,T0],...swung(s,Dn,Dn.b,Dn.b1??Dn.b,-.0025).reverse()],[...(s.holes?.flank?.map(h=>round(h.map(q=>at(...q)),0,f?1:4))??[]),...wins()],skin,{deep:.03})}
  else if(!s.noquarter){paint();const zr=(bed?cab[0]-.012:Dn.b1??Dn.b)-.0025,vt=s.deck?(s.deck==='boot'?KR:KR-.001):T0,g=bed&&s.gap?s.gap:()=>0,ye=edge(cab[0]),GY=bed&&s.gap?range((s.lowB??s.sill)+.02,ye-.03,.055):[],p=s.foot(bed?cab[0]-.012+g(s.lowB??s.sill):Dn.b-.0025,TAIL0+.0,seg);cut([...p,[RU-(s.leafX?s.postAt(s.lowB??s.sill):s.post??.05),s.lowB??s.sill],...(s.deck?[[RU-(s.post??.05),vt]]:s.leafX?[...range(max(s.lowB??s.sill,.3)+.06,KR-.04,.08).map(v=>[RU-s.postAt(v),v]),[RU-s.postAt(KR-.001),KR-.001],[RU,KR-.001],[TAIL0,T0]]:[[RU-(s.post??.05),KR-.001],[RU,KR-.001],[TAIL0,T0]]),...(s.deck==='boot'?[[C[0][0]-.12,KR],[C[0][0]-.02,T0]]:[]),[zr+g(ye),s.deck==='bed'?vt:T0],...GY.slice().reverse().map(y=>at(zr+g(y),y)),...(bed?[]:swung(s,Dn,Dn.b,Dn.b1??Dn.b,-.0025).reverse())],s.holes?.flank?.map(h=>round(h.map(q=>at(...q)),0,f?1:4))??[],flank)}
  if(bed){const zr=(Dn.b1??Dn.b)-.0025;const g=s.gap??(()=>0),ye=edge(cab[0]);if(zr-cab[0]>.02)cut([at(Dn.b-.0025,s.sill),at(cab[0]+g(s.sill),s.sill),...(s.gap?range(s.sill+.03,ye-.03,.055).map(y=>at(cab[0]+g(y),y)):[]),[cab[0]+g(ye),T0],[zr,T0],...(Dn.way?swung(s,Dn,Dn.b,Dn.b1??Dn.b,-.0025).reverse():[])],[],flank)
   // Behind the joint it is dark, not open to the other side.
   if(!f)k.both(()=>{k.on('black');const Y=range(s.sill+.004,ye-.02,.12),q=(y,z)=>{const p=flank(...at(z,y));return [p[0]-.040,p[1],z]};k.loft(Y.map(y=>[q(y,cab[0]+.085),q(y,cab[0]-.075)]),{closed:false,flip:false})})}
  // Sill between the arches where the doors stop short of it.
  if(D0.sill){const a=D0.a,b=Dn.b;paint();const zs=y=>s.legZ(1,0,y),fs=y=>min(a,s.legZ(0,1,y));cut([[fs(s.sill),s.sill],[max(b,zs(s.sill)),s.sill],[max(b,zs(D0.sill-.004)),D0.sill-.004],[fs(D0.sill-.004),D0.sill-.004]],[],flank)}
  // Upper quarter: pillars and the windows behind the last door.
  if(!s.noupper){upper();const zr=(Dn.b1??Dn.b)-.0025,zt=(Dn.b2??Dn.b1??Dn.b)-.0025
   const ln=C?[[zr,T0],[zt,T1],[C[1][0]+.0,T1],...[.75,.5,.25].map(t=>{const y=lerp(C[0][1],C[1][1],t);return at(s.lineC(y),y)}),[C[0][0],T0]]:s.leafX?[[zr,T0],[zt,T1],...[1,.8,.6,.4,.2,0].map(t=>[RU-s.postAt(lerp(T0,T1,t)),lerp(T0,T1,t)])]:[[zr,T0],[zt,T1],[RU-(s.postU??s.post??.05),T1],[RU-(s.postU??s.post??.05),T0]]
   if(!whole)cut(ln,wins(),cabin,{deep:.03})
   // Rail over the doors.
   cut([at(zt,rail(zt)-(s.top??.022)+.004),[zt,T1],[A[1][0]-.0,T1],at(A[1][0]-.012,rail(A[1][0])-(s.top??.022)+.004)],[],cabin,{r:.002,deep:.02})
   // The rubber the doors close against: without it daylight stands over them.
   if(!f&&D0.top!=='none'&&!s.noroof){k.on('black');const g=s.top??.022;k.loft(range(zt-.004,A[1][0]-.010,.09).map(z=>[-g-.016,-g*.4,.002].map(d=>{const y=rail(z)+d,p=cabin(...at(z,y));return [p[0]-.021,p[1],z]})),{closed:false});for(const d of doors){const a=d.b1??d.b,b=d.b2??a,y0=edge(a)+.004,y1=rail(b)-g;k.loft([0,.25,.5,.75,1].map(t=>{const y=lerp(y0,y1,t),z=lerp(a,b,t);return [-.020,0,.020].map(e=>{const p=cabin(...at(z+e,min(y,rail(z+e)-.004)));return [p[0]-.021,p[1],z+e]})}),{closed:false,flip:true})}}
  }
  // Front pillar.
  upper();{const ya=edge(A[0][0]),yb=rail(A[1][0]),ap=(s.apil??.05)-.003,l=[],m=[];for(const t of [0,.2,.4,.6,.8,1]){const y=lerp(ya,yb,t),z=s.lineA(y);l.push(at(z,y));m.push(at(z-ap,min(y,rail(z-ap)-(t===1?0:0))))}
   const d=(D0.a1??D0.a)+.0025;if(D0.top!=='none'){m.length=0;for(const t of [0,...FT,1]){const [z,y]=doorFront(s,t);m.push(t?at(z+.005,y):[z+.005,T0])}if(s.top>.1){const z=A[1][0]-.0095;m.push(at(z,rail(z)-s.top+.005))}}else if(d<A[0][0]-ap){m[0]=[d,T0]}cut([...l,...m.reverse()],[],cabin,{r:.003,deep:.03})}
  // The lip rolled round each wheel opening.
  if(!f&&s.archLip!==0)for(const i of [0,1]){const e=s.arch(i,8),q=s.archLip??.006;paint();toned(k,s,()=>k.loft([[-.001,-.016],[-.001,q*.5],[.004,q],[.011,q],[.017,q*.35],[.019,-.002]].map(([d,o])=>grow(e,-d,true).map(([z,y])=>{const p=flank(...at(z,min(y,s.ys+.1)));return [p[0]+o,p[1],p[2]]})),{closed:false,flip:true}))}
  // The black of the wheel wells.
  for(const i of [0,1]){if(s.nowell?.[i])continue;const e=s.arch(i,f?2:5).map(([z,y])=>[z,y]),o=grow(e,.02,true),z=i?-F:F,xi=s.tub??max(.42,s.hw-s.tw-.16);k.on('black');k.loft([1,.5,0].map(t=>o.map(([zz,y])=>{const x=flank(...at(zz,clamp(y,.2,s.ys+.1)))[0]-.012;return [lerp(xi,x,t),y+.006,zz]})),{closed:false,flip:true});if(!f)k.panel([...o,[o.at(-1)[0],s.sill-.02],[o[0][0],s.sill-.02]].filter((p,n,l)=>!n||hypot(p[0]-l[n-1][0],p[1]-l[n-1][1])>.004),[],(u,v)=>[xi,v,u],{flip:true,r:0,deep:0})}
  // A cab over its wheels: the well seen from the seats.
  if(!f&&A[0][0]>F-.35&&!s.nowell?.[0]){const o=grow(s.arch(0,5),.03,true),xi=(s.tub??max(.42,s.hw-s.tw-.16))-.012;k.on('hard');k.loft([1,.5,0].map(t=>o.map(([zz,y])=>[lerp(xi,flank(...at(zz,clamp(y,.2,s.ys+.1)))[0]-.03,t),y,zz])),{closed:false});k.panel([...o,[o.at(-1)[0],s.sill-.03],[o[0][0],s.sill-.03]],[],(u,v)=>[xi,v,u],{r:0,deep:0})}
 })
 // Doors. The first ones swing; those behind are part of the body.
 doors.forEach((d,i)=>{const {line,win}=doorLine(s,i),go=()=>{paint();cut(round(line,0,f?1:3),win.map(w=>round(w,0,f?1:4)),skin,{deep:.04});if(s.frame&&win.length){const n=k.t.length;for(const w of win)k.on(s.frame).bead(round(w,0,f?1:4),skin,[[-.004,.0005],[.0,.002],[.022,.002],[.026,-.002]],{flip:true,du,dv})}}
  k.both(()=>i===0?k.bone('doorL',go):go())})
 // Bonnet and the strip under the screen.
 if(!s.hoodless){const z0=s.hz??A[0][0]+.03,g=s.mix?-.001:.003,pts=[];const N=f?4:10;for(let i=0;i<=N;i++){const u=lerp(z0,NOSE,i/N),p=flank(u,KR);pts.push([p[0]-g,p[2]]);if(!i&&!f&&s.mix)for(const d of [.02,.04,.06]){const q=flank(z0+d,KR);pts.push([q[0]-g,q[2]])}}
  // A gutter under the shut lines: no daylight between the wing and the lid.
  if(!f)k.both(()=>k.on('black').loft(Array.from({length:9},(_,i)=>{const z=lerp(z0+.01,s.N-.02,i/8),p=flank(z,KR);return [[p[0]+.012,p[1]-.014,z],[p[0]-.002,p[1]-.026,z],[p[0]-.034,p[1]-.028,z]]}),{closed:false}))
  const side=[...pts];if(!f)for(const a of [.2,.4,.6,.8,.95,1.1,1.25,1.38,1.48,1.54]){const p=flank(NOSE+s.cr*a,KR);const v=p[2]<=s.N?p[2]:s.N+(s.face(p[0],s.yt)-s.N)*Math.asin(clamp((p[2]-s.N)/(s.face(p[0],s.yt)-s.N),0,1));side.push([p[0]-g,v])}
  if(!f)k.on('inblack').panel(rect(-s.FX,s.N-.05,s.FX,s.N+.2),[],(x,v)=>[x,s.yt-.006-.0*v,min(v,s.face(x,s.yt)-.004)],{du:range(-s.FX,s.FX,.1),r:0,deep:0,flip:true})
  const xs=f?[]:[.995,.96,.85,.6,.4,.2,0,-.2,-.4,-.6,-.85,-.96,-.995].map(x=>x*s.FX),front=xs.map(x=>[x,s.hoodEnd(x)-g]),hu=f?[-.6,0,.6]:[...range(-1,1,.08),...s.hl.flatMap(([t,,w])=>[t-w*1.25,t-w*.6,t,t+w*.6,t+w*1.25]).filter(t=>t<.985&&t>.004).flatMap(t=>[t,-t])],sl=s.hl.find(h=>h[3].t1!==undefined),cz=v=>s.creaseAt(sl,Math.min(v,s.N)),
   // A crease that draws in towards the nose is one line of the sheet's own measure, so that no triangle runs across it.
   warp=(t,v,back)=>{if(!sl)return t;const c=cz(v),c0=sl[0],[p,q]=back?[c0,c]:[c,c0],a=abs(t);return Math.sign(t)*(a<p?a/p*q:q+(a-p)/(1-p)*(1-q))},hT=l=>l.map(([x,v,...r])=>[warp(x/s.hoodX(v),v),v,...r]),hM=(t,v)=>s.hood(warp(t,v,true)*s.hoodX(v),v),hv=f?[1]:[...range(z0,s.N,.1),...[0,.2,.4,.6,.8].map(a=>s.N+(s.face(0,s.yt)-s.N)*Q*a)]
  const L=[...side,...front,...side.map(([x,z])=>[-x,z]).reverse()].filter((p,i,l)=>!i||hypot(p[0]-l[i-1][0],p[1]-l[i-1][1])>.003)
  const hb=s.bonnetFixed?'body':'hood';k.bone(hb,()=>{paint();toned(k,s,()=>k.panel(hT(L),f?[]:(s.holes?.hood??[]).map(hT),hM,{du:hu,dv:hv,flip:true,deep:.014,r:.004}),s.toneHood??[])
   k.on('inpaint').panel(grow(hT(L),f?-.006:-.018),[],(x,v)=>{const p=hM(x,v);return [p[0]*.996,p[1]-.010,p[2]-.008]},{du:f?[0]:hu,dv:f?[]:[...hv,s.N],r:0,deep:0})
   if(!f&&!s.bonnetFixed){const low=d=>(u,v)=>{const p=s.hood(u,v);return [p[0],p[1]-d,p[2]]},w=s.FX-.03,a=z0+.05,b=s.N-.03,c=(a+b)/2;k.panel(rect(-w,a,w,b,.03,3),[[-w+.07,a+.07,-.05,c-.04],[.05,a+.07,w-.07,c-.04],[-w+.07,c+.04,-.05,b-.07],[.05,c+.04,w-.07,b-.07]].map(q=>rect(...q,.05,4)),low(.032),{du:[-.5,-.25,0,.25,.5],dv:range(a,b,.2),r:.006,deep:.017});k.on('steel').box(.06,.03,.03,[0,s.hood(0,b)[1]-.045,b],.005)}})
  // Cowl.
  const c0=z0-.004,cx=flank(s.slim?s.slim[0]:z0,KR)[0]-.002,ch=[];paint();toned(k,s,()=>k.panel([[cx,c0],[cx,A[0][0]-.02],...(f?[]:[.5,0,-.5].map(x=>[x*cx*1.4,A[0][0]-.02+(s.sb??.05)*(1-abs(x*1.4)**2.4)])),[-cx,A[0][0]-.02],[-cx,c0]].reverse(),[],(x,z)=>{const h=s.hoodY(x,z0);return [x,h-.012,z]},{du:f?[0]:[.12,.25,.38,.5,.58,.66,.74,.82,.9].flatMap(v=>[v,-v]).concat(0),r:0,deep:.02,flip:true}))
  // The bulkhead under the glass: nothing of the engine shows from the seats.
  {const zc=x=>A[0][0]-.022+(s.sb??.05)*max(0,1-abs(x/cx)**2.4),P=(a,b)=>{const x=lerp(cx,-cx,a);return [x,s.hoodY(x,z0)-.010-.17*b,zc(x)-.004*b]};for(const flip of [false,true])k.on('inblack').grid(f?2:10,1,P,{flip})}
  if(!f){k.on('black');const n=s.cowl??8;for(let i=-n;i<=n;i++)if(abs(i)>1)k.box(.024,.004,.012,[i*cx*.82/n,s.hoodY(i*cx*.82/n,z0)-.010,z0-.018],.001)}
 }
 // Screen frame, and the one behind.
 upper();const S=s.screen,sm=s.sm??.035/* or [at the foot, at the head] */,half=(P,m)=>v=>P.half(v)-m
 const ring=(P,m,mb,mt,r)=>{const n=f?1:4,l=[];for(let i=0;i<=n;i++){const v=lerp(mb,P.len-mt,i/n);l.push([P.half(v)-(Array.isArray(m)?lerp(m[0],m[1],v/P.len):m),v])}return round([[l[0][0],l[0][1],r],...l.slice(1,-1),[l.at(-1)[0],l.at(-1)[1],r],[-l.at(-1)[0],l.at(-1)[1],r],...l.slice(1,-1).reverse().map(([x,v])=>[-x,v]),[-l[0][0],l[0][1],r]],0,f?1:5)}
 s.glassF=ring(S,sm,s.smb??.03,s.smt??.035,s.sr??.045);/* The frame's foot reaches below the scuttle wherever that falls away to the sides. */const low=s.hoodless?.012:.012+Math.max(0,...[0,.25,.5,.75,.9,.98].map(t=>{const p=S(t*S.half(0),-.012);return p[1]-(s.hoodY(p[0],s.hz??A[0][0]+.03)-.014)}))*1.25,sh=ring(S,-.001,-min(low,.09),-.002,0),xu=f?[0]:[-.6,-.45,-.3,-.15,0,.15,.3,.45,.6]
 toned(k,s,()=>k.panel(sh,[s.glassF],S,{du:xu,deep:.03,r:.004}))
 if(C){const P=s.rearpane,m=s.cm??.05;s.glassB=ring(P,m,s.cmb??.04,s.cmt??.04,s.cr2??.05);toned(k,s,()=>k.panel(ring(P,-.001,-.006,-.002,0),s.noback?[]:s.backs?s.backs.map(b=>round(b,0,f?1:4)):[s.glassB],P,{du:xu,deep:.03,r:.004,flip:true}))}
 // Roof.
 if(!s.noroof){k.on(s.roofStuff??s.upper??s.stuff??'paint',s.roofHex);const {RF,RR}=s,n=f?3:12,turn=C||f?[]:[.55,.45,.35,.25,.2,.15,.12,.09,.06,.035,.015].map(q=>s.toZ(TAIL0+q,s.yTop)).filter(v=>v>RR+.03&&v<RF-.2&&v>TAIL0+.1),rows=f?[RR+.03,RF-.03,...range(RR,RF,.6)]:[RR+.003,RR+.008,RR+.02,RR+.034,RR+.05,RR+.072,RR+.1,...turn,...range(RR+.12,RF-.12,.16),RF-.1,RF-.05,RF-.02,RF-.006]
  // The edge has a point on every row of the sheet: a straight run between two of them would lift it off the rail where the car draws in.
  const R=[RF,...(f?[1,2].map(i=>lerp(RF,RR,i/3)):[...new Set(rows.map(v=>+v.toFixed(5)))].filter(v=>v<RF-.045&&v>RR+(C?.045:.002)).sort((p,q)=>q-p)),RR].map((v,i,l)=>[s.roofX(v)+1e-7,v,i===0?(s.rc??.04):i===l.length-1?(C?s.rcb??.04:0):0])
  const L=round([...R,...R.map(([x,v,r])=>[-x,v,r]).reverse()],0,f?1:4),w=s.roofX((RF+RR)/2),e=f?[-.9,-.6,0,.6,.9]:[-.985,-.95,-.89,-.8,-.65,-.45,-.22,0,.22,.45,.65,.8,.89,.95,.985],lz=(RF-RR)
  toned(k,s,()=>k.panel(L,(f?[]:s.holes?.roof??[]),C?s.roof:(x,v)=>s.roof(x*s.roofH(clamp(v,RR,RF))/s.roofX(clamp(v,RR,RF)),v),{du:[...e.map(q=>q*w),...(f?[]:s.ribs??[])],dv:rows,flip:true,deep:0,r:0}))
  // The head of each big pane is closed up to the edge of the roof, so that nothing of the lining shows between them.
  if(!f)toned(k,s,()=>{for(const [P,v,w] of C?[[S,RF-.004,1],[s.rearpane,RR+.004,-1]]:[[S,RF-.004,1]]){const h=P.half(P.len),X=Array.from({length:19},(_,i)=>i/9-1),lo=X.map(a=>{const p=P(a*(h-.001),P.len-.006);return [p[0],p[1],p[2]-w*.001]}),hi=X.map(a=>{const t=v-w*.016,r=s.roof(a*(s.roofX(t)-.004),t);return [r[0],r[1]-.0012,r[2]]});for(let i=0;i<18;i++){const q=[lo[i],lo[i+1],hi[i+1],hi[i]];k.quad(...(w>0?q:q.reverse()))}}})
  // The same along both sides, under the seam of roof and wall.
  if(!f)k.both(()=>toned(k,s,()=>{const Z=[RR+.004,...range(RR+.02,RF-.01,.06),RF-.004],l=Z.map(z=>{const p=cabin(...at(z,rail(z)-.010)),r=s.roof(s.roofX(z)-.016,z);return [[p[0]-.0014,p[1],p[2]],[r[0],r[1]-.0014,z]]});for(let i=0;i+1<l.length;i++)k.quad(l[i][0],l[i][1],l[i+1][1],l[i+1][0])}))
  if(s.drip)k.both(()=>k.faint(()=>k.on(s.drip).tube(Array.from({length:(f?3:44)+1},(_,i)=>{const z=lerp(A[1][0],C?C[1][0]:TAIL0-s.tr*Math.PI/2*.92,i/(f?3:44)),p=cabin(z,T1);return [p[0]+(s.dripO??.004),p[1]-.004,p[2]]}),s.dripR??.007,f?4:6)))
 }
}
