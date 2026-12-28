// The cabin: dash, wheel, levers, seats, door cards, roof lining, load bay. The driver sits at +X and looks along +Z.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from './kit.mjs'
import {cabin,screen,hatch,rearZ,leanX,flank,DOOR,SIDE,BACKGLASS,FRONTGLASS,SCREEN,BELT,BACK,crate,sack,text,TILT} from './body.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
/** The steering wheel: its middle and the way it leans. */
export const WHEEL=[.36,.365,.130],LEAN=.45
const FLOOR=-.245,BAY=-.100,HIDE=0x805a3c,HIDE2=0x553828,BOX=[0x86623e,0x7a5836,0x907049,0x6f5032]
/** Where the dash's face stands: from here x runs to the passenger, y up, z to the driver. */
export const DASH=[0,.308,.300],DIAL={speed:[-.440,-.020,.067],revs:[-.284,-.020,.060],fuel:[-.139,.050,.0235],heat:[-.084,.050,.0235]}
export const PEDAL={clutch:.475,brake:.365,gas:.255},COMPASS=[0,.497,.385],STICK={gear:[0,-.075,.02],transfer:[.105,-.085,-.09]}

/** A cushion: w wide, h thick, d long, its top sewn into n pipes along its length. */
export function pillow(k,w,h,d,n,{r=.035,pipe=.010}={}){
 const f=k.far,ends=f?[0,.5,1]:[0,.18,.42,.7,1],m=f?1:4,secs=[],top=[]
 for(let i=0;i<=n*m;i++){const t=i/(n*m),c=abs(sin(t*n*PI));top.push([lerp(-w/2+r,w/2-r,t),n>1?-pipe*(1-c**.55):0])}
 const at=(z,q)=>{const R=r-q,ring=[];for(const [x,y] of top)ring.push([x*(1-q/w*1.2),h-q+y*(q<r*.7?1:.3),z]);const corner=(sx,sy,a0,cy)=>{for(let i=1;i<=(f?1:3);i++){const a=a0-i/(f?1:3)*Q;ring.push([sx*(w/2-r)+cos(a)*(r-q*.8),cy+sin(a)*(r-q*.8),z])}}
  corner(1,1,Q,h-r);corner(1,-1,0,r*.6);corner(-1,-1,-Q,r*.6);corner(-1,1,-PI,h-r);return ring}
 for(const e of ends)secs.push(at(-d/2+r*e,r*(1-Math.sqrt(1-(1-e)**2))));for(const e of [...ends].reverse())secs.push(at(d/2-r*e,r*(1-Math.sqrt(1-(1-e)**2))));k.loft(secs,{caps:true,flip:true})
}
/** A sewn cushion lying flat, its top looking up: w wide, h thick, d long. `ins`: pleated fields [x0,x1,z0,z1,pipes]; `wide(z)`: how much of its width it
 *  has there; `arc(z)`: how far it bulges; `both`: the lower edge is as round as the upper one and has its own welt. */
