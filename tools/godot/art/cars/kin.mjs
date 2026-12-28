// What many cars share: whole sets of small parts by one call each.
import {rect,round,bend,lerp,add,spline,clamp} from '../wildter/kit.mjs'
import {front,grille,lamp,cover,lens,sweep,plate,sheets,raised} from './face.mjs'
import {gape as gapeAt,lid,panes,wipers,mirror,handles,strip,flares,steps,flaps,snorkel,ladder} from './tail.mjs'
import {badge,word} from './marks.mjs'
const Q=Math.PI/2,{PI,abs,min,max,sin,cos}=Math
import * as G from './gear.mjs'
/** What lies on the roof or in the bed is its load: it makes room when the game puts something else there. */
export const laid=f=>(k,p,...r)=>k.deck?.(p[0],p[2])<p[1]?k.bone('cargo',()=>f(k,p,...r)):f(k,p,...r)
export const box=laid(G.box),jerry=laid(G.jerry),bike=laid(G.bike),coil=laid(G.coil),bale=laid(G.bale),crate=laid(G.crate),skis=(k,...r)=>k.bone('cargo',()=>G.skis(k,...r))
export * from './face.mjs';export * from './tail.mjs';export * from './gear.mjs';export * from './marks.mjs';export * from './bed.mjs'
export {rect,round,disc,bend,spline,lerp,clamp,smooth,add,grow} from '../wildter/kit.mjs'
export {range} from './shape.mjs'
export {wheel,loose} from './wheel.mjs'
export {pillow} from '../wildter/inside.mjs'
export {shield,tank} from './under.mjs'
/** Rubbers, wipers, mirrors, handles. */
export function fit(k,s,o={}){panes(k,s,o.panes??{});if(o.wipers!==null)wipers(k,s,o.wipers??{});if(o.mirror!==null)mirror(k,s,o.mirror??{});if(o.handles!==null)handles(k,s,o.handles??{})}
/** A bumper of the given depth, its corners rounded: y0..y1, o out of the skin. */
export const lip=(y0,y1,o,r=.02)=>[[-.02,y1],[o-r,y1],[o,y1-r],[o,y0+r],[o-r,y0],[-.02,y0]]
/** Letters on the tail, from the left of who reads them. */
export function script(k,s,str,x,y,h=.028,st='chrome',o={}){const a=Math.atan2(s.dish(x,y+h*.6)-s.dish(x,y-h*.6),h*1.2);word(k,str,[x,y,s.dish(x,y)-.0035],h,st,{rot:[-a,PI,0],...o})}
export function emblem(k,s,x,y,r=.04,o={}){badge(k,s.brand,[x,y,s.dish(x,y)-.004],r,{rot:[0,PI,0],...o})}
/** Tail lamp of coloured fields: [[y0, y1, stuff], …] over x0..x1 on the tail sheet. */
export function rearlamp(k,M,x0,x1,list,{o=.012,rib=0,frame,r=.008}={}){list.forEach(([a,b,st])=>lens(k,M.tail,[[x0,a],[x1,a],[x1,b],[x0,b]],st,{o,rib,r,frame}))}
/** The outline a flank side badge stands at. */
export function side(k,s,z,y,f){k.both(()=>{const p=s.skin(...s.at(z,y));k.at(p,[0,Q,0],f)})}
/** Letters on both flanks, each to be read. */
export function sideword(k,s,str,z,y,h=.03,st='chrome',o={}){const p=s.skin(...s.at(z,y));word(k,str,[p[0]+(o.lift??.001),y,z],h,st,{rot:[0,Q,0],...o});word(k,str,[-p[0]-(o.lift??.001),y,z],h,st,{rot:[0,-Q,0],...o})}
/** A towing ball. */
export function hitch(k,z,y=.42){if(k.far)return;k.on('frame').box(.06,.06,.16,[0,y-.03,z+.06],.008);k.on('steel').lathe([[.014,0],[.012,.03],[.025,.045],[.027,.062],[.018,.08],[0,.086]],16,[0,y,z-.03])}
/** Glass in the roof. */
export function sunroof(k,s,z0,z1,w=.36){k.on('black').panel(rect(-w,z0,w,z1,.05,k.far?1:4),[],(x,z)=>add(s.roof(x,z),[0,.004,0]),{flip:true,du:k.far?[0]:range(-w,w,.08),dv:k.far?[]:range(min(z0,z1),max(z0,z1),.08),r:.003,deep:.008});k.on('dial',0x1a2226).panel(rect(-w+.02,z0+.02,w-.02,z1-.02,.04,k.far?1:4),[],(x,z)=>add(s.roof(x,z),[0,.0055,0]),{flip:true,du:k.far?[0]:range(-w,w,.08),dv:k.far?[]:range(min(z0,z1),max(z0,z1),.08),r:0,deep:0})}
/** Rear doors that open to both sides: seam in the middle. */
export function barn(k,s,{y0,y1,win,x=.0,trim,hw,hinges,knob=1}={}){const HW=y=>hw??s.tailHalf(min(y,s.edge(s.TAIL0)-.05));for(const [b,a,c,h] of [['hatch',.0025,hw,'left'],['gate',hw&&-hw,-.0025,'right']]){lid(k,s,{y0,y1,x0:a,x1:c,bone:b,hinge:h,win:typeof win==='function'?win(b==='hatch'?1:-1):win&&{in:.09,...win},swing:1.6})}
 if(!k.far)for(const [b,q] of [['hatch',1],['gate',-1]])k.bone(b,()=>{for(const t of hinges?[]:[.12,.5,.88]){const y=lerp(y0,y1,t),X=s.tailHalf(min(y,s.edge(s.TAIL0)-.05))*q;k.on('black').box(.05,.05,.022,[X-.02*q,y,s.dish(X,y)-.004],.005)}})
 if(hinges&&!k.far)for(const q of [1,-1])for(const y of hinges){const yb=s.edge(s.TAIL0)-.05,W=v=>s.skin(...s.at(s.TAIL0+.02,v))[0],h=HW(y)-(hw===undefined&&y>yb?W(yb)-W(y):0),z=s.dish(h*q,y);k.on('paint').box(.052,.062,.016,[(h-.034)*q,y,z-.007],.005);k.box(.044,.062,.016,[(h+.030)*q,y,z-.007],.005);k.on('steel').rod([h*q,y-.036,z-.015],[h*q,y+.036,z-.015],.0085,9)}
 if(!k.far&&knob)k.bone('hatch',()=>{const y=lerp(y0,y1,.42);k.on('black').box(.05,.14,.02,[.05,y,s.dish(.05,y)-.008],.006)})}
