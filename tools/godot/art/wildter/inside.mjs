// The cabin: dash, wheel, levers, seats, door cards, roof lining, load bay. The driver sits at +X and looks along +Z.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from './kit.mjs'
import {cabin,screen,hatch,rearZ,leanX,flank,DOOR,SIDE,BACKGLASS,FRONTGLASS,SCREEN,BELT,BACK,crate,sack,text,TILT} from './body.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
/** The steering wheel: its middle and the way it leans. */
export const WHEEL=[.36,.365,.130],LEAN=.45
const FLOOR=-.245,BAY=-.100
/** Where the dash's face stands: from here x runs to the passenger, y up, z to the driver. */
export const DASH=[0,.308,.300],DIAL={speed:[-.36,.030,.066],fuel:[-.468,.064,.029],heat:[-.468,-.004,.029],revs:[-.252,.064,.029],oil:[-.252,-.004,.029]}
export const PEDAL={clutch:.475,brake:.365,gas:.255},COMPASS=[0,.505,.385],STICK={gear:[0,-.075,.02],transfer:[.105,-.085,-.09]}

/** A cushion: w wide, h thick, d long, its top sewn into n pipes along its length. */
export function pillow(k,w,h,d,n,{r=.035,pipe=.010}={}){
 const f=k.far,ends=f?[0,.5,1]:[0,.18,.42,.7,1],m=f?1:4,secs=[],top=[]
 for(let i=0;i<=n*m;i++){const t=i/(n*m),c=abs(sin(t*n*PI));top.push([lerp(-w/2+r,w/2-r,t),n>1?-pipe*(1-c**.55):0])}
 const at=(z,q)=>{const R=r-q,ring=[];for(const [x,y] of top)ring.push([x*(1-q/w*1.2),h-q+y*(q<r*.7?1:.3),z]);const corner=(sx,sy,a0,cy)=>{for(let i=1;i<=(f?1:3);i++){const a=a0-i/(f?1:3)*Q;ring.push([sx*(w/2-r)+cos(a)*(r-q*.8),cy+sin(a)*(r-q*.8),z])}}
  corner(1,1,Q,h-r);corner(1,-1,0,r*.6);corner(-1,-1,-Q,r*.6);corner(-1,1,-PI,h-r);return ring}
 for(const e of ends)secs.push(at(-d/2+r*e,r*(1-Math.sqrt(1-(1-e)**2))));for(const e of [...ends].reverse())secs.push(at(d/2-r*e,r*(1-Math.sqrt(1-(1-e)**2))));k.loft(secs,{caps:true,flip:true})
}
function seat(k,x,z){
 const f=k.far
 k.on('iron');k.box(.40,.05,.40,[x,-.055,z],.008);if(!f)for(const s of [-1,1]){k.box(.030,.030,.52,[x+s*.17,-.225,z-.02],.004);for(const q of [-.17,.17])k.tube(bend([[x+s*.17,-.215,z+q*1.2],[x+s*.17,-.13,z+q],[x+s*.15,-.05,z+q]],.03),.012,7)}
 k.on('leather').at([x,-.035,z],[-.07,0,0],()=>pillow(k,.50,.155,.50,7));k.on('leather2').at([x,-.050,z],[-.07,0,0],()=>{if(!f)pillow(k,.515,.07,.515,1)})
 k.at([x,.105,z-.245],[Q-.20,0,0],()=>{
  k.on('leather').at([0,-.02,-.285],[0,0,0],()=>pillow(k,.48,.105,.60,7));k.on('leather2').at([0,-.040,-.285],[0,0,0],()=>{if(!f)pillow(k,.495,.09,.612,1)})
  k.on('leather').at([0,-.005,-.660],[0,0,0],()=>pillow(k,.27,.085,.155,4));if(f)return;k.on('chrome');for(const s of [-.07,.07])k.rod([s,.03,-.56],[s,.03,-.62],.006,8)
  // Pocket on the back.
  k.on('leather2').at([0,-.055,-.20],[0,0,0],()=>k.box(.34,.016,.22,[0,0,0],.006));k.on('seam').box(.30,.002,.004,[0,-.0635,-.30],.001)
 })
 if(f)return
 // Seam round the cushion and the belt.
 k.on('seam');for(const s of [-1,1])k.tube([[x+s*.232,.110,z-.20],[x+s*.232,.122,z],[x+s*.232,.128,z+.20]],.0022,5)
 const o=Math.sign(x);k.on('inblack').box(.03,.10,.022,[x-o*.275,.10,z-.20],.005,[0,0,o*.18]);k.on('red').box(.014,.004,.012,[x-o*.284,.151,z-.20],.001)
}
/** Thin strokes on a flat face: a line of points, w wide. */
export function stroke(k,p,w){for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],l=hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*w/2,y=(b[0]-a[0])/l*w/2,e=[(b[0]-a[0])/l*w/2,(b[1]-a[1])/l*w/2];k.quad([a[0]-x-e[0],a[1]-y-e[1],0],[b[0]-x+e[0],b[1]-y+e[1],0],[b[0]+x+e[0],b[1]+y+e[1],0],[a[0]+x-e[0],a[1]+y-e[1],0])}}
const O=[[.5,1],[.15,.9],[0,.6],[0,.4],[.15,.1],[.5,0],[.85,.1],[1,.4],[1,.6],[.85,.9],[.5,1]]
const DIGIT={0:[O],1:[[[.2,.75],[.55,1],[.55,0]]],2:[[[.05,.8],[.3,1],[.75,1],[.95,.75],[.85,.5],[.05,0],[1,0]]],3:[[[.05,.95],[.7,1],[.9,.78],[.7,.55],[.35,.53]],[[.7,.55],[.98,.3],[.75,.02],[.3,0],[.02,.15]]],4:[[[.7,0],[.7,1],[0,.3],[1,.3]]],5:[[[.92,1],[.15,1],[.08,.55],[.6,.62],[.98,.35],[.8,.05],[.35,0],[.03,.12]]],6:[[[.8,1],[.3,.75],[.03,.35],[.25,.02],[.7,.0],[.97,.28],[.75,.55],[.3,.55],[.05,.35]]],8:[[[.5,.54],[.12,.72],[.2,.96],[.5,1],[.8,.96],[.88,.72],[.5,.54],[.05,.28],[.2,.03],[.5,0],[.8,.03],[.95,.28],[.5,.54]]],
 F:[[[.05,0],[.05,1],[.9,1]],[[.05,.52],[.7,.52]]],E:[[[.95,0],[.05,0],[.05,1],[.95,1]],[[.05,.52],[.75,.52]]],C:[[[.95,.85],[.6,1],[.2,.9],[0,.5],[.2,.1],[.6,0],[.95,.15]]],H:[[[.05,0],[.05,1]],[[.95,0],[.95,1]],[[.05,.5],[.95,.5]]],k:[[[.1,0],[.1,1]],[[.8,.62],[.1,.28]],[[.35,.42],[.85,0]]],m:[[[.05,0],[.05,.6]],[[.05,.5],[.3,.62],[.48,.5],[.48,0]],[[.48,.5],[.75,.62],[.95,.5],[.95,0]]],'/':[[[.1,-.1],[.9,1.05]]],h:[[[.1,0],[.1,1]],[[.1,.45],[.5,.62],[.85,.45],[.85,0]]],x:[[[.05,0],[.9,.6]],[[.05,.6],[.9,0]]]}
