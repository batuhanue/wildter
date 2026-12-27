// Wheels: a tyre with its blocks and a rim of its own kind. Axis along Y, +Y is the outside.
import {round,rect,disc,grow,lerp,clamp,smooth} from '../wildter/kit.mjs'
import {word} from './marks.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
/** w: {R, tw, rr (rim radius), tread: mud|at|road, rim: kind, stuff, hex, hub, n, off} */
function tyre(k,w){
 const f=k.far,{R}=w,h=w.tw/2,rr=w.rr,sh=R-rr,T=(a,b)=>[rr-.006+sh*a,h*b]
 const road=w.tread==='road',deep=road?.006:w.tread==='at'?.010:.0145,top=R,C=R-deep
 const wall=[T(0,.70),T(.06,.80),T(.16,.90),T(.32,.985),T(.335,1.01),T(.45,1.025),T(.47,1.0),T(.62,1.005),T(.76,.985),T(.78,1.0),T(.86,.96)],edge=[[C-.012,h*(road?.90:.86)],[C,h*(road?.76:.70)]]
 k.on('tyre');k.lathe(f?[T(0,-.75),T(.4,-1),T(.85,-.96),[R-.004,-h*.76],[R-.004,h*.76],T(.85,.96),T(.4,1),T(0,.75)]:[...wall.map(([r,a])=>[r,-a]),...edge.map(([r,a])=>[r,-a]),...[...edge].reverse(),...[...wall].reverse()],f?22:44);if(f)return
 const lug=(L,a,tp=top,d=deep+.002)=>{const at=(u,v,r)=>{const g=a+v/R;return [sin(g)*r,u,cos(g)*r]},I=grow(L,-.0022),n=L.length;k.g++;for(let i=0;i<n;i++){const j=(i+1)%n;k.quad(at(...L[j],tp-d),at(...L[i],tp-d),at(...I[i],tp),at(...I[j],tp))}k.panel(I,[],(u,v)=>at(u,v,tp),{r:0,deep:0})}
 if(road){const N=w.lugs??36,P=2*PI*R/N;for(const u of [-.50,-.0,.50]){const x=u*h,b=h*.17;k.lathe([[C,x-b],[R,x-b+.002],[R,x+b-.002],[C,x+b]],40)}
  for(let n=0;n<N;n++)for(const s of [-1,1]){const a=(n+(s>0?.5:0))*P/R,U=[[h*.72,R-.0005],[h*.84,R-.004],[h*.95,R-.018],[h*.985,R-.030]],v=P*.40,pt=([u,r],q)=>{const g=a+q/R;return [sin(g)*r,s*u,cos(g)*r]};for(let i=0;i<3;i++){k.g++;const q=(a_,b,c,d)=>s>0?k.quad(a_,b,c,d):k.quad(d,c,b,a_);q(pt(U[i],-v),pt(U[i],v),pt(U[i+1],v),pt(U[i+1],-v))}const B=[[h*.72,C],[h*.86,C-.010]];const q=(a_,b,c,d)=>s>0?k.quad(a_,b,c,d):k.quad(d,c,b,a_);k.g++;q(pt(B[0],-v),pt(U[0],-v),pt(U[2],-v),pt(B[1],-v));q(pt(U[0],v),pt(B[0],v),pt(B[1],v),pt(U[2],v));q(pt(B[0],-v),pt(B[0],v),pt(U[0],v),pt(U[0],-v))}}
 else{const mud=w.tread!=='at',N=w.lugs??(mud?24:32),P=2*PI*R/N,c=h/.15
  for(let n=0;n<N;n++){const a=n/N*2*PI
   if(mud){lug([[-.022*c,-P*.42],[.014*c,-P*.46],[.022*c,-P*.05],[.013*c,P*.02],[.022*c,P*.10],[.014*c,P*.44],[-.022*c,P*.40],[-.013*c,P*.03],[-.022*c,-P*.06]],a)}
   else for(const u of [-.026*c,.026*c])lug([[u-.020*c,-P*.40],[u+.016*c,-P*.44],[u+.022*c,0],[u+.016*c,P*.40],[u-.020*c,P*.44],[u-.014*c,0]],a+(u>0?.5*P/R:0))
   for(const s of [-1,1]){const o=a+(s>0?.33:.67)*P/R,m=l=>s>0?l:l.map(([u,v])=>[-u,v]).reverse();lug(m(mud?[[.030,-P*.38],[.066,-P*.44],[.074,-P*.08],[.064,P*.02],[.072,P*.36],[.036,P*.42],[.028,P*.06],[.036,-P*.05]].map(([u,v])=>[u*c,v]):[[.056,-P*.40],[.092,-P*.40],[.096,0],[.092,P*.40],[.056,P*.40],[.062,0]].map(([u,v])=>[u*c,v])),o)
    const e=a+(s>0?.06:.44)*P/R,b=n%2?0:.007,wv=P*.385,u0=mud?.55:.68,U=[[h*u0,R-.0004],[h*.72,R-.003],[h*.83,R-.013],[h*(.90)-b*.2,R-.031+b*.6],[h*.99,R-.047+b]],B=[[h*u0,C-.002],[h*.71,C-.002],[h*.78,C-.012],[h*.86,R-.039],[h*.965,R-.051+b]],pt=([u,r],v)=>{const g=e+v/R;return [sin(g)*r,s*u,cos(g)*r]}
    for(let i=0;i+1<U.length;i++){k.g++;const q=(a_,b_,c_,d)=>s>0?k.quad(a_,b_,c_,d):k.quad(d,c_,b_,a_),A0=pt(U[i],-wv+.0025),A1=pt(U[i],wv-.0025),B0=pt(U[i+1],-wv+.0025),B1=pt(U[i+1],wv-.0025);q(A0,A1,B1,B0);q(pt(B[i],-wv),A0,B0,pt(B[i+1],-wv));q(A1,pt(B[i],wv),pt(B[i+1],wv),B1);if(!i)q(pt(B[0],-wv),pt(B[0],wv),A1,A0);if(i===U.length-2)q(B0,B1,pt(B[i+1],wv),pt(B[i+1],-wv))}}}}
 // Its name on the wall.
 const r=rr+sh*.55,hh=sh*.20;for(const h0 of [0,PI])[...(w.name??'WILDTER')].forEach((c,i,l)=>{const a=h0-(i-(l.length-1)/2)*hh*1.05/r;k.at([sin(a)*r,h*1.008,cos(a)*r],[0,a,0],()=>k.at([0,0,0],[-Q,PI,0],()=>word(k,c,[0,0,0],hh,'tyre',{deep:.0014})))})
}
const lugs=(k,n,r,y,cap)=>{for(let i=0;i<n;i++){const a=i/n*2*PI;k.on(cap??'steel').lathe([[.0145,-.002],[.014,.003],[.0105,.004],[.010,.016],[.007,.021],[0,.0215]],6,[sin(a)*r,y,cos(a)*r])}}
function rim(k,w,bare){
 const f=k.far,{rr:r,tw}=w,h=tw/2,st=w.stuff??'rim',P=(a,b)=>[r*a,h*b],kind=w.rim??'steel',hex=w.hex,on=()=>k.on(st,hex),D=w.dish??.42 // how far out the centre stands
 if(w.lip)k.on(w.lip);else on();const lip=[P(.93,.62),P(.985,.70),P(1.02,.76),P(1.03,.80),P(1.0,.825),P(.965,.80),P(.94,.72),P(.905,.52),P(.875,.40)]
 k.lathe(f?[P(1.0,.6),P(1.02,.80),P(.95,.78),P(.88,.40)]:lip,f?20:40);k.lathe([P(.86,-.78),P(.99,-.82),P(1.02,-.76),P(1.0,-.70)],f?16:30);k.lathe([P(.87,-.78),P(.84,-.4),P(.84,.33),P(.8752,.402)].reverse(),f?16:40)
 const N=w.n??5,lug=w.lugN??5,c=w.pcd??.062
 if(f){k.lathe([P(.88,.40),P(.7,D-.1),P(.45,D+.12),P(.2,D),[0,h*D]],18);if(kind!=='cap'&&/spoke|multi|split|blade|notch/.test(kind)){k.on('black');for(let i=0;i<N;i++){const a=(i+.5)/N*2*PI;k.lathe([[r*.18,0],[0,.001]],5,[sin(a)*r*.58,h*(D+.10),cos(a)*r*.58])}}k.on('iron').lathe([[r*.2,h*D],[r*.17,h*D+.02],[0,h*D+.024]],10);return}
 const back=()=>{on();k.lathe([[r*.2,h*(D-.22)],[r*.5,h*(D-.16)],[r*.80,h*(D-.35)],[r*.88,h*.1]],24)}
 if(kind==='steel'||kind==='holes'||kind==='slots'){
  const H=q=>h*(D+.10*smooth(.80,.68,q)*1.2-.14*smooth(.48,.36,q)-.30*smooth(.80,.9,q)),hole=kind==='steel'?8:kind==='slots'?12:N*1
  // The face is one sheet in (angle, radius); its openings are cut out of it.
  const N0=kind==='holes'?w.holes??10:hole,sh=kind==='slots'?[.060,.060]:kind==='steel'?[.115,.050]:[w.hr??.058,w.hr??.058],rc=w.hc??(kind==='slots'?.70:.665),hs=Array.from({length:N0},(_,i)=>{const a=(i+.5)/N0*2*PI,A=sh[0]/rc,B=sh[1];return kind==='holes'||kind==='slots'?Array.from({length:12},(_,q)=>{const t=q/12*2*PI;return [a+cos(t)*A,rc+sin(t)*B]}):round([[a-A,rc-B],[a+A,rc-B],[a+A*.92,rc+B],[a-A*.92,rc+B]],.032,3)})
  k.panel([[0,.16],[2*PI,.16],[2*PI,.90],[0,.90]],hs,(a,q)=>[sin(a)*r*q,H(q),cos(a)*r*q],{du:Array.from({length:35},(_,i)=>(i+1)/36*2*PI),dv:[.34,.40,.48,.55,.70,.78,.84],r:.0022,deep:.009,seg:1,flip:true})
  back()
 }else if(/spoke|multi|split|blade|notch/.test(kind)){
  // Spokes: each a crowned bar from the hub to the lip, dished a little; behind them the dark barrel and the brake.
  const split=kind==='split',two=split?[-1,1]:[0],base=2*PI/N,ww=w.sw??(kind==='multi'?.16:.30),fh=h*(D+.06),T=.030
  const top=q=>fh+h*.10*Math.sin(PI*smooth(.2,1.1,q))-h*.10*smooth(.72,.92,q) // the face over the radius
  on();k.lathe([P(.915,.50),[r*.90,top(.9)+.001],[r*.865,top(.87)+.003],[r*.835,top(.84)-.004],[r*.835,top(.84)-.026]],44);if(kind==='blade'||kind==='notch')k.on(w.face??'black',w.faceHex);k.lathe([[r*.335,fh-T],[r*.33,fh-.004],[r*.315,fh+.002],[r*.15,fh+.002],[r*.14,h*(D-.06)],[0,h*(D-.06)]],36)
  const bar=(A,W,face)=>{const Q=face?[.36,.46,.58,.70,.78]:[.24,.36,.50,.64,.76,.875]
   const row=q=>{const [ang,b]=[A(q),W(q)*(face?.60:1)],y=top(q)+(face?.0009:0);return (face?[[-b,0],[0,.0022],[b,0]]:[[-b*.92,-T],[-b,-.007],[-b*.80,-.0006],[0,.0016],[b*.80,-.0006],[b,-.007],[b*.92,-T]]).map(([x,dy])=>{const X=x*r,Z=q*r;return [sin(ang)*Z+cos(ang)*X,y+dy,cos(ang)*Z-sin(ang)*X]})}
   k.on(face?w.face:st,face?w.faceHex:hex).loft(Q.map(row),{closed:false,flip:true})}
  // Notches: one dark face with broad arms; between them openings that point to the hub, each with a bright cut edge that is open to the lip.
  if(kind==='notch'){const g=.066,M=(a,q)=>[sin(a)*r*q,top(q),cos(a)*r*q],W=(m,q0,c)=>[[-.305-m,.905,.004],[.305+m,.905,.004],[.300+m,.800-m*.2,.05],[.105+m*.55,q0-m,.035],[-.105-m*.55,q0-m,.035],[-.300-m,.800-m*.2,.05]].map(([a,q,o])=>[a+c,q,o]),C=Array.from({length:N},(_,i)=>(i+.5)*base),du=Array.from({length:47},(_,i)=>(i+1)/48*2*PI),dv=[.34,.44,.54,.64,.74,.82,.87]
   k.on(w.face??'black',w.faceHex).panel([[0,.20],[2*PI,.20],[2*PI,.915],[0,.915]],C.map(c=>round(W(g,.56,c),0,3)),M,{du,dv,r:.002,deep:.012,seg:1,flip:true})
   for(const c of C){k.on(st,hex).panel(round(W(g-.004,.56,c),0,3),[round(W(0,.56,c),0,3)],(a,q)=>{const p=M(a,q);return [p[0],p[1]+.0016,p[2]]},{du,dv,r:.0025,deep:.034,seg:1,flip:true})
    k.on(w.face??'black',w.faceHex).panel(round([[c-.135,.355,.02],[c+.135,.355,.02],[c+.05,.455,.012],[c-.05,.455,.012]],0,2),[],(a,q)=>{const p=M(a,q);return [p[0],p[1]+.0035,p[2]]},{du,dv,r:.003,deep:.006,seg:1,flip:true})}}
  // Blades: dark wedges that widen to the lip, their faces cut bright.
  if(kind==='blade')for(let i=0;i<N;i++){const a=(i+.5)*base,row=(q,b,o)=>[-1,0,1].map(t=>{const X=t*b*r,Z=q*r;return [sin(a)*Z+cos(a)*X,top(q)+o+(t?0:.0012),cos(a)*Z-sin(a)*X]}),B=q=>lerp(.100,.285,smooth(.22,.95,q)),F=q=>lerp(.010,.225,smooth(.28,.93,q)**1.2)
   k.on(w.face??'black',w.faceHex).loft([.20,.34,.48,.62,.76,.875].map(q=>[row(q,B(q),-T)[0],row(q,B(q),-.012)[0],...row(q,F(q)+.012,-.0004),row(q,B(q),-.012)[2],row(q,B(q),-T)[2]]),{closed:false,flip:true});k.on(st,hex).loft([.27,.38,.50,.62,.74,.835,.875].map(q=>row(q,F(q),.0011)),{closed:false,flip:true})}
  else if(kind!=='notch')for(let i=0;i<N;i++)for(const t of two){const a=(i+.5)*base,A=q=>a+t*base*lerp(split?.085:0,split?.155:0,smooth(.3,.9,q)),W=q=>w.even?ww*lerp(.42,.49,q):split?ww*lerp(.27,.22,smooth(.25,.6,q)):ww*(lerp(.46,.38,smooth(.24,.55,q))+.14*smooth(.62,.88,q));bar(A,W);if(w.face)bar(A,W,1)}
  k.on('black').lathe([[r*.13,h*(D-.42)],[r*.34,h*(D-.42)],[r*.835,h*(D-.62)],[r*.84,h*(D-.2)]],26)
 }else if(kind==='cap'||kind==='wire'){
  on();k.lathe([P(.90,.38),P(.82,.36),P(.70,.50),P(.60,.50)],36);k.on(w.capStuff??'chrome',w.capHex);const n=w.capN??0;k.lathe([P(.80,.42),P(.80,.50),P(.76,.56),P(.62,.60),P(.44,.62),P(.40,.70),P(.26,.76),[0,h*.78]],40)
  if(n){k.on('black');for(let i=0;i<n;i++){const a=i/n*2*PI;k.box(r*.05,.003,r*.20,[sin(a)*r*.60,h*.605,cos(a)*r*.60],.001,[0,a,0])}}
 }
 if(kind==='cap')return
 // Hub.
 const y=h*(D-.06);lugs(k,lug,c,y+.004,w.nut);if(bare){k.on('black').lathe([[r*.16,y],[0,y+.001]],16);return}
 const hb=w.hub??'cap';if(hb==='cap'){k.on(w.hubStuff??'black').lathe([[c*.62,y],[c*.62,y+.018],[c*.50,y+.026],[0,y+.028]],24)}else if(hb==='lock'){k.on('steel').lathe([[c*.70,y],[c*.70,y+.030],[c*.55,y+.036],[c*.55,y+.066],[c*.48,y+.072]],22);k.on('iron').lathe([[c*.50,y+.070],[c*.45,y+.077],[0,y+.075]],18);k.on('orange').box(.006,.005,.028,[0,y+.0775,0],.001)}else if(hb==='chrome')k.on(w.hubStuff??'chrome',w.hubHex).lathe([[c*1.45,y],[c*1.45,y+.010],[c*1.25,y+.028],[c*.7,y+.042],[0,y+.046]],32);else if(hb==='truck'){const o=w.hubStuff??'iron';k.on(o,w.hubHex).lathe([[c*1.62,y-.004],[c*1.60,y+.012],[c*1.36,y+.022],[c*1.30,y+.030],[c*.74,y+.052],[c*.70,y+.105],[c*.62,y+.122],[c*.46,y+.130],[0,y+.132]],30);lugs(k,lug,c*1.02,y+.034,w.nut);for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI;k.on('steel').lathe([[.007,0],[.006,.006],[0,.007]],6,[sin(a)*c*.56,y+.124,cos(a)*c*.56])}}
 else if(hb==='grease')k.on('iron').lathe([[c*.55,y],[c*.52,y+.045],[c*.40,y+.052],[0,y+.053]],18)
}
export function wheel(k,w,o={}){
 tyre(k,w);rim(k,w,o.bare);if(o.bare||k.far)return
 // The brake behind it.
 const r=w.rr;if(o.drum){k.on('iron').lathe([[r*.2,-.05],[r*.74,-.05],[r*.76,-.045],[r*.76,.0],[r*.70,.012],[r*.3,.016]],32);return}
 k.on('steel').lathe([[r*.34,-.045],[r*.78,-.045],[r*.79,-.042],[r*.79,-.026],[r*.78,-.023],[r*.34,-.023]],34);k.on('iron').lathe([[r*.36,-.055],[r*.36,-.02],[r*.28,.0]],20)
}
/** A wheel laid or stood somewhere: `out` the way its outside looks. */
export function loose(k,w,p,out=[0,1,0],o={}){
 // The first one is the spare: it can be taken from its place. More of them are only carried along.
 if(!o.stays&&!o.own&&!k.spare){k.spare={at:p,out};k.bone('spare',()=>loose(k,w,p,out,{own:1}));return}
 const q=[p[0]+out[0]*.1,p[1]+out[1]*.1,p[2]+out[2]*.1],go=()=>k.along(p,q,()=>wheel(k,w,{bare:1}));!o.own&&k.deck?.(p[0],p[2])<p[1]?k.bone('cargo',go):go()}
/** The four on their hubs (and what stands spare). */
export function wheels(k,s,c){
 const w={R:c.R,tw:c.tw,rr:c.rr,...c.wheel},H=c.R;for(const [i,b] of [[0,'hub1'],[1,'hub3']])k.both(()=>k.bone(b,()=>k.at([c.trackB&&i?c.trackB:c.track,H,i?-s.F:s.F],[0,0,-Q],()=>wheel(k,w,{drum:i&&c.drum}))))
 if(c.dual)k.both(()=>k.bone('hub3',()=>k.at([(c.trackB??c.track)-c.dual,H,-s.F],[0,0,-Q],()=>wheel(k,w,{bare:1})))) // twin tyres: the inner one
 if(c.spare){k.spare=null;loose(k,w,c.spare.at,c.spare.out??[0,0,-1])}
}