/** The rail of a sliding door on the passenger's side: from z0 back to z1. */
export function slide(k,s,z0,z1,y,{side=-1,h:H=.010,groove}={}){const go=()=>{k.on('black').loft([[0,H],[.005,H*.9],[.005,H*.45],[.005,0],[.005,-H*.45],[.005,-H*.9],[0,-H]].map(([o,h])=>Array.from({length:12},(_,i)=>{const z=lerp(z0,z1,i/11),p=s.skin(...s.at(z,y+h));return [p[0]+o,y+h,z]})),{closed:false,flip:z0>z1});if(groove&&!k.far)k.on('trim').loft([[.006,.010],[.013,.006],[.013,-.006],[.006,-.010]].map(([o,h])=>Array.from({length:12},(_,i)=>{const z=lerp(z0-.01,z1+.01,i/11),Y=y+h-H*.25,p=s.skin(...s.at(z,Y));return [p[0]+o,Y,z]})),{closed:false,flip:z0>z1})};side>0?go():k.other(go)}
/** A roof set on a van: rises h over the rail between zf and zb; `rake` its slope ahead, crisp sides that lean in by tum. */
export function hightop(k,s,{zf,zb,h=.42,stuff,hex,front=.5,back=.16,tum=.10,band,bandHex,round:q=.10,crown=.03,over=.012,step=.045}={}){
 const f=k.far,n=f?8:22,soft=(t)=>{t=clamp01(t);return 1-(1-t)**1.9},top=z=>max(.012,h*min(soft((zf-z)/front),soft((z-zb)/back))),Y=z=>s.rail(clampz(s,z))-.012
 const sec=z=>{const w=s.roofX(clampz(s,z))+over,H=top(z),b=Y(z),r=min(q,H*.45),st=min(step,H*.3),xt=w-.012-tum*(H/h),half=[[w,b],[w,b+st*.8],[w-.012,b+st],...(f?[0,.5,1]:[0,.25,.5,.75,1]).map(t=>{const a=t*PI/2;return [xt-r*(1-Math.cos(a)),b+H-r*(1-Math.sin(a))]}),...(f?[.5]:[.72,.42]).map(t=>[(xt-r)*t,b+H+crown*(1-t*t)*(H/h)])];return [...half,[0,b+H+crown*(H/h)],...half.map(([x,y])=>[-x,y]).reverse()].map(([x,y])=>[x,y,z])}
 const zs=Array.from({length:n+1},(_,i)=>{const t=i/n;return t<.45?lerp(zf,zf-front,(t/.45)**1.5):t<.7?lerp(zf-front,zb+back,(t-.45)/.25):lerp(zb+back,zb,1-max(0,1-(t-.7)/.3)**1.6)});k.on(stuff??s.stuff??'paint',hex).loft(zs.map(sec),{closed:false,flip:true})
 if(band&&!f){k.on(band,bandHex);for(const e of [1,-1])k.loft([[.001,.002],[.005,.004],[.005,step*.78],[.001,step*.8]].map(([o,g])=>zs.slice(0,-1).map(z=>{const p=sec(z)[0];return [e*(p[0]+o),p[1]+min(g,top(z)*.24),z]})),{closed:false,flip:e<0});}
 return {sec,top:z=>Y(z)+top(z)+crown*top(z)/h,x:(z,y)=>s.roofX(clampz(s,z))+over-.012-tum*clamp01((y-Y(z))/h)}}