export function words(k,s,x,y,h,w=.13){const st=h*.86;[...s].forEach((c,i)=>{for(const l of DIGIT[c]??[])stroke(k,l.map(([a,b])=>[x+(i-(s.length-1)/2)*st+(a-.5)*h*.58,y+(b-.5)*h]),h*w)})}
const inDash=(k,f)=>k.at(DASH,[-.06,PI,0],f)
/** A round gauge: deep black face, marks, needle on its own bone. `sweep`: from, to, clockwise from the top. */
function gauge(k,bone,[x,y,r],marks,numbers,sweep,rest){
 const f=k.far,S=(a,q,z=0)=>[x+sin(a)*q,y+cos(a)*q,z]
 k.on('dial').at([x,y,.001],[Q,0,0],()=>k.lathe([[r,.0],[0,.0]],f?14:32));if(f)return
 k.on('inchrome').at([x,y,0],[Q,0,0],()=>k.lathe([[r*1.10,-.004],[r*1.13,.006],[r*1.06,.011],[r*.97,.009],[r*.96,.001]],36))
 k.at([0,0,.0018],[0,0,0],()=>{k.on('mark');for(let i=0;i<=marks[0]*marks[1];i++){const big=i%marks[1]===0,a=lerp(sweep[0],sweep[1],i/marks[0]/marks[1]);stroke(k,[S(a,r*(big?.72:.80)),S(a,r*.90)],r*(big?.045:.022))}
  numbers.forEach(([t,s])=>{const a=lerp(sweep[0],sweep[1],t),p=S(a,r*.56);words(k,s,p[0],p[1],r*(r>.05?.118:.26),r>.05?.15:.17)})})
 k.bone(bone,()=>{k.on('needle').at([x,y,.0052],[0,0,-rest],()=>{k.panel([[-r*.045,-r*.20],[r*.045,-r*.20],[r*.016,r*.80],[-r*.016,r*.80]],[],(u,v)=>[u,v,0],{deep:.0014,r:0})})});k.on('inblack').at([x,y,.004],[Q,0,0],()=>k.lathe([[r*.13,0],[r*.12,.005],[0,.006]],16))
}
function knob(k,x,y,r=.0105,stuff='inblack'){k.on('inchrome').at([x,y,0],[Q,0,0],()=>k.lathe([[r*1.35,0],[r*1.3,.003],[r*.5,.004],[r*.45,.014]],14));k.on(stuff).at([x,y,.013],[Q,0,0],()=>k.lathe([[r*.8,0],[r,.004],[r*.96,.011],[r*.6,.015],[0,.0155]],14))}
function dash(k){
 const f=k.far
 // Padded top: rolls over towards the driver.
 const P=[[.522,.470],[.46,.474],[.38,.474],[.31,.466],[.279,.452],[.268,.434],[.272,.418],[.288,.410],[.305,.409]]
 k.on('pad').loft([-.79,-.40,0,.40,.79].map(x=>P.map(([z,y])=>[x,y,z])),{closed:false,flip:true})
 if(!f){k.on('inblack');for(const x of [-.42,.42])for(let i=0;i<9;i++)k.box(.034,.004,.012,[x+(i-4)*.040,.4755,.470],.0015);k.on('seam').tube([[-.78,.4625,.300],[.78,.4625,.300]],.0016,4)}
 inDash(k,()=>{
  const holes=f?[]:[rect(-.095,.022,.095,.074,.004,2),rect(-.075,-.085,.075,-.035,.006,2)]
  k.on('incream').panel(rect(-.785,-.112,.785,.102,.006,2),holes,(u,v)=>[u,v,0],{deep:.03,r:.004,raw:p=>abs(p[0])>.784});k.panel([[-.785,-.150],[.785,-.150],[.785,-.112],[-.785,-.112]],[],(u,v)=>[u,v,-.9*(v+.112)*-1],{r:0,deep:0})
  // Panel of gauges.
  if(!f){k.on('inblack').panel(rect(-.515,-.045,-.205,.098,.022,4),[],(u,v)=>[u,v,.004],{deep:.004,r:.002});k.on('inchrome').bead(rect(-.515,-.045,-.205,.098,.022,4),(u,v)=>[u,v,.003],[[-.002,0],[0,.004],[.004,.004],[.006,0]])}
  k.at([0,0,.005],[0,0,0],()=>{
   gauge(k,'speed',DIAL.speed,[8,4],[0,20,40,60,80,100,120,140,160].map((v,i)=>[i/8,''+v]),[-2.3,2.3],-2.3);if(!f){k.at([0,0,.0018],[0,0,0],()=>{k.on('mark');words(k,'km/h',-.36,.030-.026,.0075);k.on('inchrome')})}
   gauge(k,'fuel',DIAL.fuel,[4,2],[[0,'E'],[1,'F']],[-1.1,1.1],-1.1);gauge(k,'heat',DIAL.heat,[4,2],[[0,'C'],[1,'H']],[-1.1,1.1],-1.1);gauge(k,'revs',DIAL.revs,[5,2],[[0,'0'],[.4,'2'],[.8,'4']],[-2,2],-2);gauge(k,'body',DIAL.oil,[4,2],[[0,'0'],[1,'8']],[-1.1,1.1],.15)
  });if(f)return
  // Radio: brushed face, dial glass, five keys, two knobs.
  k.on('inblack').box(.19,.052,.03,[0,.048,-.012],.003);k.on('inchrome').panel(rect(-.092,.025,.092,.071,.004,2),[rect(-.058,.042,.058,.066,.002,1)],(u,v)=>[u,v,.008],{deep:.006,r:.001});k.on('dial').plate(rect(-.058,.042,.058,.066,.002,1),[],{deep:.001,r:0,at:[0,0,.005]});k.at([0,0,.0058],[0,0,0],()=>{k.on('mark');for(let i=0;i<21;i++)stroke(k,[[-.05+i*.005,.045],[-.05+i*.005,i%5?.049:.053]],.0008);['6','8','10','12','16'].forEach((s,i)=>words(k,s,-.042+i*.021,.059,.0055));k.on('needle');stroke(k,[[.013,.044],[.013,.064]],.0014)})
  for(let i=0;i<5;i++)k.on('inblack').box(.019,.008,.012,[-.044+i*.022,.033,.012],.002);for(const s of [-1,1])knob(k,s*.077,.047,.012)
  // Louvre, a row of pull knobs, ignition key, the maker's plate.
  k.on('inblack').box(.15,.05,.004,[0,-.060,-.014],.001);k.on('incream');for(let i=0;i<5;i++)k.box(.148,.0035,.014,[0,-.079+i*.0095,-.003],.001,[.6,0,0]);k.on('inchrome').bead(rect(-.075,-.085,.075,-.035,.006,3),(u,v)=>[u,v,0],[[-.001,.0],[0,.003],[.004,.003],[.006,0]])
  for(const [i,x] of [-.445,-.405,-.365,-.325].entries())knob(k,x,-.078,.0095,i===3?'red':'inblack')
  k.on('inchrome').at([-.262,-.076,0],[Q,0,0],()=>k.lathe([[.014,0],[.013,.004],[.008,.005],[0,.005]],16));k.box(.003,.010,.022,[-.262,-.076,.014],.001);k.on('inchrome').tube(Array.from({length:12},(_,i)=>[-.262+cos(i/12*2*PI)*.009,-.090+sin(i/12*2*PI)*.009,.022]),.0012,5,{closed:true});k.on('strap').box(.014,.030,.004,[-.262,-.113,.020],.002)
  k.on('inchrome').box(.062,.050,.003,[.150,.050,.001],.002);k.on('inblack').box(.056,.044,.003,[.150,.050,.002],.001);k.at([0,0,.0038],[0,0,0],()=>{k.on('mark');words(k,'4x4',.150,.058,.012);stroke(k,[[.130,.040],[.170,.040]],.0012);stroke(k,[[.134,.034],[.166,.034]],.0012)});for(const a of [-1,1])for(const b of [-1,1])k.on('inchrome').at([.150+a*.026,.050+b*.020,.003],[Q,0,0],()=>k.lathe([[.0025,0],[.002,.0012],[0,.0014]],6))
  // Glovebox with two straps; name over it.
  k.on('incream').panel(rect(.235,-.092,.665,.050,.014,4),[],(u,v)=>[u,v,.010],{deep:.010,r:.004});k.on('inblack').bead(rect(.235,-.092,.665,.050,.014,3),(u,v)=>[u,v,.0005],[[.0,0],[.001,.001],[.004,.001],[.005,0]])
  for(const x of [.315,.585]){k.on('strap').box(.026,.150,.004,[x,-.020,.0125],.0015);k.box(.030,.012,.007,[x,-.040,.0145],.002);k.on('seam');for(const s of [-1,1])stroke2(k,x+s*.0095,-.09,.05,.0147);k.on('inchrome').panel(rect(x-.019,-.075,x+.019,-.043,.004,2),[rect(x-.013,-.069,x+.013,-.049,.002,1)],(u,v)=>[u,v,.018],{deep:.003,r:.001});k.box(.003,.022,.003,[x,-.059,.018],.001)}
  k.on('inchrome').box(.075,.016,.006,[.45,.030,.013],.003);k.at([.45,.013,.013],[0,0,0],()=>k.tube(bend([[-.030,.010,0],[-.028,-.012,.008],[.028,-.012,.008],[.030,.010,0]],.008),.0035,7))
  text(k,'WILDTER',[.45,.076,.0022],.013,.0185,'inchrome',.0016)
  // Grab handle in front of the passenger.
  k.on('leather2').tube(bend([[.70,-.06,0],[.70,-.055,.030],[.70,.055,.030],[.70,.06,0]],.02),.009,8)
 })
 // Compass ball on the pad.
 k.on('inblack').lathe([[.030,0],[.028,.006],[.020,.012],[.017,.018]],20,[COMPASS[0],.473,COMPASS[2]]);k.at(COMPASS,[0,0,0],()=>{k.on('inchrome').at([0,0,0],[-Q+.0,0,0],()=>k.lathe([[.030,-.004],[.032,0],[.030,.004],[.0275,.005]],24))
  k.bone('compass',()=>{k.on('dial').lathe([[0,-.0255],[.012,-.0225],[.0215,-.0135],[.0255,0],[.0215,.0135],[.012,.0225],[0,.0255]],18);if(!f)for(let i=0;i<24;i++){const a=i/24*2*PI;k.on(i===0?'needle':'mark').box(i%6?.0012:.0032,i%6?.005:.013,.0012,[sin(a)*.0258,i%6?-.003:.001,cos(a)*.0258],.0002,[0,a,0])}})})
}
function stroke2(k,x,y0,y1,z){for(let i=0;i<14;i++)k.box(.0016,.0055,.001,[x,lerp(y0,y1,(i+.5)/14),z],.0003)}
function helm(k){
 const f=k.far
 k.bone('steering',()=>k.at(WHEEL,[-LEAN,PI,0],()=>{
  const R=.178,n=f?16:48;k.on('walnut').tube(Array.from({length:n},(_,i)=>[cos(i/n*2*PI)*R,sin(i/n*2*PI)*R,0]),.0122,f?5:10,{closed:true})
  if(!f)for(let i=0;i<20;i++){const a=(i+.5)/20*2*PI;k.on('walnut',0x4a2a18).at([cos(a)*(R-.0108),sin(a)*(R-.0108),-.004],[0,0,a],()=>k.box(.006,.012,.010,[0,0,0],.003))}
  for(const a of [-.28,PI+.28,-Q])k.at([0,0,0],[0,0,a],()=>{k.on('inchrome').panel([[.030,-.017],[.090,-.0125],[.168,-.016],[.168,.016],[.090,.0125],[.030,.017]],f?[]:[disc(.070,0,.0065,10),disc(.098,0,.0055,10),disc(.124,0,.0045,10)],(u,v)=>[u,v,-.026+.024*smooth(.03,.17,u)],{du:[.06,.09,.12,.15],deep:.004,r:.0012,back:true})})
  k.on('inblack').at([0,0,-.030],[Q,0,0],()=>k.lathe([[.030,-.05],[.034,-.02],[.044,-.004],[.045,.010],[.040,.017],[.030,.0195],[0,.0205]],28));if(f)return
  k.on('inchrome').at([0,0,-.030],[Q,0,0],()=>k.lathe([[.0405,.0165],[.039,.0192],[.036,.0194],[.035,.0186]],28));text(k,'WILDTER',[0,0,-.0091],.0075,.0098,'inchrome',.0012);k.on('inchrome');for(const s of [-1,1])k.box(.052,.0014,.0012,[0,s*.0085,-.0094],.0003)
 }))
 // Column with its two stalks, down through the floor.
 const a=[0,-sin(LEAN),cos(LEAN)],P=d=>add(WHEEL,a,d);k.on('inblack').rod(P(.05),P(.30),.027,14,.024);k.rod(P(.29),[.36,-.17,.60],.013,8);if(f)return
 k.on('inchrome').tube(bend([P(.085),add(P(.075),[.075,.004,0]),add(P(.055),[.130,.012,0])],.03),.0042,7);k.on('inblack').tube([add(P(.056),[.122,.011,0]),add(P(.052),[.152,.015,0])],.0078,8);k.on('inchrome').tube([P(.095),add(P(.080),[-.10,.010,0])],.0036,7);k.on('inblack').tube([add(P(.081),[-.092,.009,0]),add(P(.077),[-.118,.012,0])],.0068,8)
 k.on('incream').box(.075,.020,.030,[.36,.232,.300],.004)
 // Pedals on their arms.
 for(const [b,x] of Object.entries(PEDAL))k.bone(b,()=>{const w=b==='gas'?.045:.066,h=b==='gas'?.125:.056,y=b==='gas'?-.155:-.105;k.on('iron').tube(bend([[x,.10,.54],[x,-.02,.500],[x,y,.462]],.05),.008,7);k.at([x,y,.452],[-.55,PI,0],()=>{k.on('inblack').box(w,h,.012,[0,0,0],.004);for(let i=0;i<(b==='gas'?8:4);i++)k.box(w-.012,.004,.004,[0,-h/2+.012+i*(h-.024)/(b==='gas'?7:3),.007],.001);k.on('inchrome').bead(rect(-w/2,-h/2,w/2,h/2,.006,2),(u,v)=>[u,v,.005],[[0,0],[0,.003],[.003,.002],[.003,-.004]])})})
}
function levers(k){
 const f=k.far
 for(const [b,h,lean] of [['gear',.36,-.10],['transfer',.235,-.03]]){
  const [x,y,z]=STICK[b],s=b==='gear'?1:.72
  k.on('inblack').at([x,y-.004,z],[0,0,0],()=>{k.box(.15*s,.010,.15*s,[0,.0,0],.004);const n=f?2:6,l=[];for(let i=0;i<n;i++){const t=i/n,r=lerp(.062,.018,t**.7)*s;l.push([r,.004+t*.085*s],[r*.86,.004+(t+.45/n)*.085*s])}l.push([.012*s,.090*s]);k.lathe(l,f?8:18)})
  if(!f)for(const a of [-1,1])for(const c of [-1,1])k.on('inchrome').lathe([[.004,0],[.0035,.003],[0,.0035]],6,[x+a*.062*s,y+.002,z+c*.062*s])
  k.bone(b,()=>{k.on('inchrome').tube(bend([[x,y+.02,z],[x,y+h*.55,z+lean*.25],[x,y+h,z+lean]],.08),.0072,8);k.on(b==='gear'?'inblack':'walnut').at([x,y+h,z+lean],[lean*.6,0,0],()=>k.lathe([[.010,-.016],[.014,-.008],[.0235,.006],[.026,.018],[.022,.030],[.012,.036],[0,.0375]],18));if(!f&&b==='gear')k.at([x,y+h+.0385,z+lean],[-Q+lean*.6,PI,0],()=>{k.on('mark');for(const q of [-.007,0,.007])stroke(k,[[q,-.007],[q,.007]],.0011);stroke(k,[[-.007,0],[.007,0]],.0011)})})
 }
 if(f)return
 // Hand brake under the dash, on the driver's inner side.
 k.on('iron').tube([[.17,.18,.33],[.17,.150,.235]],.007,7);k.on('inblack').tube(bend([[.17,.152,.240],[.17,.146,.215],[.17,.120,.205]],.015),.0105,8)
}
function shells(k){
 const f=k.far,lift=(m,d)=>(u,v)=>{const p=m(u,v);return [p[0]-d,p[1],p[2]]}
 // Floor, tunnel, firewall.
 k.on('mat');const floor=(x0,x1,z0,z1,y,rib=true)=>{k.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]);if(!f&&rib)for(let x=x0+.03;x<x1-.02;x+=.034)k.box(.012,.005,z1-z0-.04,[x,y+.002,(z0+z1)/2],.0018)}
 k.both(()=>{floor(.165,.80,-.96,.42,FLOOR);k.quad([.165,FLOOR,.42],[.165,-.06,.605],[.80,-.06,.605],[.80,FLOOR,.42]);if(!f)for(let i=0;i<6;i++)k.box(.40,.005,.010,[.42,FLOOR+.004+i*.028,.427+i*.028],.0018,[-.785,0,0])})
 k.quad([-.80,FLOOR,-.96],[.80,FLOOR,-.96],[.80,BAY,-.985],[-.80,BAY,-.985].map(v=>v)) ;floor(-.80,.80,-1.930,-.985,BAY)
 k.on('mat').loft([[-.96,-.13],[-.5,-.125],[.0,-.105],[.30,-.085],[.605,-.04]].map(([z,y])=>[[.19,FLOOR],[.150,y-.03],[.125,y-.006],[.09,y],[-.09,y],[-.125,y-.006],[-.150,y-.03],[-.19,FLOOR]].map(([x,q])=>[x,q,z])),{closed:false})
 k.on('inblack').quad([-.80,-.08,.604],[-.80,.42,.604],[.80,.42,.604],[.80,-.08,.604]);k.quad([-.79,.42,.604],[-.79,.44,.50],[.79,.44,.50],[.79,.42,.604]);k.quad([-.79,.155,.345],[-.79,.30,.604],[.79,.30,.604],[.79,.155,.345])
 // Roof lining with its bows, on the inside of the roof.
 k.on('liner').grid(f?4:14,f?4:20,(a,b)=>{const u=lerp(-.775,.775,a),v=lerp(-1.905,.262,b);return [u,1.022+.050*(1-abs(u/.775)**4)*(1-abs((v+.82)/1.09)**8),v]},{flip:false})
 if(!f)for(const z of [-.12,-.48,-.86,-1.24,-1.60]){k.on('incream').loft([[-.012,.0],[-.010,-.008],[.010,-.008],[.012,0]].map(([d,h])=>Array.from({length:13},(_,i)=>{const u=lerp(-.76,.76,i/12);return [u,1.020+.050*(1-abs(u/.775)**4)*(1-abs((z+.82)/1.09)**8)+h,z+d]})),{closed:false});}
 // Screen frame, corners, long side windows, back.
 k.on('inpaint').panel([[-.79,-.01],[.79,-.01],[.76,SCREEN],[-.76,SCREEN]],[round(FRONTGLASS,0,f?1:4)],(u,v)=>add(screen(u,v),[0,-.012,-.032]),{r:.004,deep:.02,flip:true})
 k.both(()=>{
  k.on('incream').panel([[-.535,BELT-.01],[-.535,1.035],[-1.90,1.035],[-1.93,BELT-.01]],[round(SIDE,0,f?1:4)],lift(cabin,.034),{dv:[.6,.75,.9],r:.004,deep:.02})
  k.panel([[.40,.45],[.485,.47],[.24,1.035],[.15,1.035]],[],lift(cabin,.052),{r:0,deep:.01});k.panel([[-.520,-.24],[-.655,-.24],[-.655,1.035],[-.520,1.035]].reverse(),[],(u,v)=>[leanX(max(v,.40))-.058,v,u],{dv:[.4,.5,.6,.75,.9],r:.004,deep:.05})
  // Wheel tub, quarter card, kick panel, sill.
  const A=round([[-.70,FLOOR],[-.99,.165,.10],[-1.48,.165,.10],[-1.78,BAY-.02]],0,f?1:5);k.on('inpaint').loft([.80,.52,.505,.500].map((x,i)=>grow(A,-[0,0,.004,.015][i],true).map(([z,y])=>[x,y,z])),{closed:false,flip:false});k.panel([...grow(A,-.015,true),[-1.75,BAY-.05],[-.72,FLOOR-.02]],[],(u,v)=>[.500,v,u],{r:0,deep:0})
  k.on('leather').panel(rect(-1.90,.18,-.56,.448,.02,3),[],(u,v)=>[.796,v,u],{r:.006,deep:.02});k.on('incream').quad([.80,-.25,-.55],[.80,.46,-.55],[.80,.46,-1.93],[.80,-.25,-1.93]);k.quad([.80,-.25,.61],[.80,.46,.61],[.80,.46,.26],[.80,-.25,.26])
  // What shows at the edges of the open door.
  for(let i=0;i<8;i++){const a=lerp(-.25,1.035,i/8),b=lerp(-.25,1.035,(i+1)/8),X=y=>y>.42?leanX(y)-.004:.868,I=y=>leanX(max(y,.40))-.060;k.on('inpaint').quad([I(a),a,-.530],[X(a),a,-.530],[X(b),b,-.530],[I(b),b,-.530])}k.quad([.868,-.25,.5085],[.73,-.25,.5085],[.73,.487,.5085],[.868,.487,.5085]);k.on('inpaint').quad([.73,-.236,.51],[.872,-.236,.51],[.872,-.236,-.53],[.73,-.236,-.53])
  if(f)return
  k.on('seam').bead(rect(-1.885,.195,-.575,.433,.015,2),(u,v)=>[.794,v,u],[[-.001,0],[0,.0015],[.001,0]]);k.on('inchrome').box(.014,.010,1.02,[.80,-.234,-.01],.003)
  // Net pocket on the quarter.
  k.on('inblack');for(let i=0;i<=9;i++){k.tube([[.785,.21,-1.02-i*.05],[.780,.36,-1.02-i*.05]],.0016,4)}for(let i=0;i<=5;i++)k.tube([[.785,.21+i*.03,-1.02],[.782,.21+i*.03,-1.47]],i%5?.0016:.005,i%5?4:7)
 })
 // Behind: frame of the hatch, card of the gate.
 k.bone('hatch',()=>k.on('incream').panel([[-.735,BELT+.012],[.735,BELT+.012],[.705,1.018],[-.705,1.018]],[round(BACKGLASS,0,f?1:4)],(u,v)=>add(hatch(u,v),[0,0,.034]),{r:.004,deep:.02}))
 k.bone('gate',()=>{k.on('inpaint').quad([-.727,-.105,BACK+.054],[.727,-.105,BACK+.054],[.727,BELT,BACK+.054],[-.727,BELT,BACK+.054]);k.on('inblack').panel(rect(-.66,-.05,.66,.40,.03,3),[],(u,v)=>[u,v,BACK+.060],{r:.004,deep:.005});if(f)return;for(let i=0;i<4;i++)k.box(1.20,.012,.006,[0,.04+i*.09,BACK+.062],.002);k.on('inchrome').box(.10,.022,.014,[.52,.415,BACK+.060],.004)})
 if(f)return
 // Struts of the hatch.
 k.both(()=>{const a=[.735,.56,-1.80],b=[.700,.975,rearZ(.975)+.040];k.link('strut',a,b,()=>{k.on('inblack').rod(a,[lerp(a[0],b[0],.55),lerp(a[1],b[1],.55),lerp(a[2],b[2],.55)],.010,9);k.on('inchrome').rod([lerp(a[0],b[0],.5),lerp(a[1],b[1],.5),lerp(a[2],b[2],.5)],b,.0055,8)})})
}
function cards(k){
 const f=k.far
 k.both(()=>k.bone('doorL',()=>{
  const card=(u,v)=>[.806-.016*smooth(.28,.46,v),v,u]
  k.on('inpaint').panel(round([[.485,-.212],[.485,.447],[-.512,.447],[-.512,-.212]],.02,2),[],card,{dv:[.28,.34,.40],r:.004,deep:.05});k.panel([[.440,.447],[.415,.480],[.205,.985],[-.512,.985],[-.512,.447]],[round(DOOR.pane,0,f?1:4)],(u,v)=>{const p=cabin(u,v);return [p[0]-.034,v,u]},{dv:[.6,.75,.9],r:.004,deep:.03})
  k.on('leather').panel(rect(-.485,-.185,.455,.400,.03,4),[],(u,v)=>add(card(u,v),[-.008,0,0]),{dv:[.28,.34],r:.008,deep:.012});if(f)return
  k.on('seam').bead(rect(-.470,-.170,.440,.385,.022,3),(u,v)=>add(card(u,v),[-.0082,0,0]),[[-.001,0],[0,.0016],[.001,0]],{dv:[.28,.34]})
  // Armrest, pull, crank, latch, map pocket.
  k.on('leather').at([.758,.115,-.17],[0,0,0],()=>pillow(k,.070,.060,.40,1,{r:.022}));k.on('inchrome').tube(bend([[.796,.240,.060],[.755,.245,.055],[.755,.262,-.09],[.796,.258,-.095]],.02),.0065,8)
  k.at([.792,.060,.170],[0,0,Q],()=>{k.on('inchrome').lathe([[.022,0],[.020,.010],[.010,.016],[0,.017]],16);k.tube(bend([[0,.012,0],[.03,.020,.045],[.055,.024,.078]],.02),.006,7);k.on('inblack').lathe([[.006,0],[.012,.006],[.012,.030],[.008,.036],[0,.037]],12,[.055,.022,.078])})
  k.at([.792,.300,.235],[0,0,Q],()=>{k.on('inchrome').lathe([[.024,0],[.022,.006],[.0,.007]],16);k.tube(bend([[0,.010,0],[.0,.018,-.03],[0,.018,-.085]],.02),.0055,7)})
  k.on('leather2').panel(rect(-.42,-.165,.36,-.020,.02,3),[],(u,v)=>[.790-.020*smooth(-.17,-.05,v),v,u],{dv:[-.12,-.08,-.05],r:.005,deep:.02});k.on('seam').box(.002,.002,.74,[.7685,-.030,-.03],.0005)
  k.on('inchrome').rod([.800,.450,-.44],[.800,.478,-.44],.005,8);k.on('inblack').lathe([[.004,0],[.008,.004],[.007,.018],[0,.020]],10,[.800,.474,-.44])
 }))
}
function bench(k){
 const f=k.far
 k.on('iron').box(.90,.09,.38,[0,-.055,-1.08],.008);k.on('leather').at([0,-.010,-1.075],[-.05,0,0],()=>pillow(k,.96,.150,.47,12));if(!f)k.on('leather2').at([0,-.020,-1.075],[-.05,0,0],()=>pillow(k,.972,.07,.482,1))
 k.at([0,.115,-1.315],[Q-.16,0,0],()=>{k.on('leather').at([0,-.015,-.225],[0,0,0],()=>pillow(k,.96,.10,.47,12));if(!f)k.on('leather2').at([0,-.034,-.225],[0,0,0],()=>pillow(k,.972,.085,.482,1))});if(f)return
 for(const x of [-.36,-.10,.10,.36]){k.on('belt').tube([[x,.10,-1.29],[x,.158,-1.24],[x+.02,.160,-1.08]],.004,4);k.box(.040,.003,.20,[x+.01,.158,-1.16],.001,[-.05,0,0]);k.on(abs(x)<.2?'inblack':'inchrome').box(.044,.014,.060,[x+.02,.164,-1.05],.004,[-.05,0,0])}
}
function trims(k){
 const f=k.far
 if(!f)k.both(()=>{ // Visors, grab rail over the door, shoulder belts.
  k.on('leather').at([.36,1.002,.165],[-.10,0,0],()=>pillow(k,.42,.018,.120,1,{r:.008}));k.on('inchrome').tube(bend([[.60,1.010,.235],[.60,.995,.222],[.17,.995,.222]],.01),.004,6)
  k.on('inblack').tube(bend([[.700,1.018,-.02],[.690,.985,-.03],[.690,.985,-.19],[.700,1.018,-.20]],.02),.009,8);for(const z of [-.02,-.20])k.on('inchrome').box(.03,.006,.03,[.700,1.018,z],.002)
  const X=y=>leanX(max(y,.40))-.066,S=[.93,.75,.58,.40,.10];k.on('belt');for(let i=0;i<4;i++){const a=S[i],b=S[i+1];k.quad([X(a),a,-.609],[X(b),b,-.609],[X(b),b,-.567],[X(a),a,-.567])}k.on('inblack').box(.024,.05,.06,[X(.945),.945,-.588],.005);k.on('inchrome').box(.008,.030,.050,[X(.2)-.002,.20,-.588],.002);k.on('inblack').box(.030,.10,.075,[X(0)+.002,.06,-.588],.008)
 })
 // Mirror and dome lamps.
 k.on('inblack').tube(bend([[0,1.055,.165],[0,.985,.150],[0,.960,.130]],.02),.006,6);k.at([0,.940,.118],[.12,PI-.0,0],()=>{k.on('inblack').panel(rect(-.105,-.026,.105,.026,.018,4),[],(u,v)=>[u,v,0],{deep:.022,r:.006});k.on('inmirror').plate(rect(-.098,-.020,.098,.020,.014,4),[],{deep:.001,r:0,at:[0,0,.0012]});k.on('inblack').panel(rect(-.105,-.026,.105,.026,.018,4),[],(u,v)=>[u,v,-.022],{deep:.001,r:0,flip:true})})
 for(const z of [-.66,-1.42])k.at([0,1.072,z],[PI,0,0],()=>{k.on('inchrome').lathe([[.070,0],[.069,.012],[.060,.016],[.054,.012]],f?10:28);k.on('dome').lathe([[.055,.010],[.046,.022],[.026,.030],[0,.033]],f?8:24)})
}
/** What always lies in the bay: a small crate, a coil of rope, a duffel, a hatchet, rings to tie them to. */
function bay(k){
 const f=k.far,Y=BAY+.004
 crate(k,[-.30,Y,-1.60],.34,.235,.30,1);k.at([-.27,Y+.235+.068,-1.62],[0,.25,0],()=>sack(k,'incanvas',[0,0,0],[.40,.135,.19],[-.10,.10]));if(f)return
 for(let i=0;i<3;i++)k.on('rope').tube(Array.from({length:22},(_,j)=>{const a=j/22*2*PI,r=.105-i*.006+.004*sin(a*3+i);return [.17+cos(a)*r,Y+.011+i*.018,-1.74+sin(a)*r]}),.0105,6,{closed:true});k.tube(spline([[.17,Y+.02,-1.64],[.12,Y+.06,-1.72],[.18,Y+.062,-1.80],[.24,Y+.02,-1.85]],5),.0095,6)
 k.on('inwood').tube([[.02,Y+.018,-1.50],[.42,Y+.018,-1.58]],t=>.012+.003*sin(t*9),8);k.on('inchrome').at([.42,Y+.016,-1.58],[0,.2,0],()=>k.box(.045,.022,.13,[0,0,-.02],.005))
 for(const x of [-.62,.62])for(const z of [-1.44,-1.87]){k.on('inchrome').box(.045,.006,.035,[x*.75,Y+.001,z],.002);k.tube(Array.from({length:12},(_,i)=>[x*.75+cos(i/12*2*PI)*.017,Y+.007+(z<-1.6?.004:.006),z+sin(i/12*2*PI)*.017]),.0032,6,{closed:true})}
}
export function inside(k){dash(k);helm(k);levers(k);for(const s of [1,-1])seat(k,s*.36,-.36);bench(k);shells(k);cards(k);trims(k);bay(k)}