function cushion(k,w,h,d,{r=.034,rc=.055,ins=[],pipe=.0075,sink=.004,crown=.010,wide=()=>1,arc=()=>0,both=false,welt=true}={}){
 const f=k.far,sq=q=>Math.sqrt(max(0,q)),set=(l,a)=>[...new Set(l.map(v=>+v.toFixed(5)))].filter(v=>abs(v)<=a+1e-6).sort((a,b)=>a-b)
 const T=(x,z)=>{let y=h-crown+crown*(1-min(1,abs(2*x/w))**3)*(1-min(1,abs(2*z/d))**3);for(const [a,b,c,e,n] of ins){const m=smooth(0,.011,min(x-a,b-x,z-c,e-z));if(m>0)y+=m*(-sink+pipe*abs(sin((x-a)/(b-a)*n*PI))**.6)-.0035*max(0,1-abs(min(x-a,b-x,z-c,e-z)-.004)/.006)}return y}
 const X=set([-w/2+r,-w*.36,-w*.2,0,w*.2,w*.36,w/2-r,...(f?[]:ins.flatMap(([a,b,,,n])=>[a,a+.011,b-.011,b,...Array.from({length:n*4+1},(_,i)=>lerp(a,b,i/n/4))]))],w/2-r)
 const E=(f?[0,.4,1]:[0,.10,.28,.55,.8,1]).map(e=>e*max(r,rc)),Z=set([...E.flatMap(e=>[-d/2+e,d/2-e]),-d*.2,0,d*.2,...(f?[]:ins.flatMap(([,,c,e])=>[c,c+.011,e-.011,e]))],d/2),rb=both?r:.016,H=h-crown
 k.loft(Z.map(z=>{const q=d/2-abs(z),down=q<r?r-sq(r*r-(r-q)**2):0,inn=q<rc?rc-sq(rc*rc-(rc-q)**2):0,W=wide(z),s=(w/2-r-inn)/(w/2-r),low=both?down:min(down,rb),o=[]
  const put=(x,y)=>o.push([x*W,y+arc(z),z])
  for(const x of X)put(x*s,T(x,z)-down)
  const n=f?1:4,ex=w/2-r-inn,rr=r;for(let i=1;i<=n;i++){const a=Q-i/n*Q;put(ex+cos(a)*rr,H-down-r+sin(a)*r)}
  for(let i=f?1:0;i<=n;i++){const a=-i/n*Q;put(w/2-inn-rb+cos(a)*rb,rb+low+sin(a)*rb)}for(let i=0;i<=(f?0:n);i++){const a=-Q-i/n*Q;put(-(w/2-inn-rb)+cos(a)*rb,rb+low+sin(a)*rb)}
  for(let i=0;i<n;i++){const a=PI-i/n*Q;put(-ex+cos(a)*rr,H-down-r+sin(a)*r)}
  return o}),{caps:true,flip:true})
 if(f||!welt)return
 const loop=(q,y)=>grow(rect(-w/2,-d/2,w/2,d/2,rc,5),-q).flatMap((p,i,l)=>{const n=l[(i+1)%l.length],m=max(1,Math.round(hypot(n[0]-p[0],n[1]-p[1])/.12));return Array.from({length:m},(_,j)=>[lerp(p[0],n[0],j/m),lerp(p[1],n[1],j/m)])}).map(([x,z])=>[x*wide(z),y+arc(z),z])
 k.faint(()=>{k.on('leather2',HIDE2).tube(loop(r*.29,H-r*.29),.0033,5,{closed:true});if(both)k.tube(loop(r*.29,r*.29),.0033,5,{closed:true})})
}
function seat(k,x,z){
 const f=k.far
 k.on('iron');k.box(.40,.05,.40,[x,-.055,z],.008);if(!f)for(const s of [-1,1]){k.box(.030,.030,.52,[x+s*.17,-.225,z-.02],.004);for(const q of [-.17,.17])k.tube(bend([[x+s*.17,-.215,z+q*1.2],[x+s*.17,-.13,z+q],[x+s*.15,-.05,z+q]],.03),.012,7)}
 k.on('leather',HIDE).at([x,-.040,z+.005],[-.07,0,0],()=>cushion(k,.51,.165,.52,{r:.042,rc:.085,crown:.016,ins:[[-.150,.150,-.27,.150,7]],arc:q=>.012*smooth(.05,.22,q)}))
 k.at([x,.105,z-.245],[Q-.20,0,0],()=>{
  const wide=q=>lerp(.80,1,smooth(-.62,-.22,q-.285)),arc=q=>.016*cos((q-.10)/.30*Q)+.010*smooth(-.12,-.30,q)
  k.on('leather',HIDE).at([0,-.075,-.285],[0,0,0],()=>cushion(k,.50,.135,.62,{r:.040,rc:.075,crown:.012,both:true,wide,arc,ins:[[-.140,.140,-.205,.32,7]]}))
  k.on('leather',HIDE).at([0,-.052,-.672],[0,0,0],()=>cushion(k,.275,.100,.170,{r:.040,rc:.052,crown:.008,both:true}));if(f)return;k.on('inchrome');for(const s of [-.07,.07])k.rod([s,.002,-.56],[s,.002,-.62],.0065,8)
  // Its back: a stitched panel with a pocket, and the lever that lays it down.
  k.faint(()=>{const b=q=>-.075+arc(q+.285)-.0005;k.on('leather2',HIDE2).loft([-.46,-.40,-.30,-.20,-.10].map(q=>[[-.165,q],[.165,q]].map(([a,c])=>[a*wide(c+.285),b(c)-(q>-.40?.006:.001),c])),{closed:false,flip:true});k.on('leather2',HIDE2).tube(bend([[-.150,b(-.40)-.006,-.40],[0,b(-.40)-.012,-.385],[.150,b(-.40)-.006,-.40]],.05),.0045,6)})
 })
 if(f)return
 const o=Math.sign(x);k.on('inblack').box(.03,.10,.022,[x-o*.275,.10,z-.20],.005,[0,0,o*.18]);k.on('red').box(.014,.004,.012,[x-o*.284,.151,z-.20],.001);k.on('inchrome').box(.010,.022,.022,[x+o*.262,.045,z-.225],.003);k.tube([[x+o*.268,.045,z-.225],[x+o*.272,.085,z-.170]],.006,7)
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
 // Padded top: rolls over towards the driver; lower and thicker over the dials, a step up beside them.
 const P=[[.522,.470],[.46,.474],[.38,.474],[.31,.467],[.276,.454],[.262,.435],[.262,.418],[.270,.404],[.290,.398],[.305,.398]],U=f?[-.79,.12,.20,.79]:[-.79,-.60,-.40,-.20,0,.10,.125,.15,.175,.20,.225,.40,.60,.79]
 k.on('pad').loft(U.map(x=>{const s=smooth(.115,.21,x);return P.map(([z,y],i)=>[x,y-(i>4?.012*s*min(1,(i-4)/2):0),z-(i>3&&i<8?.008*s:0)])}),{closed:false,flip:true});for(const s of [-1,1])k.quad([s*.79,.40,.268],[s*.79,.40,.52],[s*.79,.474,.52],[s*.79,.462,.30])
 if(!f){k.on('inblack');for(const x of [-.42,.42])for(let i=0;i<9;i++)k.box(.034,.004,.012,[x+(i-4)*.040,.4755,.470],.0015);for(const [x,d] of [[.70,.012],[.235,.012],[-.70,0]])k.at([x,.425-(d?.014:0),.2605-d],[-Q-.10,0,0],()=>{k.on('inblack').lathe([[.016,-.004],[.016,.002],[.012,.0035],[.0105,.0015],[0,.0015]],18);k.on('inchrome').lathe([[.0065,.0015],[.0055,.0035],[0,.004]],10)})}
 inDash(k,()=>{
  const slots=f?[]:Array.from({length:9},(_,i)=>rect(.252,-.066+i*.0146,.332,-.0575+i*.0146,.0035,2)),holes=f?[]:[rect(-.098,-.074,.098,-.020,.004,2)]
  k.on('incream').panel(rect(-.785,-.112,.785,.102,.006,2),holes,(u,v)=>[u,v,0],{deep:.03,r:.004,raw:p=>abs(p[0])>.784});k.loft([-.785,-.2,.2,.785].map(u=>[[-.112,0],[-.122,-.003],[-.128,-.012],[-.130,-.028],[-.130,-.09]].map(([y,z])=>[u,y,z])),{closed:false,flip:true})
  k.faint(()=>{for(const s of slots){k.on('inblack').plate(s,[],{deep:.0006,r:0,at:[0,0,.0007]});k.on('incream').box(.078,.0016,.0020,[.292,s[0][1]+.0004,.0008],.0005)}})
  // The two big dials, each in its own round of the metal; two small ones beside them.
  gauge(k,'speed',DIAL.speed,[8,4],[0,20,40,60,80,100,120,140,160].map((v,i)=>[i/8,''+v]),[-2.3,2.3],-2.3);gauge(k,'revs',DIAL.revs,[5,4],[0,1,2,3,4,5].map(v=>[v/5,''+v]),[-2,2],-2);gauge(k,'fuel',DIAL.fuel,[4,2],[[0,'E'],[1,'F']],[-1.1,1.1],-1.1);gauge(k,'heat',DIAL.heat,[4,2],[[0,'C'],[1,'H']],[-1.1,1.1],-1.1)
  if(f)return
  k.at([0,0,.0018],[0,0,0],()=>{k.on('mark');words(k,'km/h',-.44,-.046,.0085);words(k,'x1000',-.284,-.044,.0055)});k.faint(()=>{k.on('incream');for(const b of ['speed','revs']){const [x,y,q]=DIAL[b];k.at([x,y,0],[Q,0,0],()=>k.lathe([[q*1.30,-.001],[q*1.27,.0025],[q*1.13,.0035]],40))}})
  // Three switches, and lower down choke, light switch and washer.
  for(const x of [-.030,.020,.070]){k.on('inchrome').at([x,.050,0],[Q,0,0],()=>k.lathe([[.0205,-.002],[.020,.004],[.0165,.0065],[.0150,.005]],24));k.on('inblack').at([x,.050,.004],[Q,0,0],()=>k.lathe([[.0152,0],[.0148,.012],[.0125,.0155],[0,.0160]],18));k.on('mark').box(.0016,.010,.0008,[x,.055,.0202],.0002)}
  for(const [i,x] of [-.030,.020,.070].entries())k.at([x,.020,.0008],[0,0,0],()=>{k.on('ink');stroke(k,[[-.012,0],[.012,0]],.0012);if(i!==1)stroke(k,[[0,-.004],[0,.004]],.0012)})
  knob(k,-.196,-.072,.0085,'red');k.on('inchrome').at([-.155,-.050,0],[Q,0,0],()=>k.lathe([[.0225,-.002],[.022,.003],[.018,.004]],24));k.on('inblack').at([-.155,-.050,.002],[Q,0,0],()=>k.lathe([[.0175,0],[.0168,.016],[.014,.019],[0,.0195]],20));k.box(.006,.032,.012,[-.155,-.050,.024],.002);knob(k,-.120,-.054,.0085)
  k.on('inchrome').at([-.200,.004,0],[Q,0,0],()=>k.lathe([[.0135,0],[.0125,.004],[.008,.005],[0,.005]],16));k.box(.003,.022,.010,[-.200,.004,.013],.001);k.on('inchrome').tube(Array.from({length:12},(_,i)=>[-.200+cos(i/12*2*PI)*.009,-.016+sin(i/12*2*PI)*.009,.018]),.0012,5,{closed:true});k.on('strap').box(.012,.026,.004,[-.200,-.037,.017],.002)
  // Radio: black face, dial glass, a row of keys, two knobs.
  k.at([0,-.047,0],[0,0,0],()=>{k.on('inblack').box(.196,.054,.03,[0,0,-.013],.003);k.on('inchrome').bead(rect(-.099,-.028,.099,.028,.004,2),(u,v)=>[u,v,0],[[-.001,0],[-.0005,.0045],[.0025,.0045],[.0035,.002]]);k.on('smoke').box(.108,.020,.004,[0,.010,.0025],.001);k.at([0,.010,.0052],[0,0,0],()=>{k.on('mark');for(let i=0;i<21;i++)stroke(k,[[-.045+i*.0045,-.0075],[-.045+i*.0045,i%5?-.0045:-.0018]],.0008);['6','8','10','12','16'].forEach((s,i)=>words(k,s,-.040+i*.020,.0035,.0055));k.on('needle');stroke(k,[[.013,-.008],[.013,.008]],.0014)})
   for(let i=0;i<6;i++)k.on('inchrome').box(.0145,.007,.010,[-.045+i*.018,-.0115,.003],.0015);for(const s of [-1,1])knob(k,s*.077,0,.0125)})
  // Ash tray with its little catch, bars of the fresh air, warning lamps, the maker's plate.
  k.on('incream').panel(rect(.133,-.066,.210,.024,.007,3),[],(u,v)=>[u,v,.0045],{deep:.008,r:.002});k.on('inblack').bead(rect(.133,-.066,.210,.024,.007,3),(u,v)=>[u,v,.0004],[[0,0],[.0006,.0008],[.0025,.0008],[.0032,0]]);k.on('inchrome').box(.020,.006,.006,[.1715,.013,.007],.002)
  for(const [x,c] of [[.150,'amber'],[.193,'red']])k.at([x,.062,0],[Q,0,0],()=>{k.on('inchrome').lathe([[.0070,0],[.0065,.003],[.005,.003]],14);k.on(c).lathe([[.005,.001],[.004,.0042],[0,.005]],10)})
  // Glovebox: two straps with buckles, a grip between them, lock; name over it.
  k.on('incream').panel(rect(.378,-.074,.722,.058,.016,4),[],(u,v)=>[u,v,.008],{deep:.010,r:.004});k.on('inblack').bead(rect(.378,-.074,.722,.058,.016,3),(u,v)=>[u,v,.0005],[[.0,0],[.001,.001],[.004,.001],[.005,0]])
  for(const x of [.468,.636]){k.on('leather2',0x5a3323).box(.026,.128,.004,[x,.004,.0112],.0015);k.box(.0275,.012,.0075,[x,-.028,.0130],.002);k.on('seam',0x9a6a45);for(const s of [-1,1])stroke2(k,x+s*.0095,-.055,.062,.0134);k.on('inchrome').at([x,.057,.013],[Q,0,0],()=>k.lathe([[.005,0],[.004,.002],[0,.0026]],10));k.panel(rect(x-.018,-.060,x+.018,-.032,.004,2),[rect(x-.0125,-.0545,x+.0125,-.0375,.002,1)],(u,v)=>[u,v,.0165],{deep:.003,r:.001});k.box(.003,.020,.003,[x,-.0465,.0170],.001)}
  k.on('inblack').tube(bend([[.492,-.030,.009],[.492,-.030,.024],[.612,-.030,.024],[.612,-.030,.009]],.010),.0066,8);k.on('inchrome').at([.552,.022,.008],[Q,0,0],()=>k.lathe([[.011,0],[.010,.004],[.007,.005],[.006,.0035],[0,.0035]],18));k.on('inblack').box(.0016,.007,.001,[.552,.022,.0118],.0003)
  text(k,'WILDTER',[.552,.080,.0022],.013,.0185,'inchrome',.0016);for(const x of [-.765,.765])for(const y of [-.09,.08])k.on('inchrome').at([x,y,0],[Q,0,0],()=>k.lathe([[.0045,0],[.0035,.0018],[0,.002]],8))
 })
 // Its ends, seen when a door stands open.
 k.both(()=>k.on('pad').panel([[.290,.188],[.330,.170],[.440,.170],[.585,.30],[.560,.452],[.522,.470],[.38,.474],[.31,.467],[.276,.454],[.262,.435],[.256,.418],[.264,.398],[.296,.392]].reverse(),[],(u,v)=>[.7895,v,u],{r:.004,deep:.02}))
 if(!f){k.on('inblack').box(.13,.045,.10,[-.60,.150,.33],.006);for(let i=0;i<4;i++)k.box(.112,.004,.006,[-.60,.136+i*.010,.279],.001)}
 // Compass: a glass ball on a broad black foot on the pad.
 k.on('inblack').lathe([[.056,-.004],[.055,.004],[.047,.010],[.040,.012],[.038,.020],[.034,.0215]],28,[COMPASS[0],.473,COMPASS[2]]);k.on('inchrome').lathe([[.0405,.0125],[.0400,.0205],[.0370,.0225],[.0352,.0215]],28,[COMPASS[0],.473,COMPASS[2]])
 k.at(COMPASS,[0,0,0],()=>k.bone('compass',()=>{k.on('dial').lathe([[0,-.0335],[.016,-.0295],[.0285,-.0175],[.0335,0],[.0285,.0175],[.016,.0295],[0,.0335]],20);if(!f)for(let i=0;i<24;i++){const a=i/24*2*PI,q=.0325;k.on(i===0?'needle':'mark').box(i%6?.0013:.0034,i%6?.005:.012,.0012,[sin(a)*q,i%6?.007:.010,cos(a)*q],.0002,[-.28*cos(a),a,0])}}))
}
function stroke2(k,x,y0,y1,z){for(let i=0;i<14;i++)k.box(.0016,.0055,.001,[x,lerp(y0,y1,(i+.5)/14),z],.0003)}
function helm(k){
 const f=k.far
 k.bone('steering',()=>k.at(WHEEL,[-LEAN,PI,0],()=>{
  const R=.178,n=f?16:48;k.on('walnut',0x54321f).tube(Array.from({length:n},(_,i)=>[cos(i/n*2*PI)*R,sin(i/n*2*PI)*R,0]),.0122,f?5:10,{closed:true})
  if(!f)for(let i=0;i<20;i++){const a=(i+.5)/20*2*PI;k.on('walnut',0x4a2a18).at([cos(a)*(R-.0108),sin(a)*(R-.0108),-.004],[0,0,a],()=>k.box(.006,.012,.010,[0,0,0],.003))}
  for(const a of [.27,PI-.27,-Q])k.at([0,0,0],[0,0,a],()=>{const slot=round([[.066,-.0050],[.138,-.0088],[.146,0],[.138,.0088],[.066,.0050]],.003,2);k.on('alloy',0xb4b7b6).panel([[.030,-.019],[.090,-.0165],[.168,-.0200],[.168,.0200],[.090,.0165],[.030,.019]],f?[]:[slot],(u,v)=>[u,v,-.026+.024*smooth(.03,.17,u)],{du:[.06,.09,.12,.15],deep:.005,r:.0015,back:true});if(!f){k.on('walnut',0x3c2115).at([.1745,0,0],[0,0,0],()=>k.lathe([[.0128,-.034],[.0136,-.030],[.0136,.030],[.0128,.034]],10))}})
  k.on('inblack').at([0,0,-.030],[Q,0,0],()=>k.lathe([[.030,-.05],[.034,-.02],[.044,-.004],[.045,.010],[.040,.017],[.030,.0195],[0,.0205]],28));if(f)return
  k.on('inchrome').at([0,0,-.030],[Q,0,0],()=>{k.lathe([[.0445,.012],[.0425,.0175],[.039,.0195],[.036,.0194],[.035,.0186]],32)});k.on('smoke').at([0,0,-.030],[Q,0,0],()=>k.lathe([[.0345,.0196],[.030,.0206],[0,.0212]],24));text(k,'WILDTER',[0,0,-.0083],.0085,.0082,'inchrome',.0012);k.on('inchrome');for(const s of [-1,1])k.box(.040,.0012,.0010,[0,s*.0085,-.0088],.0003)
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
  const [x,y,z]=STICK[b],big=b==='gear'
  // The long one stands in a round bellows, the short one in a slot of a plate.
  k.on('inblack');if(big){const l=[[.083,-.006],[.083,.004]];for(let i=0;i<(f?2:5);i++){const t=i/(f?2:5),R=lerp(.076,.034,t),y0=.004+t*.082,H=.082/(f?2:5);l.push([R,y0+H*.12],[R*.985,y0+H*.55],[R*.84,y0+H*.80])}l.push([.022,.090],[.014,.104],[.008,.106]);k.at([x,y-.004,z],[0,0,0],()=>k.lathe(l,f?10:26))}
  else{k.box(.078,.012,.150,[x,y,z],.004);k.box(.062,.030,.118,[x,y+.012,z],.012);if(!f){k.on('iron').box(.016,.004,.090,[x,y+.028,z],.001);for(const a of [-1,1])for(const c of [-1,1])k.on('inchrome').lathe([[.0045,0],[.004,.003],[0,.0035]],6,[x+a*.031,y+.006,z+c*.066])}}
  k.bone(b,()=>{k.on('iron',0x5a5c5c).tube(bend([[x,y+.02,z],[x,y+h*.55,z+lean*.25],[x,y+h,z+lean]],.08),big?q=>.0105-.003*q:.0078,8);k.on(big?'inblack':'walnut',big?0x2a2522:0x3f281b).at([x,y+h,z+lean],[lean*.6,0,0],()=>k.lathe([[.010,-.020],[.0125,-.012],[.0225,.000],[.0265,.011],[.0265,.021],[.022,.031],[.012,.0365],[0,.038]],20))
   if(!f)k.at([x,y+h+.0385,z+lean],[-Q+lean*.6,PI,0],()=>{k.on('mark');for(const q of big?[-.007,0,.007]:[0])stroke(k,[[q,-.007],[q,.007]],.0011);stroke(k,[[-.007,0],[.007,0]],.0011)})})
 }
 // Box between the seats with a leather lid to rest an arm on.
 k.on('inblack').box(.205,.190,.36,[0,-.035,-.455],.012);k.on('leather',HIDE).at([0,.050,-.450],[0,0,0],()=>cushion(k,.215,.060,.385,{r:.026,rc:.040,crown:.010}))
 if(f)return
 k.on('inchrome').box(.030,.022,.006,[0,.040,-.272],.002)
 // The winch's little lever beside the tunnel, in its bracket.
 k.on('iron').box(.030,.050,.070,[-.112,-.085,-.055],.005);k.on('inchrome').tube([[-.112,-.070,-.050],[-.112,.030,-.075]],.0052,8);k.on('inblack').lathe([[.008,-.006],[.0125,.004],[.0125,.022],[.009,.029],[0,.030]],14,[-.112,.028,-.075]);for(const c of [-.028,.028])k.on('inchrome').at([-.128,-.085,-.055+c],[0,0,Q],()=>k.lathe([[.005,0],[.004,.003],[0,.0035]],6))
 // Hand brake under the dash, on the driver's inner side.
 k.on('iron').tube([[.17,.18,.33],[.17,.150,.235]],.007,7);k.on('inblack').tube(bend([[.17,.152,.240],[.17,.146,.215],[.17,.120,.205]],.015),.0105,8)
}
function shells(k){
 const f=k.far,lift=(m,d)=>(u,v)=>{const p=m(u,v);return [p[0]-d,p[1],p[2]]},END=BACK+.062,TRAY=0x37322d
 // Floor, tunnel, firewall.
 k.on('mat');const floor=(x0,x1,z0,z1,y,rib=true)=>{k.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]);if(!f&&rib)for(let x=x0+.03;x<x1-.02;x+=.034)k.box(.012,.005,z1-z0-.04,[x,y+.002,(z0+z1)/2],.0018)}
 k.both(()=>{floor(.165,.80,-.96,.42,FLOOR);k.quad([.10,FLOOR,.42],[.10,-.06,.605],[.80,-.06,.605],[.80,FLOOR,.42]);if(!f)for(let i=0;i<6;i++)k.box(.40,.005,.010,[.42,FLOOR+.004+i*.028,.427+i*.028],.0018,[-.785,0,0])})
 k.quad([-.80,FLOOR,-.96],[.80,FLOOR,-.96],[.80,BAY,-.985],[-.80,BAY,-.985])
 // The bay's rubber mat: broad ribs with round ends, a plain border, a lip at the gate.
 k.on('mat',TRAY);k.quad([-.80,BAY,END],[-.80,BAY,-.985],[.80,BAY,-.985],[.80,BAY,END]);if(!f)for(let i=0;i<25;i++){const x=(i-12)*.0565,o=abs(x)>.47?.0:1;k.loft([[0,.010],[.0065,.006],[.0065,-.006],[0,-.010]].map(([y,q])=>grow(rect(x-.0175,END+.085,x+.0175,o?-1.02:-1.76,.016,2),q-.010).map(([a,z])=>[a,BAY+y,z])),{closed:true,flip:false});k.plate(rect(x-.0135,-(o?-1.02:-1.76)+.004,x+.0135,-(END+.085)-.004,.0125,2),[],{deep:.0005,r:0,at:[0,BAY+.0066,0],rot:[-Q,0,0]})}
 k.on('inpaint').quad([.80,-.262,BACK+.050],[-.80,-.262,BACK+.050],[-.80,BAY,BACK+.050],[.80,BAY,BACK+.050]);k.on('mat',TRAY);if(!f)k.box(1.46,.010,.030,[0,BAY+.003,END+.018],.004)
 k.on('mat').loft([[-.96,-.13],[-.5,-.125],[.0,-.105],[.30,-.085],[.605,-.04]].map(([z,y])=>[[.19,FLOOR],[.150,y-.03],[.125,y-.006],[.09,y],[-.09,y],[-.125,y-.006],[-.150,y-.03],[-.19,FLOOR]].map(([x,q])=>[x,q,z])),{closed:false})
 k.on('inblack').quad([-.80,-.30,.604],[-.80,.42,.604],[.80,.42,.604],[.80,-.30,.604]);k.quad([-.79,.42,.604],[-.79,.44,.50],[.79,.44,.50],[.79,.42,.604]);k.quad([-.79,.155,.345],[-.79,.30,.604],[.79,.30,.604],[.79,.155,.345])
 // Roof lining with its bows, on the inside of the roof; the rail it ends in, over the doors and the long windows.
 const vault=(u,z)=>1.020+.052*(1-abs(u/.775)**4)*(1-abs((z+.82)/1.12)**8)
 k.on('liner').grid(f?4:14,f?4:20,(a,b)=>{const u=lerp(-.775,.775,a),v=lerp(-1.952,.275,b);return [u,vault(u,v)+.002,v]},{flip:false})
 if(!f)for(const z of [-.12,-.48,-.86,-1.24,-1.60])k.on('incream').loft([[-.026,.004],[-.022,-.006],[-.014,-.011],[.014,-.011],[.022,-.006],[.026,.004]].map(([d,h])=>Array.from({length:13},(_,i)=>{const u=lerp(-.765,.765,i/12);return [u,vault(u,z)+h,z+d]})),{closed:false})
 k.both(()=>{k.on('incream').loft((f?[-1.92,.25]:[-1.92,-1.3,-.66,-.52,-.1,.18,.25]).map(z=>[[.690,1.046],[.712,1.028],[.722,1.012],[.730,.999],[.744,.993],[.772,.995]].map(([x,y])=>[x,y,z])),{closed:false});if(!f)for(const z of [.15,-.30,-.72,-1.05,-1.40,-1.78])k.on('inchrome').at([.7265,1.006,z],[0,0,2.6],()=>k.lathe([[.0055,0],[.0045,.002],[0,.0025]],8))})
 // Screen frame, corners, long side windows, back.
 k.on('inpaint').panel([[-.82,-.03],[.82,-.03],[.775,SCREEN+.02],[-.775,SCREEN+.02]],[round(FRONTGLASS,0,f?1:4)],(u,v)=>add(screen(u,v),[0,-.012,-.032]),{r:.004,deep:.02,flip:true})
 k.both(()=>{
  k.on('incream').panel([[-.535,BELT+.01],[-.535,1.035],[-1.915,1.035],[-1.955,BELT+.01]],[round(SIDE,0,f?1:4)],lift(cabin,.034),{dv:[.6,.75,.9],r:.004,deep:.02})
  k.on('inpaint').panel([[.40,.45],[.485,.47],[.24,1.035],[.15,1.035]],[],lift(cabin,.052),{r:0,deep:.01});const post=(u,v)=>[leanX(max(v,.40))-.058,v,u];k.on('incream').panel([[-.655,.452],[-.520,.452],[-.520,1.035],[-.655,1.035]],[],post,{dv:[.5,.6,.75,.9],r:.004,deep:.05});k.on('inpaint').panel([[-.655,-.24],[-.520,-.24],[-.520,.448],[-.655,.448]],[],post,{dv:[.4],r:.004,deep:.05})
  // Wheel tub: a rounded box of pressed steel with two beads round it.
  const A=round([[-.70,FLOOR],[-.985,.168,.12],[-1.485,.168,.12],[-1.80,BAY-.02]],0,f?1:6);k.on('inpaint').loft((f?[[.80,0],[.50,0]]:[[.80,0],[.742,0],[.736,.0055],[.724,.0055],[.718,0],[.622,0],[.616,.0055],[.604,.0055],[.598,0],[.545,0],[.530,-.0025],[.516,-.011],[.506,-.025],[.502,-.044]]).map(([x,o])=>grow(A,o,true).map(([z,y])=>[x,y,z])),{closed:false,flip:false});k.panel([...grow(A,-.044,true),[-1.75,BAY-.05],[-.72,FLOOR-.02]],[],(u,v)=>[.502,v,u],{r:0,deep:0})
  // Side of the body: two pressed rails along it, posts, and the sill of the hardtop with its screws on top.
  const rail=(v,c)=>smooth(c-.030,c-.018,v)*smooth(c+.030,c+.018,v),wall=(u,v)=>[.796-.014*max(rail(v,.375),rail(v,.235)*(u<-.62&&u>-1.90?1:0)),v,u]
  k.on('inpaint').panel([[-.55,-.25],[-.55,.468],[END,.468],[END,-.25]],[],wall,{du:f?[]:[-.60,-.64,-1.88,-1.92],dv:f?[]:[.205,.217,.253,.265,.345,.357,.393,.405],r:0,deep:0});k.quad([.80,-.25,.61],[.80,.46,.61],[.80,.46,.26],[.80,-.25,.26])
  k.quad([.80,-.25,END],[.80,.47,END],[.722,.47,END],[.722,-.25,END]);k.quad([.7225,-.25,END],[.7225,.47,END],[.7225,.47,BACK],[.7225,-.25,BACK])
  k.on('incream').loft([-.658,-1.3,END+.004].map(z=>[[.806,.520],[.796,.492],[.780,.484],[.752,.482],[.744,.476],[.743,.458],[.750,.450],[.790,.448]].map(([x,y])=>[x,y,z])),{closed:false,flip:true})
  if(!f){for(const z of [-.74,-.98,-1.22,-1.46,-1.70,-1.90])k.on('inchrome').lathe([[.0075,0],[.006,.0025],[0,.0032]],10,[.765,.4825,z]);for(const z of [-.70,-1.845])k.on('inpaint').box(.022,.64,.045,[.790,.12,z],.006)}
  // What shows at the edges of the open door.
  for(let i=0;i<8;i++){const a=lerp(-.25,1.035,i/8),b=lerp(-.25,1.035,(i+1)/8),X=y=>y>.42?leanX(y)-.004:.868,I=y=>leanX(max(y,.40))-.060;k.on('inpaint').quad([I(a),a,-.530],[X(a),a,-.530],[X(b),b,-.530],[I(b),b,-.530])}k.quad([.868,-.25,.5085],[.73,-.25,.5085],[.73,.487,.5085],[.868,.487,.5085]);k.on('inpaint').quad([.73,-.236,.51],[.872,-.236,.51],[.872,-.236,-.53],[.73,-.236,-.53])
  if(f)return
  k.on('inchrome').box(.014,.010,1.02,[.80,-.234,-.01],.003)
  // Rubber round the door's opening.
  k.on('seal').tube([[.468,.470],[.448,.500],[.330,.752],[.212,.994],[.19,1.000],[-.510,1.000],[-.519,.985],[-.519,.70],[-.519,.44],[-.519,.38],[-.519,-.205],[-.510,-.216],[.495,-.216],[.505,-.205],[.505,.40],[.490,.445]].map(([z,y])=>[y>.42?leanX(y)-.024:.861,y,z]),.0082,6,{closed:true})
  // Net pocket between the post and the tub: slack, on a cord.
  const Z=[-.70,-1.015],Yn=[.175,.410],bag=(a,b)=>[.778-.020*sin(a*PI)*(1-b*.8)-.004,lerp(Yn[0],Yn[1],b)-.012*sin(a*PI)*b,lerp(Z[0],Z[1],a)];k.on('inblack');k.tube([0,.25,.5,.75,1].map(a=>bag(a,1)),.0055,6);k.tube([[0,1],[0,.5],[0,0],[.25,0],[.5,0],[.75,0],[1,0],[1,.5],[1,1]].map(([a,b])=>bag(a,b)),.0040,6)
  for(const s of [1,-1])for(let i=-6;i<9;i++){const p=[];for(let j=0;j<=3;j++){const b=j/3,a=(i+(s>0?b:1-b)*7)/9;if(a>=-.001&&a<=1.001)p.push(bag(clamp(a,0,1),b))}if(p.length>1)k.tube(p,.0015,3)}
  // Handle over the window; the belt of the back seat, from the corner down to the bench.
  k.on('inblack').tube(bend([[.722,1.004,-.90],[.700,.972,-.92],[.700,.972,-1.12],[.722,1.004,-1.14]],.022),.009,8);for(const z of [-.90,-1.14])k.box(.022,.012,.034,[.719,1.002,z],.003)
  k.on('belt');{const p=[[.716,.905,-1.840],[.690,.74,-1.72],[.610,.40,-1.53],[.505,.165,-1.345]];for(let i=0;i<3;i++){const [a,b]=[p[i],p[i+1]];for(const e of [1,-1]){const q=[[a[0],a[1],a[2]-.020],[b[0],b[1],b[2]-.020],[b[0],b[1],b[2]+.020],[a[0],a[1],a[2]+.020]];k.quad(...(e>0?q:q.reverse()))}}}k.on('inblack').box(.024,.052,.058,[.722,.925,-1.842],.006)
 })
 // Behind: frame of the hatch, card of the gate.
 k.bone('hatch',()=>k.on('incream').panel([[-.735,BELT+.012],[.735,BELT+.012],[.705,1.018],[-.705,1.018]],[round(BACKGLASS,0,f?1:4)],(u,v)=>add(hatch(u,v),[0,0,.034]),{r:.004,deep:.02}))
 k.bone('gate',()=>{const z=BACK+.058,at=(u,v)=>[u,v,z],fields=[rect(-.655,.225,-.130,.405,.030,4),rect(-.085,.225,.405,.405,.030,4),rect(-.655,-.052,-.130,.180,.030,4),rect(-.085,-.052,.650,.180,.030,4)],hole=rect(.470,.262,.630,.385,.020,4)
  k.on('inpaint').panel([[-.720,-.100],[.720,-.100],[.720,BELT-.002],[-.720,BELT-.002]],f?[]:[...fields,hole],at,{r:.009,deep:.013,raw:()=>true});if(f)return
  for(const l of fields)k.plate(grow(l,.004),[],{deep:.001,r:0,at:[0,0,z-.0125]});k.on('inblack').plate(grow(hole,.004),[],{deep:.001,r:0,at:[0,0,z-.030]});k.on('inchrome').rod([.500,.320,z-.012],[.600,.320,z-.012],.006,8)
  k.on('inpaint').box(.030,.030,.006,[-.108,.200,z+.001],.003);k.on('inchrome');for(const [x,y] of [[-.690,.43],[-.690,-.07],[.690,.43],[.690,-.07],[-.108,.200],[0,-.078],[0,.435]])k.at([x,y,z],[Q,0,0],()=>k.lathe([[.0075,0],[.006,.003],[0,.0035]],10));k.on('inblack').box(.080,.085,.010,[-.665,.200,z+.004],.004)})
 if(f)return
 // Rubber round the back opening, a black tube along the end of the roof, the arm that stops the gate.
 k.on('seal').tube(bend([[-.716,.470,BACK+.052],[-.716,BAY+.006,BACK+.052],[.716,BAY+.006,BACK+.052],[.716,.470,BACK+.052]],.03),.009,7);k.on('inblack').tube(bend([[.742,.490,-1.900],[.706,.968,-1.880],[-.706,.968,-1.880],[-.742,.490,-1.900]],.05),.0105,8);for(const x of [-.58,.58]){k.on('incream').box(.090,.060,.020,[x,1.000,-1.878],.004);for(const q of [-.028,.028])k.on('inchrome').at([x+q,1.000,-1.868],[Q,0,0],()=>k.lathe([[.006,0],[.005,.002],[0,.0026]],8))}
 // Struts of the hatch.
 k.both(()=>{const a=[.735,.56,-1.80],b=[.700,.975,rearZ(.975)+.040];k.link('strut',a,b,()=>{k.on('inblack').rod(a,[lerp(a[0],b[0],.55),lerp(a[1],b[1],.55),lerp(a[2],b[2],.55)],.010,9);k.on('inchrome').rod([lerp(a[0],b[0],.5),lerp(a[1],b[1],.5),lerp(a[2],b[2],.5)],b,.0055,8)})})
}
/** The body's belly: what a wheel in the air, a jack or a lens near the ground sees. */
function belly(k){
 const f=k.far,END=BACK+.062,D=.012
 k.on('frame',0x34393a);k.both(()=>{
  const down=(x0,x1,z0,z1,y)=>k.quad([x1,y,z0],[x1,y,z1],[x0,y,z1],[x0,y,z0]);down(.19,.870,-.72,.42,FLOOR-D);down(.19,.505,-.97,-.72,FLOOR-D)
  k.quad([.80,FLOOR-D,.42],[.80,-.06-D,.605],[.10,-.06-D,.605],[.10,FLOOR-D,.42]);k.quad([0,FLOOR-D,-.97],[.505,FLOOR-D,-.97],[.505,BAY-D,-.995],[0,BAY-D,-.995].map(v=>v));down(0,.505,END,-.99,BAY-D);down(.505,.80,END,-1.79,BAY-D)
  // Wheel house: the tub from below, its inner wall.
  const A=round([[-.70,FLOOR-D],[-.985,.168-D,.12],[-1.485,.168-D,.12],[-1.80,BAY-D]],0,f?1:4);k.loft([.80,.507].map(x=>A.map(([z,y])=>[x,y,z])),{closed:false,flip:true});k.panel([...A,[-1.75,BAY-.05],[-.72,FLOOR-.02]],[],(u,v)=>[.507,v,u],{r:0,deep:0,flip:true})
  if(!f)for(const x of [.30,.62])k.box(.05,.018,1.02,[x,FLOOR-D-.006,-.20],.006)
  k.quad([.875,FLOOR-D,.42],[.875,FLOOR-D,.72],[.79,FLOOR-D,.72],[.79,FLOOR-D,.42]);k.quad([.875,FLOOR-D,.72],[.875,.30,.72],[.79,.30,.72],[.79,FLOOR-D,.72]);for(const q of [[[.80,.10,.606],[.80,FLOOR-D,.606],[.80,FLOOR-D,.42],[.80,.10,.42]]]){k.quad(...q);k.quad(...[...q].reverse())}
 })
 k.loft([[-.97,-.13],[-.5,-.125],[.0,-.105],[.30,-.085],[.605,-.04]].map(([z,y])=>[[.19,FLOOR-D],[.144,y-.034],[.120,y-.014],[-.120,y-.014],[-.144,y-.034],[-.19,FLOOR-D]].map(([x,q])=>[x,q,z])),{closed:false,flip:true})
}
function cards(k){
 const f=k.far
 k.both(()=>k.bone('doorL',()=>{
  const card=(u,v)=>[.806-.016*smooth(.28,.46,v),v,u]
  k.on('inpaint').panel(round([[.485,-.212],[.485,.447],[-.512,.447],[-.512,-.212]],.02,2),[],card,{dv:[.28,.34,.40],r:.004,deep:.05});k.panel([[.440,.447],[.415,.480],[.205,.985],[-.512,.985],[-.512,.447]],[round(DOOR.pane,0,f?1:4)],(u,v)=>{const p=cabin(u,v);return [p[0]-.034,v,u]},{dv:[.6,.75,.9],r:.004,deep:.03})
  // Leather card: a plain upper field, a pleated lower one, the welt between them.
  const out=(u,v,d)=>add(card(u,v),[-d,0,0]),P0=-.455,P1=.425,N=11,wave=(u,v)=>.002+.0085*abs(sin((u-P0)/(P1-P0)*N*PI))**.5*smooth(.082,.060,v)*smooth(-.172,-.150,v)
  k.on('leather',HIDE).panel(rect(-.485,-.190,.455,.402,.035,4),[],(u,v)=>out(u,v,.008),{dv:[.28,.34],r:.009,deep:.014});if(f)return
  k.grid(N*6,6,(a,b)=>{const u=lerp(P0,P1,a),v=[-.174,-.165,-.150,-.04,.060,.075,.086][Math.round(b*6)];return out(u,v,.008+wave(u,v)-(b===0||b===1?.003:0))},{flip:false})
  k.faint(()=>{k.on('leather2',HIDE2).bead(rect(-.472,-.177,.442,.389,.026,3),(u,v)=>out(u,v,.0082),[[-.0025,0],[-.0015,.003],[.0015,.003],[.0025,0]],{dv:[.28,.34]})})
  // Armrest: a thick roll that swells towards the hand, with the pull let into the card above it.
  const roll=(z,y,w,h)=>Array.from({length:14},(_,i)=>{const a=i/14*2*PI,c=cos(a),s=sin(a);return [.790-(c>0?c*w:c*.012),y+s*h*(s>0?1:.85),z]})
  k.on('leather',HIDE).loft([[-.425,.128,.018,.014],[-.418,.128,.040,.030],[-.390,.128,.052,.037],[-.25,.128,.056,.038],[-.08,.130,.062,.040],[.04,.137,.070,.043],[.085,.142,.069,.041],[.108,.145,.052,.031],[.115,.146,.026,.016]].map(q=>roll(...q)),{caps:true,flip:true})
  const hole=rect(-.105,.196,.090,.272,.034,5);k.on('leather2',HIDE2).plate(hole,[],{deep:.001,r:0,at:[.7925,0,0],rot:[0,-Q,0]});k.on('leather',HIDE).bead(rect(-.105,.196,.090,.272,.034,5),(u,v)=>out(u,v,.008),[[-.009,-.002],[-.006,.0085],[.001,.012],[.008,.0085],[.011,-.002]])
  // Window crank with its black knob; the lever that opens the door.
  k.at([.794,.300,.335],[0,0,Q],()=>{k.on('inchrome').lathe([[.030,0],[.029,.008],[.022,.014],[.014,.018],[0,.019]],20);k.on('alloy',0x8b8d8c).tube(bend([[0,.014,0],[.03,.024,.028],[.076,.030,.062]],.03),.0072,8);k.on('inblack').lathe([[.007,0],[.0125,.006],[.0135,.022],[.010,.034],[0,.036]],14,[.076,.026,.062])})
  k.at([.794,.335,-.02],[0,0,Q],()=>{k.on('inchrome').lathe([[.024,0],[.022,.006],[.0,.007]],16);k.tube(bend([[0,.010,0],[.0,.018,-.03],[0,.018,-.085]],.02),.0055,7)})
  // Strap that keeps the door from swinging too far; screws in the metal above the card.
  k.on('leather2',0x6b4128).tube(bend([[.800,.105,.470],[.752,.100,.505],[.748,.100,.545],[.760,.100,.565]],.03),.0045,5);k.box(.004,.030,.070,[.7735,.105,.478],.0015,[0,-.75,0]);for(const z of [-.36,.0,.36])k.on('inchrome').at([.7885,.424,z],[0,0,Q],()=>k.lathe([[.006,0],[.005,.002],[0,.0026]],8))
  k.on('inchrome').rod([.800,.450,-.44],[.800,.478,-.44],.005,8);k.on('inblack').lathe([[.004,0],[.008,.004],[.007,.018],[0,.020]],10,[.800,.474,-.44])
 }))
}
function bench(k){
 const f=k.far
 k.on('iron').box(.86,.05,.34,[0,-.075,-1.09],.008);if(!f)for(const x of [-.36,.36])for(const z of [-.94,-1.22]){k.box(.036,.12,.030,[x,z>-1?-.165:-.13,z],.004);k.box(.060,.008,.060,[x,z>-1?-.238:-.094,z],.002)}
 k.on('leather',HIDE).at([0,-.052,-1.080],[-.06,0,0],()=>cushion(k,.98,.175,.51,{r:.045,rc:.070,crown:.012,ins:[[-.385,-.085,-.27,.150,8],[.085,.385,-.27,.150,8]],arc:q=>.010*smooth(.03,.22,q)}))
 k.at([0,.105,-1.315],[Q-.16,0,0],()=>{
  k.on('leather',HIDE).at([0,-.075,-.240],[0,0,0],()=>cushion(k,.98,.130,.520,{r:.040,rc:.095,crown:.008,both:true,wide:q=>lerp(.955,1,smooth(-.26,-.02,q)),arc:q=>.012*cos((q-.06)/.26*Q),ins:[[-.390,-.085,-.135,.28,8],[.085,.390,-.135,.28,8]]}))
  if(f)return
  // Seen from the bay: two black straps with buckles, a seam near the foot, and the catches at the sides.
  const b=q=>-.075+.012*cos((q+.18)/.26*Q)+.0005;k.faint(()=>k.on('leather2',HIDE2).tube([-.44,-.22,0,.22,.44].map(x=>[x,b(-.035)-.001,-.035]),.0035,5))
  for(const x of [-.215,.215]){k.on('belt').loft([-.492,-.44,-.30,-.15,-.02,.015].map(q=>[[x-.022,b(q)-(q<-.47?-.012:.004),q],[x+.022,b(q)-(q<-.47?-.012:.004),q]]),{closed:false});k.on('inblack').box(.058,.014,.050,[x,b(-.43)-.009,-.43],.004);k.on('inchrome').box(.030,.004,.010,[x,b(-.43)-.017,-.418],.001);k.on('inchrome').at([x,b(0)-.006,0],[PI,0,0],()=>k.lathe([[.009,0],[.008,.003],[0,.004]],8))}
  for(const s of [-1,1]){k.on('inblack').box(.075,.012,.060,[s*.428,b(-.40)-.006,-.40],.004);k.tube(bend([[s*.440,b(-.40)-.012,-.40],[s*.52,b(-.40)-.016,-.40],[s*.60,b(-.40)-.004,-.405]],.03),.0085,8);for(const q of [-.018,.018])k.on('inchrome').at([s*.415,b(-.40)-.012,-.40+q],[PI,0,0],()=>k.lathe([[.005,0],[.004,.0025],[0,.003]],6))}
 });if(f)return
 for(const [x,c] of [[-.30,0],[-.055,1],[.055,1],[.30,0]]){k.on('belt').tube([[x,.095,-1.285],[x,.146,-1.235],[x+.01,.140,-1.10]],.004,4);k.box(.040,.003,.16,[x+.005,.142,-1.165],.001,[-.05,0,0]);k.on(c?'inblack':'inchrome').box(.046,.018,.066,[x+.010,.149,-1.065],.005,[-.05,0,0]);if(c)k.on('red').box(.026,.003,.016,[x+.010,.1580,-1.044],.001,[-.05,0,0])}
}
function trims(k){
 const f=k.far
 if(!f)k.both(()=>{ // Visors, grab rail over the door, shoulder belts.
  k.on('liner',0xd6cab0).at([.365,.988,.150],[.12,0,0],()=>cushion(k,.460,.022,.165,{r:.010,rc:.034,crown:.002,both:true,welt:false}));k.on('inchrome').tube(bend([[.625,1.012,.236],[.625,.988,.232],[.17,.988,.232]],.01),.004,6)
  k.on('inblack').tube(bend([[.700,1.018,-.02],[.690,.985,-.03],[.690,.985,-.19],[.700,1.018,-.20]],.02),.009,8);for(const z of [-.02,-.20])k.on('inchrome').box(.03,.006,.03,[.700,1.018,z],.002)
  const X=y=>leanX(max(y,.40))-.066,S=[.93,.75,.58,.40,.10];k.on('belt');for(let i=0;i<4;i++){const a=S[i],b=S[i+1];k.quad([X(a),a,-.609],[X(b),b,-.609],[X(b),b,-.567],[X(a),a,-.567])}k.on('inblack').box(.024,.05,.06,[X(.945),.945,-.588],.005);k.on('inchrome').box(.008,.030,.050,[X(.2)-.002,.20,-.588],.002);k.on('inblack').box(.030,.10,.075,[X(0)+.002,.06,-.588],.008)
 })
 // Mirror and dome lamps.
 k.on('inblack').tube(bend([[0,1.055,.165],[0,.985,.150],[0,.960,.130]],.02),.006,6);k.at([0,.940,.118],[.12,PI-.0,0],()=>{k.on('inblack').panel(rect(-.105,-.026,.105,.026,.018,4),[],(u,v)=>[u,v,0],{deep:.022,r:.006});k.on('inmirror').plate(rect(-.098,-.020,.098,.020,.014,4),[],{deep:.001,r:0,at:[0,0,.0012]});k.on('inblack').panel(rect(-.105,-.026,.105,.026,.018,4),[],(u,v)=>[u,v,-.022],{deep:.001,r:0,flip:true})})
 for(const z of [-.66,-1.42])k.at([0,1.072,z],[PI,0,0],()=>{k.on('inchrome').lathe([[.070,0],[.069,.012],[.060,.016],[.054,.012]],f?10:28);k.on('dome').lathe([[.055,.010],[.046,.022],[.026,.030],[0,.033]],f?8:24)})
}
/** A canvas travelling bag: flat below, sagging above, two straps that run on into the handles. */
function duffel(k,p,turn){
 const f=k.far,w=.43,h=.235,d=.225,n=f?10:26,m=f?4:18,sec=(t,g=0)=>{const x=(t-.5)*w,e=Math.sqrt(max(0,1-(clamp(abs(2*t-1)-.80,0,.2)/.2)**2)),E=.80+.20*e,sag=1-.055*cos((2*t-1)*PI*.9)-.02*sin(t*17);return Array.from({length:n},(_,j)=>{const a=j/n*2*PI,c=cos(a),s=sin(a),q=s<0?4.2:2.5,K=(abs(c)**q+abs(s)**q)**(-1/q)*E,fold=g?0:.0035*sin(a*7+t*23)*max(0,s+.3);return [x,h/2+(s*K*h/2)*(s>0?sag:1)+s*(g+fold),c*K*d/2+c*(g+fold)]})}
 k.at(p,[0,turn,0],()=>{
  k.on('incanvas',0x756344).loft(Array.from({length:m+1},(_,i)=>sec(i/m)),{caps:true,flip:true});if(f)return
  for(const q of [-.105,.105]){k.on('leather2',0x4c3323).loft([[-.015,.001],[-.013,.0045],[.013,.0045],[.015,.001]].map(([o,g])=>sec((q+o)/w+.5,g)),{flip:true});k.on('inchrome').box(.034,.022,.004,[q,h*.56,d/2+.004],.002)}
  for(const s of [-1,1])k.on('leather2',0x4c3323).tube(spline([[-.105,h*.86,s*.075],[-.085,h*1.12,s*.058],[0,h*1.27,s*.030],[.085,h*1.12,s*.058],[.105,h*.86,s*.075]],5),.0078,7)
  k.on('inblack').box(w*.80,.004,.010,[0,h*.952,0],.0015);k.on('leather2',0x4c3323).plate(rect(-.045,-.032,.045,.032,.008,3),[],{deep:.005,r:.0015,at:[0,h*.50,d/2+.0045]})
  for(const s of [-1,1])k.at([s*(w/2-.0015),h*.52,0],[0,s*Q,0],()=>{k.on('leather2',0x4c3323).plate(disc(0,0,.050,18),[],{deep:.004,r:.0015,at:[0,0,.0025]});k.on('inchrome').tube([[-.018,-.004,.004],[-.018,-.024,.010],[.018,-.024,.010],[.018,-.004,.004]],.003,5)})
 })
}
/** What always lies in the bay: a crate, a bag, a coil of rope, a canvas roll, a hatchet, rings to tie them to. The jerry can has its own place (CAN). */
function bay(k){
 const f=k.far,Y=BAY+.0075
 crate(k,[.275,Y,-1.545],.310,.270,.280,1,BOX.map(c=>c+0x0c0a08));duffel(k,[-.275,Y,-1.535],.08);if(f)return
 // Rope: loops laid over one another, bound round the middle.
 const coil=(i,a)=>{const e=i*1.7,R=.118-.006*(i%3),c=cos(a),s=sin(a),pinch=1-.52*Math.exp(-((s/.42)**2))*.55;return [.150+c*R*1.12*(1+.02*sin(e))+.004*sin(a*3+e),Y+.012+(i%3)*.0165+.010*Math.exp(-((s/.35)**2))+.003*sin(a*4+e),-1.800+s*R*.62*pinch*(1+.05*sin(e*2))]}
 for(let i=0;i<6;i++)k.on('rope').tube(Array.from({length:26},(_,j)=>coil(i,j/26*2*PI)),.0092,6,{closed:true})
 for(let i=0;i<4;i++)k.tube(Array.from({length:10},(_,j)=>{const a=j/10*2*PI;return [.150+(i-1.5)*.0175,Y+.034+sin(a)*.036,-1.800+cos(a)*.088]}),.0088,6,{closed:true});k.tube(spline([[.262,Y+.012,-1.835],[.29,Y+.010,-1.885],[.23,Y+.010,-1.918],[.13,Y+.010,-1.908]],5),.0090,6)
 // Canvas roll with its strap.
 k.on('incanvas',0x7c7156).lathe([[.078,0],[.084,.010],[.083,.045],[.085,.078],[.079,.088],[.060,.090],[.052,.082],[0,.080]],26,[.408,Y,-1.795]);k.on('incanvas',0x5f5540).lathe([[.0852,.030],[.0872,.034],[.0872,.050],[.0852,.054]],26,[.408,Y,-1.795]);k.on('leather2',0x4c3323).box(.022,.050,.006,[.408,Y+.045,-1.883],.002);k.on('inchrome').box(.026,.018,.004,[.408,Y+.044,-1.8865],.002)
 // Hatchet: bent handle, head with a leather mask on its edge.
 k.at([-.052,Y+.016,-1.752],[0,1.32,0],()=>{k.on('inwood',0x8d5c33).loft([[-.185,.011,.021],[-.178,.0135,.026],[-.150,.0125,.021],[-.06,.0115,.017],[.05,.0115,.016],[.14,.012,.017],[.185,.012,.018]].map(([x,a,b])=>Array.from({length:10},(_,i)=>{const q=i/10*2*PI;return [x,sin(q)*a,cos(q)*b+.010*sin((x+.18)/.36*PI)]})),{caps:true,flip:true})
  k.on('iron',0x4a4d4f).plate(round([[.140,-.038],[.186,-.040],[.188,.028,.02],[.206,.075],[.128,.080],[.142,.028,.02]],0,3),[],{deep:.024,r:.004,at:[0,.012,0],rot:[-Q,0,0],back:true,seg:2});k.on('leather2',0x6b5a33).plate(round([[.116,.058],[.214,.052],[.218,.094,.012],[.118,.099,.012]],0,3),[],{deep:.030,r:.005,at:[0,.015,0],rot:[-Q,0,0],back:true})})
 for(const x of [-.47,.47])for(const z of [-1.38,-1.915]){k.on('inchrome').box(.045,.006,.035,[x,Y+.001,z],.002);k.tube(Array.from({length:12},(_,i)=>[x+cos(i/12*2*PI)*.017,Y+.007+(z<-1.6?.004:.006),z+sin(i/12*2*PI)*.017]),.0032,6,{closed:true})}
}
export function inside(k){dash(k);helm(k);levers(k);for(const s of [1,-1])seat(k,s*.36,-.36);bench(k);shells(k);belly(k);cards(k);trims(k);bay(k)}