const clamp01=t=>min(1,max(0,t))
const clampz=(s,z)=>max(s.RR,min(s.RF,z))
/** A curtain gathered at the pillar: from the rail at p down to y1. */
export function curtain(k,p,y1,{hex=0xb59c74,w=.16,ax=[0,0,1],tie=.55,loose}={}){if(k.far)return;const n=11;k.on('canvas',hex);const f=(t,i)=>{const s=!loose&&abs(t-tie)<.2?lerp(.45,1,abs(t-tie)/.2):1,q=(i/(n-1)-.5)*w*s,o=(i%2?.013:-.013);return [p[0]+ax[0]*q+(ax[2]?o:0),lerp(p[1],y1,t),p[2]+ax[2]*q+(ax[2]?0:o)]};for(const fl of [false,true])k.loft([0,.2,.4,tie,.7,.85,1].map(t=>Array.from({length:n},(_,i)=>f(t,i))),{closed:false,flip:fl})}
/** A short-wave set with its curled lead. */
export function radio(k,p,yaw=0){if(k.far)return;k.at(p,[0,yaw,0],()=>{k.on('inblack').box(.30,.11,.24,[0,.055,0],.006);k.on('screenlit',0xd8892c).box(.10,.045,.004,[-.03,.070,-.121],.001);k.on('hard2');for(let i=0;i<10;i++)k.box(.012,.010,.006,[.06+(i%5)*.018,.082-Math.floor(i/5)*.02,-.122],.002);for(const x of [-.12,-.09,-.03,.0,.03,.10])k.at([x,.022,-.12],[-Q,0,0],()=>k.lathe([[.011,0],[.010,.014],[0,.016]],10));k.on('black').tube(Array.from({length:60},(_,i)=>[-.13+.006*Math.cos(i*.9),.03-Math.sin(i/59*PI)*.13,-.13-.006*Math.sin(i*.9)+i*.0002]),.0025,4)})}
/** The deck behind the back glass: one swept sheet from the edge of one wing to that of the other. In it the lid, its rear edge rolled down to meet the tail's
 *  own lid (call that one first); the strips beside it and the piece before the glass stay with the body. `m` strip, `rho` radius of the rolled edge. */
