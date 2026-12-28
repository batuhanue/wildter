// Behind the cab of a pickup: its back wall, the steel box or the open platform with drop sides.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from '../wildter/kit.mjs'
import {range} from './shape.mjs'
import {lid} from './tail.mjs'
const {sin,cos,PI,abs,min,max}=Math,Q=PI/2
/** The wall behind the seats, seen from the bed. */
export function cabback(k,s,{y0,ribs=5}={}){const f=k.far,z=s.cab[0],lo=y0??s.sill,hi=s.edge(z),n=f?2:8,R=Array.from({length:n+1},(_,i)=>{const y=lerp(lo,hi,i/n);return [s.flank(...s.at(z,min(y,s.edge(z)-.001)))[0],y]});k.on(s.stuff??'paint').panel([...R,...R.map(([x,y])=>[-x,y]).reverse()],[],(x,y)=>[x,y,z],{flip:true,r:0,deep:.0,du:f?[]:[-.4,0,.4]});if(!f)for(let i=0;i<ribs;i++)k.box((s.hw-.18)*2,.022,.012,[0,lerp(lo+.12,hi-.10,i/(ribs-1||1)),z-.004],.005);k.quad([-R.at(-1)[0],hi,z],[R.at(-1)[0],hi,z],[R.at(-1)[0],hi+.004,s.C[0][0]+.01],[-R.at(-1)[0],hi+.004,s.C[0][0]+.01].map(v=>v));k.quad([-R[0][0],lo,z],[-R[0][0],lo,z+.4],[R[0][0],lo,z+.4],[R[0][0],lo,z].map(v=>v))}
/** The pressed steel box: rails, walls, ridged floor, tubs and its tailgate. */
export function tub(k,s,{y=s.R+.30,lining,cap='trim',gate={},ridges=11,slots=1,word:W}={}){
 const f=k.far,zf=s.cab[0]-.03,zb=s.TAIL0-s.tr+.02,st=lining??'inpaint',X=z=>s.flank(clamp(z,s.TAIL0,9),s.KR)[0],xi=s.hw-.13,wt=(s.tub??s.hw-s.tw-.18)-.02,top=z=>s.edge(z);s.bedY=y
 k.on(st);k.quad([-xi,y,zb],[-xi,y,zf],[xi,y,zf],[xi,y,zb]);if(!f)for(let i=0;i<ridges;i++)k.box(.05,.014,zf-zb-.10,[lerp(-xi+.09,xi-.09,i/(ridges-1)),y+.006,(zf+zb)/2],.005)
 const n=f?2:8;k.both(()=>{k.grid(n,2,(a,b)=>{const z=lerp(zb,zf,a);return [xi,lerp(y,top(z)-.02,b),z]},{flip:false});const e=s.arch(1,f?2:5).map(([z,q])=>[z,q+.03]).filter(p=>p[1]>y);if(e.length>1){k.loft([xi,wt+.03,wt].map((x,i)=>[[e[0][0]+.0,y],...e,[e.at(-1)[0],y]].map(([z,q])=>[x,max(y,q-(i===2?.02:0)),z])),{closed:false,flip:true});k.panel([[e[0][0],y],...e.map(([z,q])=>[z,q-.02]),[e.at(-1)[0],y]].filter((p,i,l)=>!i||abs(p[0]-l[i-1][0])+abs(p[1]-l[i-1][1])>.004),[],(u,v)=>[wt,v,u],{r:0,deep:0})}
  // The top rail, with its cap.
  k.on(cap??s.stuff??'paint').loft(Array.from({length:n+1},(_,i)=>{const z=lerp(zb+.0,zf,i/n),o=X(z)+(cap?.004:-.001),h=top(z)+(cap?.010:0);return [[o,h-.03],[o,h-.004],[o-.01,h],[xi-.02,h],[xi-.026,h-.006],[xi-.026,h-.05]].map(([x,q])=>[x,q,z])}),{closed:false});if(!f&&slots)for(const t of [.2,.5,.8])k.on('black').box(.05,.004,.07,[(X(0)+xi)/2-.005,top(lerp(zb,zf,t))+.011,lerp(zb,zf,t)],.001)})
 k.on(st).quad([-xi,y,zf],[-xi,top(zf)-.01,zf],[xi,top(zf)-.01,zf],[xi,y,zf].map(v=>v));k.on(cap??s.stuff??'paint').box(xi*2+.04,.03,.04,[0,top(zf)-.005,zf+.0],.006)
 if(!f&&!lining)for(const q of [.3,.6])k.box(xi*1.9,.02,.012,[0,lerp(y,top(zf),q),zf-.006],.004)
 // Tailgate.
 const G=lid(k,s,{inner:st,y0:gate.y0??y-.05,y1:(gate.y1??top(s.TAIL0)-.004),bone:'hatch',hinge:'bottom',swing:1.45,...gate});return {xi,y,zf,zb,G}
}
/** The open platform. zf, zb its ends; w half its width; y its floor; h the height of its sides. */
export function tray(k,s,{zf,zb,w=.86,y=.78,h=.36,style='steel',stuff='iron',hex,floor,floorHex,ribs=3,posts=3,rack=.0,rackBars=4,rackHex,rackStuff,under='frame',wood=0,hooks=1,guards=1,boards=3,rim=0,stakes}={}){
 const f=k.far,L=zf-zb,W=wood||style==='wood';s.bedY=y+.02;k.on(under,hex&&!W?hex:undefined);k.both(()=>k.box(.06,.09,L-.04,[s.g?.rail??.42,y-.09,(zf+zb)/2],.008));for(const z of f?[zf-.2,zb+.2]:range(zb+.05,zf-.02,.42))k.box(w*2-.04,.05,.05,[0,y-.030,z],.006)
 // Floor.
 if(W){const n=f?1:Math.round(w*2/.14);for(let i=0;i<n;i++)k.on(i%3===1?'wood2':'wood',floorHex).box(w*2/n-.005,.026,L,[lerp(-w,w,(i+.5)/n),y+.007,(zf+zb)/2],.004)}else{k.on(floor??stuff,floorHex??hex).box(w*2,.022,L,[0,y+.009,(zf+zb)/2],.004);if(!f)for(let i=0;i<13;i++)k.box(.05,.010,L-.06,[lerp(-w+.09,w-.09,i/12),y+.022,(zf+zb)/2],.004)}
 k.on(under,hex&&!W?hex:undefined).box(w*2+.03,.07,.03,[0,y,zb],.006);k.both(()=>k.box(.03,.07,L,[w+.0,y,(zf+zb)/2],.006))
 const side=(len,o={})=>{ // stands in X-Y, faces +Z, its foot at 0
  if(W){const n=o.n??boards,b=h/n;for(let i=0;i<n;i++)k.on(i%2?'wood2':'wood',o.hex).box(len,b-.010,.024,[0,b*(i+.5)+.004,0],.004);for(const q of f?[]:len>1.2&&!o.end?stakes??[-.46,-.16,.16,.46]:[-.42,.42]){k.on('iron').box(.045,h+.01,.010,[q*len,h/2,.017],.002);for(let i=0;i<n;i++)k.on('steel').at([q*len,b*(i+.5),.022],[Q,0,0],()=>k.lathe([[.009,0],[.008,.004],[0,.005]],8))}if(rim){k.on('iron').box(len+.02,.030,.040,[0,h+.010,.002],.004);k.box(len+.02,.065,.036,[0,-.006,.006],.005)}return}
  const P=[[0,.0],[.012,.004]];for(let i=0;i<ribs;i++){const a=lerp(.03,h-.03,i/ribs),b=lerp(.03,h-.03,(i+1)/ribs);P.push([a+.008,.004],[a+.022,.020],[b-.022,.020],[b-.008,.004])}P.push([h-.018,.004],[h-.014,.022],[h,.022],[h,-.014],[0,-.014]);k.on(stuff,hex).loft([-len/2,len/2].map(x=>P.map(([y,z])=>[x,y,z])),{caps:true,flip:true})
  if(!f)for(let i=0;i<posts;i++){const x=lerp(-len/2+.03,len/2-.03,i/(posts-1));k.box(.05,h+.006,.030,[x,h/2,.006],.004)}}
 k.both(()=>k.at([w,y+.02,(zf+zb)/2],[0,Q,0],()=>side(L)));k.at([0,y+.02,zf],[0,0,0],()=>side(w*2));k.bone('hatch',()=>k.at([0,y+.02,zb],[0,PI,0],()=>side(w*2,{})));(s.hinge??={}).hatch={at:[0,y+.02,zb],axis:[-1,0,0],open:1.55}
 if(!f&&hooks)k.both(()=>{for(const z of [zf-.03,zb+.03])k.on('steel').box(.014,.06,.03,[w+.03,y+.02+h*.72,z],.003);for(const z of range(zb+.2,zf-.1,.5))k.on('iron').tube(bend([[w+.012,y-.02,z-.03],[w+.035,y-.055,z-.03],[w+.035,y-.055,z+.03],[w+.012,y-.02,z+.03]],.015),.005,5)})
 // The rack behind the cab.
 if(rack){k.on(rackStuff??(W?'iron':stuff),rackHex??hex);const Y=y+.02,x=w-.03,z=zf+.02;k.tube(bend([[-x,Y,z],[-x,rack,z],[x,rack,z],[x,Y,z]],.07),.024,f?5:9);for(let i=1;i<=(f?1:rackBars);i++)k.rod([-x,lerp(Y+h,rack,i/(rackBars+1)),z],[x,lerp(Y+h,rack,i/(rackBars+1)),z],.013,f?4:7);if(!f)k.both(()=>k.rod([x*.45,Y,z],[x*.45,rack,z],.013,7))}
 if(guards)k.both(()=>{const e=s.arch(1,f?2:6).map(([z,q])=>[z,min(q+.02,y-.07)]);k.on('rubber').loft([s.track-.13,s.track+.14].map(x=>e.map(([z,q])=>[x,q,z])),{closed:false,flip:false});k.loft([s.track-.13,s.track+.14].map(x=>e.map(([z,q])=>[x,q-.004,z])),{closed:false,flip:true})})
}
/** A hoop behind the cab, with legs that run back. */
export function hoop(k,s,{z,x,y0,y1,back=.55,r=.030,stuff='black',bars=0,lean=.10}={}){const f=k.far;k.on(stuff);k.tube(bend([[-x,y0,z],[-x*.93,y1,z-lean],[x*.93,y1,z-lean],[x,y0,z]],.12),r,f?5:11);if(back)k.both(()=>k.tube(bend([[x*.95,lerp(y0,y1,.86),z-lean*.85],[x*.98,y0+.03,z-back],[x*.98,y0,z-back-.02]],.05),r*.85,f?5:9));for(let i=0;i<bars;i++)k.rod([-x*.95,lerp(y0,y1,.35+i*.25),z-lean*(.35+i*.25)],[x*.95,lerp(y0,y1,.35+i*.25),z-lean*(.35+i*.25)],r*.6,f?4:7)}

