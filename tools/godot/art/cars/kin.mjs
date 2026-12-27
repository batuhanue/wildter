// What many cars share: whole sets of small parts by one call each.
import {rect,round,bend,lerp,add,spline} from '../wildter/kit.mjs'
import {front,grille,lamp,cover,lens,sweep,plate,sheets,raised} from './face.mjs'
import {lid,panes,wipers,mirror,handles,strip,flares,steps,flaps,snorkel,ladder} from './tail.mjs'
import {badge,word} from './marks.mjs'
const Q=Math.PI/2,{PI,abs,min,max}=Math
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
export function script(k,s,str,x,y,h=.028,st='chrome',o={}){word(k,str,[x,y,s.dish(x,y)-.003],h,st,{rot:[0,PI,0],...o})}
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
 if(hinges&&!k.far)for(const q of [1,-1])for(const y of hinges){const h=HW(y),z=s.dish(h*q,y);k.on('paint').box(.052,.062,.016,[(h-.034)*q,y,z-.007],.005);k.box(.044,.062,.016,[(h+.030)*q,y,z-.007],.005);k.on('steel').rod([h*q,y-.036,z-.015],[h*q,y+.036,z-.015],.0085,9)}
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
export function curtain(k,p,y1,{hex=0xb59c74,w=.16,ax=[0,0,1],tie=.55}={}){if(k.far)return;const n=11;k.on('canvas',hex);const f=(t,i)=>{const s=abs(t-tie)<.2?lerp(.45,1,abs(t-tie)/.2):1,q=(i/(n-1)-.5)*w*s,o=(i%2?.013:-.013);return [p[0]+ax[0]*q+(ax[2]?o:0),lerp(p[1],y1,t),p[2]+ax[2]*q+(ax[2]?0:o)]};for(const fl of [false,true])k.loft([0,.2,.4,tie,.7,.85,1].map(t=>Array.from({length:n},(_,i)=>f(t,i))),{closed:false,flip:fl})}
/** A short-wave set with its curled lead. */
export function radio(k,p,yaw=0){if(k.far)return;k.at(p,[0,yaw,0],()=>{k.on('inblack').box(.30,.11,.24,[0,.055,0],.006);k.on('screenlit',0xd8892c).box(.10,.045,.004,[-.03,.070,-.121],.001);k.on('hard2');for(let i=0;i<10;i++)k.box(.012,.010,.006,[.06+(i%5)*.018,.082-Math.floor(i/5)*.02,-.122],.002);for(const x of [-.12,-.09,-.03,.0,.03,.10])k.at([x,.022,-.12],[-Q,0,0],()=>k.lathe([[.011,0],[.010,.014],[0,.016]],10));k.on('black').tube(Array.from({length:60},(_,i)=>[-.13+.006*Math.cos(i*.9),.03-Math.sin(i/59*PI)*.13,-.13-.006*Math.sin(i*.9)+i*.0002]),.0025,4)})}
/** The lid over a boot, from the back glass to the edge of the tail. */
export function boot(k,s,{m=.09,bone='gate'}={}){s.boot=true;const z0=s.C[0][0]-.10,z1=s.TAIL0-s.tr+.012,f=k.far,X=z=>s.flank(max(z,s.TAIL0),s.KR)[0]-m;k.bone(bone,()=>{k.on(s.stuff??'paint').panel(round([[X(z1)-.02,z1,.03],[X(z0),z0,.04],[-X(z0),z0,.04],[-X(z1)+.02,z1,.03]],0,f?1:4),[],(x,z)=>[x,s.edge(z)+(s.crown??.03)*.7*(1-(x/s.hw)**2)-.010*max(0,(z0-.02-z)/(z0-z1))**8,z],{flip:true,du:f?[0]:[-.5,-.25,0,.25,.5],dv:f?[]:range(z1,z0,.12),r:.004,deep:.02})});(s.hinge??={})[bone]={at:[0,s.edge(z0),z0],axis:[1,0,0],open:1.05}
 k.on(s.stuff??'paint');k.both(()=>{const n=f?2:14,turn=z=>z<s.TAIL0?s.tr*(1-Math.sqrt(max(0,1-((s.TAIL0-z)/s.tr)**2))):0;k.grid(n,1,(a,b)=>{const z=lerp(z0+.10,z1,a**.7),o=s.flank(max(z,s.TAIL0),s.KR);return [lerp(max(X(z)+.004,o[0]-.002-turn(z)),X(z)+.003,b),lerp(o[1],s.edge(z)+(s.crown??.03)*.7*(1-(X(z)/s.hw)**2),b),z]},{flip:false})});if(!f){k.on('inblack');const n=9,Y=(x,z)=>s.edge(z)+(s.crown??.03)*.7*(1-(x/s.hw)**2)-.030;k.both(()=>k.grid(n,1,(a,b)=>{const z=lerp(z0+.10,z1-.004,a),x=X(z)+lerp(.022,-.034,b);return [x,Y(x,z),z]},{flip:false}));k.on(s.stuff??'paint')}const zc=s.C[0][0];k.panel([[X(z0)+m,z0+.003],[X(z0)+m,zc+.02],[-X(z0)-m,zc+.02],[-X(z0)-m,z0+.003]],[],(x,z)=>[x,s.edge(z)+(s.crown??.03)*.7*(1-(x/s.hw)**2)-.004,z],{du:[-.5,0,.5],r:0,deep:0,flip:true})}
import {range} from './shape.mjs'
/** The skirt under a bumper behind (or before): painted sheet that closes the body from side to side. */
export const skirt=(k,s,map,reach,y1,y0,{stuff='paint',out=.004,y}={})=>sweep(k,map,reach,[[-.03,y1],[out,y1],[out+.004,lerp(y1,y0,.5)],[out-.006,y0+.02],[out-.02,y0],[-.05,y0+.004]],stuff,{y:y??lerp(y1,y0,.4)})