export function boot(k,s,{m=.045,bone='gate',rho=.016,rc=.045,g=.0025}={}){
 s.boot=true;const f=k.far,zc=s.C[0][0],z0=zc-.10,st=s.stuff??'paint',end=s.RU-(s.post??.05),y1=s.lids?.at(-1)?.[1]??s.edge(s.TAIL0)-.03,cr=(s.crown??.03)*.7,T=[]
 // The edge of the wing, seen from above: out along the side, round the corner, a hand's breadth along the tail.
 for(let i=0,n=f?16:90;i<=n;i++)T.push(s.flank(lerp(zc+.03,end,i/n),s.KR));const e=T.at(-1),ei=T.findIndex(p=>p[2]<=T.at(-1)[2]+.004),on=(z,j)=>{for(let i=1;i<=ei;i++)if(z>=T[i][2])return lerp(T[i][j],T[i-1][j],clamp((z-T[i][2])/(T[i-1][2]-T[i][2]||1),0,1));return T[ei][j]}
 const X=z=>on(z,0),Y=(x,z)=>on(z,1)+cr*(1-min(1,abs(x)/X(z))**2),tail=x=>s.dish(x,s.edge(s.TAIL0)-rho),zE=tail(0)
 // Half the width of the lid: a strip beside it that draws in towards the tail; its front corners are round.
 const Xa=X(z0)-m,Xb=e[0]-.010,Xl=z=>{const t=clamp((z0-z)/(z0-zE),0,1),d=z0-z,q=!f&&d<rc?rc-Math.sqrt(max(0,rc*rc-(rc-d)**2)):0;return min(lerp(Xa,Xb,t**1.4),X(z)-.012)-q}
 const flat=f?[0,.5,1]:[0,.012,.03,.06,.10,.18,.28,.38,.48,.58,.68,.78,.86,.92,.965,1],L=f?1:5,rows=[...flat.map(t=>[t,0]),...Array.from({length:L},(_,i)=>[1,(i+1)/L*Q]),[1,Q,1]]
 // One place of the lid's sheet: the row (how far back, how far round the edge, then straight down), and x.
 const at=(r,x)=>{const zt=tail(x)+rho,z=lerp(z0,zt,r[0]),y=Y(x,z);return r[2]?[x,y1+.0015,s.dish(x,y1)]:[x,y-rho*(1-cos(r[1])),z-rho*sin(r[1])]},side=(r,o=0)=>{const z=lerp(z0,tail(Xb)+rho,r[0]);return at(r,Xl(z)+o)}
 const N=f?2:16;k.bone(bone,()=>{k.on(st).grid(rows.length-1,N,(a,b)=>{const r=rows[Math.round(a*(rows.length-1))],w=side(r)[0];return at(r,lerp(w,-w,b))})
  if(!f){k.g++;for(const q of [1,-1])k.grid(rows.length-1,1,(a,b)=>{const p=side(rows[Math.round(a*(rows.length-1))]);return [q*(p[0]-.001*b),p[1]-.016*b,p[2]+(p[1]<y1+.03?.012*b:0)]},{flip:q>0});k.grid(N,1,(a,b)=>{const x=lerp(Xl(z0),-Xl(z0),a),p=at([0,0],x);return [x,p[1]-.016*b,z0]},{flip:true})
   k.on('inpaint').grid(6,6,(a,b)=>{const r=[lerp(.03,.97,a),0],w=side(r)[0]-.02,p=at(r,lerp(w,-w,b));return [p[0],p[1]-.020,p[2]]},{flip:true})}})
 ;(s.hinge??={})[bone]={at:[0,s.edge(z0),z0],axis:[1,0,0],open:1.05}
 // The strips: from the wing's edge in to the lid, round the corner and down to the tail's lid.
 const U=(()=>{const o=[];for(const r of rows){if(r[1]||r[2]){const y=r[2]?y1-.012:lerp(e[1],e[1]-rho,r[1]/Q);o.push([gapeAt(s,y)+.003,y,s.dish(gapeAt(s,y),y)]);continue}const z=lerp(z0,T[ei][2],r[0]);if(r[0]<.86||f&&r[0]<1)o.push([X(z),on(z,1),z]);else o.push(null)}
  // Round the corner the rows are shared out along the edge itself.
  const c=o.map((p,i)=>p?null:i).filter(i=>i!==null);if(c.length){const za=o[c[0]-1][2];let i0=T.findIndex(p=>p[2]<=za);if(i0<1)i0=1;const n=c.length;c.forEach((i,j)=>{const q=lerp(i0,T.length-1,(j+1)/n),a=Math.floor(q),b=min(T.length-1,a+1);o[i]=T[a].map((v,h)=>lerp(v,T[b][h],q-a))})}return o})()
 k.on(st);k.both(()=>{k.grid(rows.length-1,f?1:3,(a,b)=>{const i=Math.round(a*(rows.length-1)),r=rows[i],o=U[i],q=side(r,g);if(r[2])q[1]=y1-.012;if(b===0){const d=[o[0]-q[0],o[2]-q[2]],l=Math.hypot(...d)||1;return r[1]||r[2]?o:[o[0]+d[0]/l*.005,o[1]-.0014,o[2]+d[1]/l*.005]}if(b===1)return q;const p=o.map((v,h)=>lerp(v,q[h],b));if(!r[1]&&!r[2]&&p[2]>s.TAIL0)p[1]=Y(p[0],p[2]);return p})
  if(!f){k.g++;k.on('inblack').grid(rows.length-1,1,(a,b)=>{const p=side(rows[Math.round(a*(rows.length-1))],lerp(.022,-.026,b));return [p[0],p[1]-.018,p[2]+(p[1]<y1+.03?.016:0)]})}})
 // Behind the joint between this lid and the tail: no daylight there.
 if(!f){const w=Xb+.03;k.on('black');k.grid(8,1,(a,b)=>{const x=lerp(w,-w,a),y=lerp(y1+.022,y1-.030,b);return [x,y,s.dish(x,y)+.020]},{flip:true})}
 // Before the lid, up to the foot of the glass.
 k.on(st).grid(f?1:4,f?2:16,(a,b)=>{const z=lerp(zc+.022,z0+g,a),w=X(z);return [lerp(w,-w,b),Y(lerp(w,-w,b),z),z]});if(!f){k.g++;k.on('inblack').grid(8,1,(a,b)=>{const x=lerp(Xa,-Xa,a);return [x,Y(x,z0)-.020,z0+lerp(.02,-.03,b)]},{flip:true})}
}
import {range} from './shape.mjs'
/** The skirt under a bumper behind (or before): painted sheet that closes the body from side to side. */
export const skirt=(k,s,map,reach,y1,y0,{stuff='paint',out=.004,y}={})=>sweep(k,map,reach,[[-.03,y1],[out,y1],[out+.004,lerp(y1,y0,.5)],[out-.006,y0+.02],[out-.02,y0],[-.05,y0+.004]],stuff,{y:y??lerp(y1,y0,.4)})