/** The guard behind a cab: a frame of flat section, narrower at its head, with bars across. */
export function headboard(k,s,{z,y0,y1,w=.82,top=.70,lean=.0,stuff='iron',hex,bars=3,t=.030,b=.055,mesh}={}){const f=k.far,X=y=>lerp(w,top,smooth(.25,1,(y-y0)/(y1-y0))),Z=y=>z+lean*(y-y0)/(y1-y0),sec=(p,ax)=>[[-t/2,-b/2],[t/2,-b/2],[t/2,b/2],[-t/2,b/2]].map(([a,c])=>[p[0]+a*ax[0],p[1]+a*ax[1],p[2]+c]);k.on(stuff,hex)
 k.both(()=>k.loft([0,.3,.6,.85,1].map(q=>{const y=lerp(y0,y1-.02,q);return sec([X(y),y,Z(y)],[1,0])}),{caps:true}));k.box(X(y1)*2+t,t,b,[0,y1-.005,Z(y1)],.006);for(let i=0;i<(f?1:bars);i++){const y=lerp(y0+(y1-y0)*.42,y1-.10,i/(bars-1||1));k.box(X(y)*2-t,.020,.030,[0,y,Z(y)],.004)}if(!f)for(const x of [-.36,.36])k.box(.020,(y1-y0)*.58,.026,[x*top,lerp(y0,y1,.70),Z(y1)-.002],.004)}
