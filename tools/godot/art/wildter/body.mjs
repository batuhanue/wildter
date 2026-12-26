// The outside of the truck. The measures come from the side view of the reference: 328 of its pixels are a metre.
import {curve,round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from './kit.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
/** Height of the bonnet's side edge. */
export const top=curve([[-3,.483],[.515,.483],[.9,.472],[1.25,.450],[1.55,.418],[1.70,.388]])
const low=curve([[-.42,.842],[-.335,.858],[-.22,.874],[-.02,.884],[.2,.886],[.283,.883]]),SW=.283,NOSE=1.685,NR=.115,TAIL=-1.945,TR=.03
export const BELT=.463,FACE=NOSE+NR,BACK=TAIL-TR,SILL=-.335
/** The flank: u along the truck, v up it; past the swage line v runs over the shoulder. */
export function flank(u,v){
 const z=clamp(u,TAIL,NOSE),h=z>.5?top(z)-SW:.2;let x,y=v
 if(v<=SW)x=low(v);else{const w=(v-SW)/.3,P=[[0,.883,0],[.2,.880,.33],[.4,.868,.68],[.6,.838,.905],[.74,.808,.965],[1,.745,1]];let i=0;while(i<4&&w>P[i+1][0])i++
  const a=P[max(0,i-1)],b=P[i],c=P[i+1],d=P[min(5,i+2)],t=(w-b[0])/(c[0]-b[0]),H=q=>{const m0=(c[q]-a[q])/(c[0]-a[0])*(c[0]-b[0]),m1=(d[q]-b[q])/(d[0]-b[0])*(c[0]-b[0]),s=t*t,r=s*t;return (2*r-3*s+1)*b[q]+(r-2*s+t)*m0+(-2*r+3*s)*c[q]+(r-s)*m1};x=H(1);y=SW+H(2)*h}
 x-=.014*smooth(1.25,NOSE,z)+.012*smooth(-1.4,TAIL,z)
 if(u>NOSE){const a=min(Q,(u-NOSE)/NR),X=.76;if(x>X)x=X+(x-X)*cos(a);if(y>.345)y=.345+(y-.345)*(.35+.65*cos(a));return [x,y,NOSE+NR*sin(a)]}
 if(u<TAIL){const a=(TAIL-u)/TR;if(a<Q)return [x-TR*(1-cos(a)),y,TAIL-TR*sin(a)];return [x-TR-(TAIL-u-TR*Q),y,BACK]}
 return [x,y,z]
}
/** The cabin above the belt leans in and bows a little; past its back it turns the corner. */
export const leanX=y=>.838-.062*smooth(.40,1.12,y)-.012*(y-.463),rearZ=y=>BACK+.004+.135*max(0,y-.463)
export function cabin(u,v){
 const R=.07,x=leanX(v),e=rearZ(v),s=e+R;if(u>=s)return [x,v,u]
 const a=(s-u)/R;if(a<Q)return [x-R*(1-cos(a)),v,s-R*sin(a)];return [x-R-(s-u-R*Q),v,e]
}
export const door=(u,v)=>v<=BELT?flank(u,v):cabin(u,v)
// The screen stands in one flat frame, leaning back.
const W0=[.487,.530],W1=[1.035,.262],WL=hypot(W1[0]-W0[0],W1[1]-W0[1])
export const screen=(u,v)=>[u,lerp(W0[0],W1[0],v/WL),lerp(W0[1],W1[1],v/WL)]
export const SCREEN=WL
export const hatch=(u,v)=>[u,v,rearZ(v)]
export function bonnet(u,v){
 const N=1.70,z=min(v,N),e=top(z),c=1-(u/.74)**2,bulge=smooth(.43,.36,abs(u)+.05*(z-.55))*.013*smooth(1.66,1.2,z)*smooth(.5,.62,z);let y=e+.004+.024*c+bulge
 if(v>N){const a=min(Q,(v-N)/.09);y=lerp(y,.352,1-cos(a));return [u,y,N+(.098+.008*c)*sin(a)]}
 return [u,y,z]
}
const RB=.785,RF=.275,RR=-1.915,RC=(RF+RR)/2,RH=(RF-RR)/2,RY=1.032
export function roof(u,v){
 const a=max(0,1-abs(u/RB)**6)**.42,b=max(0,1-abs((v-RC)/RH)**26)**.42,h=curve([[RR,.088],[-1.6,.106],[-.8,.113],[-.2,.102],[.08,.078],[RF,.058]])(v)
 const rib=[-.44,-.22,0,.22,.44].reduce((s,x)=>s+smooth(.035,.018,abs(u-x)),0)*smooth(-.42,-.36,v)*smooth(.17,.11,v)
 return [u,RY+h*(.42+.58*a*b)*min(1,(a*b)**.5+.0)+.012*(1-(u/RB)**2)*a*b+.005*rib,v]
}
// Wheel openings: the edge of the arch, front and back.
const ARCH=[[[1.70,-.20],[1.655,-.10],[1.475,.135,.10],[1.07,.135,.10],[.70,SILL]],[[-.725,SILL],[-1.015,.135,.10],[-1.455,.135,.10],[-1.715,-.20],[-1.735,-.26]]]
const arch=(k,seg=5)=>{const p=ARCH[k],q=round(p,0,seg);return q}
const DU=(a,b,s)=>{const o=[];for(let v=Math.ceil(a/s)*s;v<b;v+=s)o.push(v);return o}
const UPV=[-.2,-.06,.08,.2,SW-.004,SW+.004,.318,.348,.378,.408,.436,.466,.498,.53,.56]
export const DOOR={a:.503,b:-.523,sill:-.222,line:[[.503,-.222,.02],[.503,.455],[.452,.480],[.205,1.000,.02],[-.523,1.000,.03],[-.523,-.222,.03]],pane:[[.385,.500,.012],[.176,.963,.012],[-.480,.963,.03],[-.480,.500,.03]],split:.115}
export const SIDE=[[-.655,.545,.045],[-.655,.968,.045],[-1.79,.968,.045],[-1.79,.545,.045]]
export const BACKGLASS=[[-.60,.535,.04],[.60,.535,.04],[.575,.955,.04],[-.575,.955,.04]],FRONTGLASS=[[-.735,.045,.045],[.735,.045,.045],[.70,SCREEN-.045,.045],[-.70,SCREEN-.045,.045]]
const RUBBER=[[-.012,-.004],[-.012,.007],[-.004,.012],[.008,.011],[.014,.005],[.014,-.004]]

function shell(k){
 const f=k.far,seg=f?2:5,du=f?[]:DU(-2,1.68,.16),dv=f?[.1,SW,.38,.44,.5]:UPV,turn=f?[NOSE,NOSE+.09]:[NOSE,NOSE+.03,NOSE+.06,NOSE+.09,NOSE+.12,NOSE+.15]
 k.both(()=>{
  // Front wing, round the corner to the face, and over the shoulder to the bonnet.
  k.on('paint').panel([[.509,SILL+.005],...arch(0,seg).reverse(),[1.74,-.20],[FACEU,-.13],[FACEU,.583],[.533,.583],[.509,.555]],[],flank,{du:[...du,...turn],dv,flip:true,raw:p=>p[0]>FACEU-.002})
  // Rear quarter below the belt, round the corner to the tailgate.
  const RU=TAIL-TR*Q-.108
  k.panel([[-.529,SILL+.005],[-.529,BELT],[RU,BELT],[RU,-.105],[-1.80,-.13],...arch(1,seg).reverse()],[],flank,{du:[...du,TAIL,TAIL-TR*.4,TAIL-TR*.8,TAIL-TR*1.2,TAIL-TR*Q],dv,flip:true})
  // Sill between the arches.
  k.panel([[.503,SILL+.005],[-.523,SILL+.005],[-.523,-.228],[.503,-.228]],[],flank,{du,dv,flip:true})
  // Hardtop: post, long window, back corner.
  const CU=(y,x)=>x-leanX(y)+rearZ(y)+.07*(2-Q)
  k.on('cream').panel([[-.529,BELT+.003],[-.529,1.03],[CU(1.03,.7075),1.03],[CU(BELT,.739),BELT+.003]],[round(SIDE,0,f?1:4)],cabin,{du:[...du,...f?[]:[-1.89,-1.91,-1.93,-1.95,-1.97,-1.99]],dv:[.6,.75,.9],flip:true,deep:.03,r:.005})
  // Front pillar.
  k.on('paint').panel([[.509,.490],[.527,.487],[.262,1.032],[-.523,1.032],[-.523,1.004],[.208,1.004]],[],cabin,{du,dv:[.6,.75,.9],flip:true,deep:.02,r:.003})
  // The black of the wheel wells.
  for(const i of [0,1]){const e=arch(i,f?2:4),o=grow(e,.012,true),s=o[0][0]*0,x=[.872,.72,.50];k.on('black').loft(x.map(X=>o.map(([z,y])=>[X,y+.028,z])),{closed:false,flip:true});if(!f)k.panel([[i?-.70:.64,SILL-.02],...o.map(([z,y])=>[z,y+.03]),[i?-1.76:1.72,-.20]].filter((p,n,l)=>!n||hypot(p[0]-l[n-1][0],p[1]-l[n-1][1])>.004),[],(u,v)=>[.50,v,u],{flip:true,r:0,deep:0})}
 })
 // Flares: a broad band of rubbery black that stands out over the tyre.
 k.both(()=>{for(const i of [0,1]){
  const e=arch(i,f?2:6),X=(p,q)=>flank(p[0],clamp(p[1],-.34,SW))[0]+q,P=[[.0,-.030],[-.002,.052],[.006,.062],[.020,.064],[.044,.050],[.062,.018],[.066,-.004]]
  k.on('trim').loft((f?[P[0],P[2],P[4],P[6]]:P).map(([d,q])=>grow(e,-d,true).map((p,n)=>[X(e[n],q),p[1],p[0]])),{closed:false,flip:true})
  if(!f)for(let n=2;n<e.length-2;n+=3){const p=grow(e,-.034,true)[n];k.on('black').at([X(e[n],.054),p[1],p[0]],[0,Q,0],()=>k.lathe([[.0055,0],[.005,.003],[0,.004]],6,[0,0,0],[Q,0,0]))}
 }})
 // Bonnet, cowl and screen frame.
 k.bone('hood',()=>k.on('paint').panel([[-.739,.548],[.739,.548],[.739,1.795],[.739,1.70+.09*Q-.02],[.72,1.70+.09*Q],[-.72,1.70+.09*Q],[-.739,1.70+.09*Q-.02]].filter((p,i)=>i!==3&&i!==6||1).filter((p,i)=>i!==2),f?[]:[-1,1].flatMap(s=>[0,1,2,3,4,5].map(i=>rect(s*.56+(i-2.5)*.026-.008,.628,s*.56+(i-2.5)*.026+.008,.672,.007,2))),bonnet,{du:f?[-.4,0,.4]:[-.66,-.55,-.47,-.44,-.41,-.38,-.35,-.32,-.2,0,.2,.32,.35,.38,.41,.44,.47,.55,.66],dv:f?[1.2,1.7]:[.6,.7,.85,1,1.2,1.4,1.55,1.66,1.70,1.72,1.74,1.76,1.78,1.80,1.82],flip:true,deep:.014,r:.005}))
 // Its inside: the skin again, a pressed frame that stiffens it, the latch, and the rod that holds it up (drawn out as it opens).
 k.bone('hood',()=>{const low=d=>(u,v)=>{const p=bonnet(u,v);return [p[0],p[1]-d,p[2]]};k.on('inpaint').panel(rect(-.7385,.549,.7385,1.794,.004,1),[],(u,v)=>{const p=bonnet(u,v);return [p[0],p[1]-.007,p[2]-.006]},{du:f?[0]:[-.5,-.3,0,.3,.5],dv:f?[1.70]:[.7,.9,1.1,1.3,1.5,1.70,1.74,1.77],r:0,deep:0})
  if(f)return;k.panel(rect(-.700,.590,.700,1.675,.03,3),[[-.640,.660,-.050,1.090],[.050,.660,.640,1.090],[-.640,1.170,-.050,1.600],[.050,1.170,.640,1.600]].map(q=>rect(...q,.05,4)),low(.032),{du:[-.5,-.3,0,.3,.5],dv:[.7,.9,1.1,1.3,1.5],r:.006,deep:.017})
  k.on('steel').box(.060,.030,.030,[0,bonnet(0,1.62)[1]-.045,1.62],.005);k.on('steel').rod([0,bonnet(0,1.62)[1]-.05,1.62],[0,bonnet(0,1.62)[1]-.10,1.62],.008,8)})
 if(!f){k.on('inpaint');k.both(()=>{k.box(.22,.012,.20,[.700,.330,1.665],.003);const y=x=>bonnet(x,1.66)[1]-.017;k.on('inpaint').quad([.560,.330,1.672],[.735,.330,1.672],[.735,y(.735),1.672],[.560,y(.560),1.672]);k.quad([.735,.330,1.672],[.735,.330,1.40],[.735,y(.735),1.40],[.735,y(.735),1.672]);k.on('inblack').quad([.28,-.09,1.690],[.72,-.09,1.690],[.72,-.005,1.690],[.28,-.005,1.690]);k.on('paint').quad([.715,.335,1.768],[.800,.335,1.768],[.800,.371,1.768],[.715,.380,1.768]);k.on('inpaint')})}
 if(!f){const a=[.655,top(1.40)-.035,1.40],b=[.655,bonnet(.655,1.22)[1]-.040,1.22];k.link('prop',a,b,()=>k.on('steel').rod(a,b,.0065,8))}
 k.on('paint').panel([[-.80,.499],[.80,.499],[.80,.543],[-.80,.543]],[],(u,v)=>[u,.483+.024*(1-(u/.8)**2),v],{du:f?[0]:[-.5,-.25,0,.25,.5],flip:true,deep:.02,r:.003})
 k.panel([[-.833,0],[.833,0],[.772,SCREEN],[-.772,SCREEN]],[round(FRONTGLASS,0,f?1:4)],screen,{deep:.035,r:.005,flip:false})
 // The face: a painted frame round the black grille.
 k.panel([[-.76,-.13],[.76,-.13],[.76,.345],[-.76,.345]],[rect(-.735,.022,.735,.332,.055,f?1:4),...f?[]:[-1,1].map(s=>rect(s*.50-.17,-.062,s*.50+.17,-.036,.01,2))],face,{du:f?[0]:[-.5,-.25,0,.25,.5],dv:f?[]:[.30,.32],deep:.05,r:.006,raw:p=>abs(p[0])>.7599})
 if(f)k.on('black').quad([-.75,.01,1.74],[.75,.01,1.74],[.75,.34,1.74],[-.75,.34,1.74])
 // Roof with its drip rail.
 k.on('cream').panel(rect(-RB,RR,RB,RF,.05,f?1:4),[],roof,{du:f?[-.7,-.5,.5,.7]:[-.775,-.755,-.72,-.67,-.6,-.5,-.465,-.415,-.3,-.245,-.195,-.1,-.025,.025,.1,.195,.245,.3,.415,.465,.5,.6,.67,.72,.755,.775],dv:f?[-1.85,-1.6,-.6,.2]:[-1.90,-1.885,-1.86,-1.82,-1.7,-1.4,-1.1,-.8,-.6,-.42,-.36,-.2,0,.11,.17,.22,.25,.265],flip:true,deep:.0,r:0})
 k.loft([[0,.004],[.006,0],[.006,-.012],[-.004,-.016],[-.03,-.010]].map(([d,y])=>grow(rect(-RB,RR,RB,RF,.05,f?1:4),d).map(([x,z])=>[x,RY+y,z])),{flip:false})
}
const FACEU=NOSE+NR*Q,face=(u,v)=>[u,v,FACE+.012*(1-(u/.76)**2)-.02*clamp((v-.30)/.045,0,1)**2]
function nose(k){
 const f=k.far
 if(!f){
  const slots=[];for(const y of [.308,.274,.240,.112,.078,.044])for(let i=0;i<6;i++)slots.push(rect((i-2.5)*.161-.069,y-.0125,(i-2.5)*.161+.069,y+.0125,.0115,2))
  k.on('grille').panel(rect(-.728,.029,.728,.325,.05,4),[...slots,rect(-.48,.142,.48,.211,.01,2),disc(-.61,.180,.118,28),disc(.61,.180,.118,28)],(u,v)=>[u,v,1.772],{deep:.022,r:.004,seg:1})
  k.on('black').plate(rect(-.74,.02,.74,.335,.05,3),[],{deep:.004,r:0,at:[0,0,1.728]})
  k.on('grille').box(.96,.066,.012,[0,.1765,1.758],.003)
  for(let i=0;i<23;i++)k.on('iron').box(.004,.28,.008,[-.44+i*.04,.18,1.738],.001)
 }
 k.both(()=>{
  // Round lamp: bucket, polished ring, fluted lens. Amber beside it.
  k.at([.61,.180,1.752],[Q,0,0],()=>{
   if(!f)k.on('black').lathe([[.118,.012],[.112,-.01],[.02,-.03]].reverse().map(([r,y])=>[r,y]),24)
   k.on('chrome').lathe([[.116,.0],[.117,.018],[.112,.031],[.105,.036],[.098,.033],[.096,.022]],32)
   k.on('lamp').lathe([[.0965,.022],[.090,.034],[.074,.044],[.052,.051],[.027,.055],[0,.056]],f?20:48)
  })
  k.on('amber').box(.132,.052,.022,[.403,.1765,1.775],.006);if(!f){for(let i=0;i<9;i++)k.box(.004,.046,.004,[.347+i*.014,.1765,1.787],.0015);k.on('grille').panel(rect(.332,.1455,.474,.2075,.008,2),[rect(.340,.153,.466,.200,.006,2)],(u,v)=>[u,v,1.783],{deep:.02,r:.003})}
 })
 text(k,'WILDTER',[0,.1765,f?1.757:1.764],.050,.072,'chrome',f?0:.009)
}
const LETTER={W:[[0,1],[.17,1],[.29,.30],[.42,.92],[.58,.92],[.71,.30],[.83,1],[1,1],[.80,0],[.62,0],[.50,.58],[.38,0],[.20,0]],I:[[.36,0],[.36,1],[.64,1],[.64,0]],L:[[0,0],[0,1],[.2,1],[.2,.19],[.86,.19],[.86,0]],D:[[0,0],[0,1],[.55,1],[.82,.86],[.95,.6],[.95,.4],[.82,.14],[.55,0]],T:[[0,.81],[0,1],[1,1],[1,.81],[.6,.81],[.6,0],[.4,0],[.4,.81]],E:[[0,0],[0,1],[.88,1],[.88,.81],[.2,.81],[.2,.59],[.78,.59],[.78,.41],[.2,.41],[.2,.19],[.88,.19],[.88,0]],R:[[0,0],[0,1],[.62,1],[.86,.88],[.93,.71],[.86,.52],[.64,.41],[.95,0],[.71,0],[.44,.38],[.2,.38],[.2,0]]}
const EYE={D:[[.2,.19],[.2,.81],[.5,.81],[.68,.70],[.75,.56],[.75,.44],[.68,.30],[.5,.19]],R:[[.2,.56],[.2,.81],[.58,.81],[.70,.75],[.72,.68],[.70,.61],[.58,.56]]}
/** Raised letters round a middle point, h tall, one every `step`. `back`: read from behind. */
export function text(k,word,at,h,step,stuff,deep=.006,{w=.92,back=false}={}){
 const n=word.length;k.on(stuff);k.at(at,back?[0,PI,0]:[0,0,0],()=>{for(let i=0;i<n;i++){const x0=(i-(n-1)/2)*step-h*w/2,g=p=>p.map(([x,y])=>[x0+x*h*w,(y-.5)*h]),e=EYE[word[i]];k.plate(g(LETTER[word[i]]),e?[g(e)]:[],{deep,r:deep?Math.min(.0015,h*.03):0,at:[0,0,deep]})}})
}
function doors(k){
 const f=k.far
 k.both(()=>k.bone('doorL',()=>{
  k.on('paint').panel(round(DOOR.line,0,f?1:4),[round(DOOR.pane,0,f?1:4)],door,{du:f?[]:DU(-.5,.5,.14),dv:f?[.1,SW,.38,.44,.47]:[...UPV.filter(v=>v<.45),.458,.470,.6,.75,.9],flip:true,deep:.034,r:.005})
  if(f)return
  const pane=round(DOOR.pane,0,4);k.on('seal').bead(pane,cabin,RUBBER,{flip:true})
  // The bar between the little wing window and the pane that winds down.
  k.on('iron').tube([[leanX(.50)-.004,.50,DOOR.split],[leanX(.73)-.004,.73,DOOR.split],[leanX(.962)-.004,.962,DOOR.split]],.0085,8);k.on('seal').tube([[leanX(.50)-.007,.50,DOOR.split-.012],[leanX(.962)-.007,.962,DOOR.split-.012]],.007,6)
  // Handle with its push button, lock, and the two hinges.
  k.at([.868,.402,-.40],[0,0,-.10],()=>{k.on('chrome');k.box(.010,.028,.048,[.003,0,-.062],.004);k.box(.010,.024,.030,[.003,0,.068],.004);k.tube(bend([[.004,0,.066],[.030,.002,.056],[.034,.003,-.03],[.024,0,-.062]],.014),.0075,8);k.at([.010,0,-.066],[0,0,-Q],()=>k.lathe([[.011,0],[.010,.010],[.0,.012]],12))})
  k.at([.8845,.222,-.452],[0,0,-Q],()=>k.on('chrome').lathe([[.013,0],[.012,.004],[.006,.0045],[.005,.002],[0,.002]],14))
  for(const y of [.245,-.105]){k.on('paint').box(.016,.056,.036,[.888,y,.488],.004);k.on('steel').rod([.897,y-.032,.500],[.897,y+.032,.500],.0055,8)}
  // Mirror on a chromed arm.
  k.on('chrome').tube(bend([[.862,.452,.300],[.915,.485,.315],[.985,.560,.300]],.03),.0075,8);k.box(.020,.010,.060,[.858,.448,.300],.004,[0,0,-.7]);k.tube([[.866,.448,.262],[.930,.505,.300]],.005,6)
  k.at([1.005,.600,.292],[0,-.16,0],()=>{k.on('chrome').panel(rect(-.078,-.058,.078,.058,.024,4),[],(u,v)=>[u,v,.030-.026*((u/.09)**2+(v/.07)**2)],{du:[-.05,-.02,.02,.05],dv:[-.04,0,.04],deep:.034,r:.006});k.on('mirror').plate(rect(-.068,-.048,.068,.048,.018,3),[],{deep:.002,r:.001,at:[0,0,-.0255],rot:[0,PI,0]});k.on('black').plate(rect(-.075,-.055,.075,.055,.022,3),[],{deep:.002,r:.001,at:[0,0,-.0235],rot:[0,PI,0]})})
 }))
 // On the quarter: axe in its sheath and clamps on the driver's side.
 if(f){k.on('wood').box(.022,.026,.62,[.905,.375,-1.42],.004);k.on('strap').box(.03,.16,.13,[.905,.34,-1.09],.01);return}
 const X=z=>flank(z,.372)[0]
 k.on('wood').loft([[-1.795,.020,.013,-.012],[-1.775,.026,.014,-.010],[-1.72,.021,.0125,-.002],[-1.55,.017,.011,.006],[-1.35,.017,.011,.008],[-1.18,.019,.012,.002],[-1.02,.021,.012,0]].map(([z,h,w,y])=>Array.from({length:10},(_,i)=>{const a=i/10*2*PI;return [X(-1.4)+.032+cos(a)*w,.384+y+sin(a)*h,z]})),{caps:true})
 k.on('wood2').loft([[-1.21,.0205,.0135],[-1.02,.0225,.0135]].map(([z,h,w])=>Array.from({length:10},(_,i)=>{const a=i/10*2*PI;return [X(-1.4)+.032+cos(a)*w,.385+sin(a)*h,z]})))
 k.at([X(-1.1)+.036,.352,-1.10],[0,Q,0],()=>{ // seen from the side: ahead is to the left
  const head=[[-.062,.075,.01],[.034,.075,.01],[.036,.012,.02],[.052,-.075,.03],[.060,-.145,.012],[.0,-.160,.05],[-.072,-.145,.012],[-.058,-.075,.03],[-.044,.012,.02]].map(([x,y,r])=>[-x,y,r])
  k.on('strap').plate(round(head,0,3),[],{deep:.032,r:.006,at:[0,0,.016],back:true,seg:2});for(const e of grow(round(head,0,2),-.008))k.on('seam').box(.0035,.0035,.002,[e[0],e[1],.0165],.0008)
  k.on('strap').box(.110,.018,.036,[.008,.020,0],.004);k.on('chrome').box(.020,.022,.004,[.0,.020,.020],.002)
 })
 for(const z of [-1.20,-1.60]){k.on('iron').box(.044,.014,.026,[X(z)+.018,.352,z],.003);k.box(.008,.066,.026,[X(z)+.046,.380,z],.003);k.box(.05,.008,.026,[X(z)+.024,.412,z],.003);k.on('steel').rod([X(z)+.036,.412,z],[X(z)+.036,.430,z],.005,8)}
 k.on('strap').box(.03,.052,.018,[X(-1.6)+.035,.384,-1.615],.004)
 // Side lamps, name in chrome, aerial.
 k.both(()=>{for(const [z,c] of [[1.565,'amber'],[-1.800,'red']]){const x=flank(z,.205)[0];k.on('chrome').box(.010,.050,.118,[x+.003,z>0?.205:.128,z],.005);k.on(c).box(.014,.034,.100,[x+.0065,z>0?.205:.128,z],.005)}})
 k.faint(()=>{script(k);k.other(()=>script(k,-1))})
 k.at([.80,top(.70)+.004,.700],[0,0,0],()=>{k.on('chrome').lathe([[.018,-.006],[.017,.006],[.008,.014],[.005,.030],[0,.032]],14);k.tube([[0,.02,0],[0,.20,-.004],[-.002,.38,-.012]],q=>.0028-.0016*q,6)})
}
// The name in one stroke of wire, as it was written on wings: W i l d t e r.
function script(k,way=1){
 const P=[[[0,.9],[.1,.95],[.14,.1],[.30,.75],[.34,.1],[.56,1]],[[.60,.55],[.62,.08],[.72,.2],[.86,1.05],[.80,1.1],[.80,.12],[.90,.1],[1.0,.3]],[[1.16,.5],[1.02,.5],[1.0,.12],[1.14,.12],[1.26,1.1],[1.22,.15],[1.34,.15],[1.44,.95],[1.40,.12],[1.52,.12]],[[1.52,.12],[1.66,.45],[1.58,.55],[1.54,.2],[1.66,.08],[1.78,.45],[1.84,.42],[1.84,.1]],[[1.36,.68],[1.54,.70]],[[-.02,-.08],[.9,-.12],[1.95,-.02]]]
 const at=x=>way>0?.885-x*.115:.660+x*.115;k.on('chrome');for(const l of P)k.tube(spline(l.map(([x,y])=>{const z=at(x);return [flank(z,.215)[0]+.004,.190+y*.042+x*.004,z]}),4),.0026,5);k.box(.004,.005,.005,[.8885,.236,at(.61)],.001)
}
function tail(k){
 const f=k.far
 k.both(()=>{
  // Lamp cluster: amber over red over white in one bright frame; reflector below.
  k.at([.803,.182,BACK],[0,PI,0],()=>{
   k.on('chrome');if(f){k.on('red').box(.094,.262,.02,[0,0,.008],.004);k.on('amber').box(.086,.07,.024,[0,.09,.008],.004);return}
   k.panel(rect(-.050,-.134,.050,.134,.020,4),[rect(-.043,-.127,.043,.127,.015,3)],(u,v)=>[u,v,.016],{deep:.018,r:.003});k.on('amber').panel(rect(-.043,.045,.043,.127,.013,3),[],bulge(.086),{du:[-.02,.02],dv:[.09],deep:.02,r:.004});k.on('red').panel(rect(-.043,-.052,.043,.042,.006,2),[],bulge(-.005),{du:[-.02,.02],dv:[0],deep:.02,r:.004});k.on('clear').panel(rect(-.043,-.127,.043,-.055,.013,3),[],bulge(-.09),{du:[-.02,.02],dv:[-.09],deep:.02,r:.004})
   for(let i=0;i<6;i++){k.on('red').box(.080,.004,.004,[0,-.044+i*.016,.0235],.0015);if(i<4)k.on('amber').box(.076,.004,.004,[0,.058+i*.017,.0235],.0015)}
  })
  k.at([.803,-.028,BACK],[0,PI,0],()=>{if(!f)k.on('chrome').box(.094,.062,.012,[0,0,.004],.004);k.on('red').box(.078,.046,.016,[0,0,.007],.004)})
 })
 // Tailgate: lower half swings with the spare; pressed panel, plate, hinge arms.
 k.bone('gate',()=>{
  k.on('paint').panel(round([[-.727,-.105],[.727,-.105],[.727,BELT],[-.727,BELT]],.015,f?1:3),f?[]:[],gate,{du:f?[]:[-.6,-.3,0,.3,.6],dv:f?[]:[.305,.313,.321,.329],flip:true,deep:.055,r:.005})
  const px=.405,py=.155
  k.at([px,py,BACK-.002],[0,PI,0],()=>{k.on('paint');if(!f)k.bead(rect(-.262,-.088,.262,.088,.022,4),(u,v)=>[u,v,0],[[-.010,-.002],[-.006,.005],[.004,.006],[.012,-.002]]);k.on('plate').box(.46,.112,.008,[0,0,.006],.003);if(!f)k.on('ink').panel(rect(-.224,-.050,.224,.050,.008,2),[rect(-.220,-.046,.220,.046,.006,2)],(u,v)=>[u,v,.0108],{deep:.002,r:0})})
  k.on('red').box(.040,.100,.002,[px+.196,py,BACK-.0125],.0008);text(k,'WLDTR',[px-.022,py,BACK-.0125],.066,.074,'ink',.0015,{w:.72,back:true})
  if(!f){k.on('chrome').box(.17,.030,.026,[px,.282,BACK-.012],.006);k.on('dome').box(.12,.008,.012,[px,.266,BACK-.012],.002);k.on('chrome').box(.030,.056,.012,[-.655,.355,BACK-.006],.004)}
  // Carrier: two arms from the corner hinge to the plate behind the wheel.
  k.on('trim');const H=-.752,Z=BACK-.030
  k.tube(bend([[H-.03,.375,Z],[-.52,.375,Z],[-.30,.335,Z-.006]],.05),.015,8);k.tube(bend([[H-.03,-.045,Z],[-.55,-.045,Z],[-.22,-.045,Z]],.05),.015,8);k.tube([[-.66,-.040,Z],[-.40,.20,Z-.004]],.012,8)
  if(!f){k.on('iron').at([-.26,.33,BACK-.012],[-Q,0,0],()=>k.lathe([[.085,0],[.085,.018],[.05,.026],[.045,.05],[0,.05]],18));for(const y of [.375,-.045]){k.on('trim').box(.040,.062,.052,[H-.032,y,Z+.004],.008);k.on('steel').rod([H-.040,y-.040,Z-.014],[H-.040,y+.040,Z-.014],.008,10)}}
  // Ladder.
  ladder(k)
 })
 k.bone('hatch',()=>{
  k.on('cream').panel([[-.735,BELT+.012],[.735,BELT+.012],[.705,1.022],[-.705,1.022]],[round(BACKGLASS,0,f?1:4)],hatch,{du:f?[]:[-.3,0,.3],flip:true,deep:.03,r:.005})
  if(!f){k.on('seal').bead(round(BACKGLASS,0,4),hatch,RUBBER,{flip:true});k.on('chrome').box(.085,.014,.020,[-.02,.500,rearZ(.5)-.010],.005);for(const s of [-1,1])k.on('iron').box(.06,.02,.02,[s*.45,1.018,rearZ(1.018)-.004],.004)}
 })
}
const bulge=y=>(u,v)=>[u,v,.022-1.6*(u*u)-1.2*(v-y)**2],gate=(u,v)=>[u,v,BACK-.006*smooth(.309,.325,v)]
function ladder(k){
 const f=k.far;k.on('trim');const xs=[.655,.405],z=y=>y>BELT?rearZ(y)-.045:BACK-.045
 for(const x of xs)k.tube(bend([[x,-.075,BACK],[x,-.070,z(0)],[x,.44,z(.44)],[x,.470,z(.47)]],.025),.0125,f?5:8)
 for(const y of [.055,.215,.375])k.rod([xs[0],y,z(y)],[xs[1],y,z(y)],.010,f?5:8)
 k.bone('hatch',()=>{for(const x of xs)k.tube(bend([[x,.476,z(.476)],[x,.96,z(.96)],[x,1.10,rearZ(1.0)-.035],[x,1.125,rearZ(1)+.07]],.05),.0125,f?5:8);for(const y of [.56,.72,.88])k.rod([xs[0],y,z(y)],[xs[1],y,z(y)],.010,f?5:8)})
}
function bumpers(k){
 const f=k.far
 // Front: a plate of folded steel with the winch sitting on it.
 const F=[[-.905,-.110],[.905,-.110],[.905,-.190],[.56,-.278],[-.56,-.278],[-.905,-.190]]
 k.on('bumper').panel(round(F,.012,2),f?[]:[rect(-.13,-.232,.13,-.158,.012,2)],(u,v)=>[u,v,1.930-.075*smooth(.60,.905,abs(u))],{du:[-.75,-.60,.60,.75],deep:.12,r:.008})
 k.quad([-.90,-.110,1.82],[-.90,-.110,1.85],[.90,-.110,1.85],[.90,-.110,1.82]);k.box(1.78,.010,.17,[0,-.116,1.80],.003)
 k.both(()=>{
  k.on('iron').box(.030,.075,.055,[.42,-.215,1.945],.006);shackle(k,[.42,-.232,1.968]);if(f)return
  for(const y of [-.17,-.22])k.on('steel').at([.70,y,1.916],[Q,.0,0],()=>k.lathe([[.012,0],[.012,.005],[.004,.007],[0,.007]],6));k.on('iron').tube([[.36,-.275,1.90],[.27,-.335,1.80]],.010,8)
 })
 k.on('iron');if(f)k.box(.62,.11,.16,[0,-.05,1.87],.02);else winch(k)
 // Rear: the same steel, two pads, the hitch.
 const R=[[-.900,-.118],[.900,-.118],[.900,-.198],[.60,-.268],[-.60,-.268],[-.900,-.198]]
 k.on('bumper').panel(round(R,.012,2),[],(u,v)=>[u,v,-2.090+.05*smooth(.62,.9,abs(u))],{du:[-.75,-.62,.62,.75],deep:.10,r:.008,flip:true});k.box(1.78,.010,.125,[0,-.124,-2.022],.003)
 if(f)return
 k.both(()=>{k.on('bumper').box(.150,.092,.024,[.33,-.182,-2.096],.010);k.on('steel').at([.70,-.165,-2.082],[-Q,0,0],()=>k.lathe([[.012,0],[.012,.005],[.004,.007],[0,.007]],6))})
 k.on('iron').box(.130,.150,.022,[0,-.215,-2.100],.006);k.box(.055,.050,.13,[0,-.300,-2.09],.005);for(const s of [-1,1])k.on('steel').at([s*.045,-.170,-2.111],[-Q,0,0],()=>k.lathe([[.010,0],[.010,.006],[0,.007]],6))
 k.on('chrome').lathe([[.012,0],[.013,.028],[.020,.034],[.025,.048],[.025,.060],[.018,.074],[0,.080]],16,[0,-.275,-2.135]);k.on('iron').box(.05,.014,.07,[0,-.281,-2.130],.004)
}
function shackle(k,p){k.on('steel').at(p,[.25,0,0],()=>{const r=.034;k.tube(Array.from({length:k.far?6:13},(_,i)=>{const a=PI*(.0+i/(k.far?5:12));return [cos(a)*r,-.038-sin(a)*r,0]}).flatMap((q,i,l)=>i===0?[[r*.72,0,0],q]:i===l.length-1?[q,[-r*.72,0,0]]:[q]),.0085,k.far?4:8);if(!k.far){k.rod([-.040,0,0],[.044,0,0],.009,10);k.box(.008,.022,.016,[.050,0,0],.003)}})}
function winch(k){
 const y=-.040,z=1.872
 k.on('iron').box(.66,.012,.15,[0,-.105,z],.003)
 for(const [x,r] of [[-.128,.060],[.128,.060]])k.on('steel').at([x,y,z],[0,0,-Q],()=>k.lathe([[0,-.008],[r,-.008],[r,.008],[0,.008]],20))
 // Rope laid turn beside turn.
 k.on('steel',0x9a9b97).at([0,y,z],[0,0,-Q],()=>{const l=[];for(let i=0;i<17;i++){const c=-.112+i*.0135;l.push([.0415,c-.0060],[.0455,c-.003],[.0455,c+.003],[.0415,c+.0060])}k.lathe(l,20)})
 k.on('steel').at([-.230,y,z],[0,0,-Q],()=>k.lathe([[0,-.095],[.048,-.095],[.052,-.088],[.052,.080],[.046,.088],[0,.09]],20));for(let i=0;i<5;i++)k.on('iron').at([-.300+i*.03,y,z],[0,0,-Q],()=>k.lathe([[.052,-.002],[.0555,-.002],[.0555,.002],[.052,.002]],20))
 k.on('steel').at([.215,y,z],[0,0,-Q],()=>k.lathe([[0,-.080],[.056,-.080],[.058,-.07],[.058,.045],[.050,.058],[.030,.075],[0,.076]],20));k.on('iron').tube([[.255,y+.045,z],[.255,y+.083,z-.01]],.007,8);k.on('black').lathe([[0,0],[.014,.004],[.015,.014],[0,.022]],10,[.255,y+.080,z-.01])
 for(const x of [-.185,.185])k.on('iron').tube(bend([[-.14*Math.sign(-x),y+.062,z+.03],[.14*Math.sign(-x)*-1,y+.066,z+.03]],.01),.006,6)
 k.on('black').box(.150,.058,.110,[-.232,y+.088,z-.004],.012);k.on('orange').box(.052,.024,.004,[-.232,y+.092,z+.052],.001);k.on('black').tube(bend([[-.160,y+.080,z],[-.120,y+.10,z-.04],[-.05,y+.02,z-.07]],.03),.006,6)
 // Fairlead with its rollers, and the hook.
 k.on('steel');for(const s of [-1,1]){k.rod([s*.108,-.236,1.944],[s*.108,-.154,1.944],.014,12);k.on('iron').box(.030,.110,.030,[s*.140,-.195,1.940],.006);k.on('steel')}
 for(const q of [-.166,-.224])k.rod([-.120,q,1.950],[.120,q,1.950],.011,12);k.tube([[0,-.055,1.89],[0,-.196,1.945],[0,-.198,1.965]],.0055,6)
 k.on('orange').tube([[0,-.198,1.965],[0,-.205,1.985],[.016,-.215,2.0],[.020,-.235,1.998],[.004,-.246,1.990],[-.012,-.236,1.985]],.008,7)
}
function rack(k){
 const f=k.far,Y=1.245,x=.62,a=.02,b=-1.80,n=f?5:8,R=.0125;k.on('trim')
 const ring=(y,g,r)=>k.tube(round([[x+g,a+g],[-x-g,a+g],[-x-g,b-g],[x+g,b-g]],.09,f?1:4).map(([p,q])=>[p,y,q]),r,n,{closed:true})
 ring(Y-.012,-.02,R);ring(Y+.145,.02,R)
 for(const z of f?[-.45,-.9,-1.35]:[-.20,-.42,-.64,-.86,-1.08,-1.30,-1.52])k.rod([-x+.02,Y-.012,z],[x-.02,Y-.012,z],.009,f?4:7)
 if(!f)for(const q of [-.3,0,.3])k.rod([q,Y-.030,a],[q,Y-.030,b],.008,6)
 for(const s of [-1,1])for(const z of f?[-.1,-.9,-1.7]:[-.10,-.50,-.90,-1.30,-1.70])k.rod([s*(x-.02),Y-.012,z],[s*(x+.02),Y+.145,z],.008,f?4:7)
 for(const z of [a-.02,b+.02])for(const q of f?[0]:[-.36,0,.36])k.rod([q,Y-.012,z],[q,Y+.145,z+(z>-.5?.04:-.04)],.008,f?4:7)
 // Feet that clamp the drip rail.
 for(const s of [-1,1])for(const z of [-.22,-.90,-1.58]){k.tube(bend([[s*(x-.02),Y-.012,z],[s*(x+.13),Y-.03,z],[s*.800,1.075,z],[s*.802,1.020,z]],.06),f?.014:.012,f?4:8);if(!f){k.box(.012,.085,.058,[s*.806,1.055,z],.005);k.on('steel').at([s*.812,1.066,z],[0,0,-s*Q],()=>k.lathe([[.009,0],[.009,.006],[0,.007]],6));k.on('trim')}}
}
/** What it carries to camp: a crate, a duffel, a long roll of canvas, strapped down. */
function cargo(k){
 const f=k.far,Y=1.252
 k.bone('cargo',()=>{
  crate(k,[-.335,Y,-1.47],.44,.30,.44)
  sack(k,'canvas',[.16,Y+.082,-1.47],[.60,.165,.42],[-.14,.15]);sack(k,'olive',[-.02,Y+.080,-.90],[1.02,.160,.34],[-.27,.27])
  if(!f){for(const x of [-.29,.25])k.on('belt').box(.03,.004,.62,[x,Y+.004,-.90],.001);k.on('rope').tube(spline([[-.55,Y+.02,-1.16],[-.35,Y+.05,-1.14],[-.1,Y+.03,-1.17],[.2,Y+.06,-1.15],[.55,Y+.02,-1.17]],4),.008,6)}
 })
}
export function crate(k,p,w,h,d,dark){
 const f=k.far;k.at(p,[0,0,0],()=>{
  if(f){k.on(dark?'inwood':'wood').box(w,h,d,[0,h/2,0],.006);return}
  const t=.014,n=3,A=dark?'inwood':'wood',tint=()=>[0xa9743f,0xb07c46,0x9d6a38,0xb5814a][Math.floor(k.rnd()*4)]
  k.on(dark?'inblack':'black').box(w-.03,h-.02,d-.03,[0,h/2,0],.002)
  for(const s of [-1,1])for(let i=0;i<n;i++){const y=h*(i+.5)/n,g=h/n-.005;k.on(A,tint()).box(w-.010,g,t,[0,y,s*(d/2-.012)],.003);k.on(A,tint()).box(t,g,d-.010,[s*(w/2-.012),y,0],.003)}
  for(let i=0;i<5;i++)k.on(A,tint()).box(w-.008,t,(d-.01)/5-.004,[0,h-.006,-d/2+(i+.5)*d/5],.003)
  for(const s of [-1,1]){for(const e of [-1,1]){k.on(A,0x9a6634).box(.034,h+.006,.016,[e*(w/2-.017),h/2,s*(d/2+.001)],.003);k.box(.016,h+.006,.034,[e*(w/2+.001),h/2,s*(d/2-.017)],.003);k.box(w-.06,.032,.014,[0,e>0?h-.016:.016,s*(d/2+.001)],.003);k.box(.014,.032,d-.06,[s*(w/2+.001),e>0?h-.016:.016,0],.003);for(const y of [.014,h-.014])k.on('iron').box(.006,.006,.003,[e*(w/2-.017),y,s*(d/2+.010)],.001)}
   const L=hypot(w-.08,h-.06),a=Math.atan2(h-.06,w-.08);k.on(A,0xa56f3b).box(L,.028,.010,[0,h/2,s*(d/2+.001)],.003,[0,0,a*s]);const L2=hypot(d-.08,h-.06),b=Math.atan2(h-.06,d-.08);k.box(.010,.028,L2,[s*(w/2+.001),h/2,0],.003,[b*s,0,0])}
 })
}
export function sack(k,stuff,p,[w,h,d],straps,axis=0){
 const f=k.far,n=f?8:18,m=f?4:14,wob=Array.from({length:m+1},()=>Array.from({length:n},()=>1+(k.rnd()-.5)*.045))
 k.at(p,[0,axis,0],()=>{
  const sec=(t,g=0)=>{const x=(t-.5)*w,e=(1-abs(2*t-1)**5)**.5,tight=straps.reduce((s,q)=>s-.09*Math.exp(-(((x-q)/.03)**2)),1),i=Math.round(t*m);return Array.from({length:n},(_,j)=>{const a=j/n*2*PI,c=cos(a),s=sin(a),K=(abs(c)**2.8+abs(s)**2.8)**(-1/2.8)*(.42+.58*e)*tight*(g?1:wob[i][j]);return [x,max(-h/2,s*K*h/2)+(g?s*g:0),c*K*d/2+(g?c*g:0)]})}
  k.on(stuff).loft(Array.from({length:m+1},(_,i)=>sec(i/m)),{caps:true,flip:true})
  for(const q of straps){const t=q/w+.5;k.on('strap').loft([-.016,-.014,.014,.016].map((o,i)=>sec(t+o/w,i%3?.006:.001)),{flip:true});if(!f)k.on('chrome').box(.036,.028,.006,[q,.0,d/2*.93+.004],.003)}
  if(!f){k.on('strap').tube(bend([[-.07,h*.40,0],[-.06,h*.62,0],[.06,h*.62,0],[.07,h*.40,0]],.03),.008,6)}
 })
}
/** Side steps, wipers, window rubbers, the filler and the shelf for the can. */
function trims(k){
 const f=k.far
 k.both(()=>{k.on('bumper').box(.150,.050,1.26,[.875,-.372,-.012],.012);if(f)return;for(let i=0;i<3;i++)k.on('black').box(.018,.006,1.16,[.840+i*.036,-.346,-.012],.002);for(const z of [.45,-.05,-.50])k.on('frame').box(.30,.030,.040,[.68,-.375,z],.006)
  k.on('seal').bead(round(SIDE,0,4),cabin,RUBBER,{flip:true});k.on('seal').tube([[leanX(.468)+.003,.468,-.53],[leanX(.468)+.003,.468,-1.90]],.005,6)})
 if(f)return
 k.on('seal').bead(round(FRONTGLASS,0,4),screen,RUBBER)
 for(const [s,b] of [[1,'wiperL'],[-1,'wiperR']])k.bone(b,()=>{const p=WIPER[b],n=[0,sin(TILT),cos(TILT)],P=(u,v,h)=>add(screen(u,v),n,h);k.on('iron').at(p,[Q-TILT,0,0],()=>k.lathe([[.016,-.012],[.015,.010],[.008,.018],[0,.019]],12));k.tube([P(p[0],.030,.022),P(p[0]-.14,.055,.028),P(p[0]-.30,.085,.016)],.0045,6);k.on('black').tube([P(p[0]-.08,.074,.012),P(p[0]-.30,.088,.014),P(p[0]-.50,.098,.012)],.0055,6);k.tube([P(p[0]-.08,.067,.006),P(p[0]-.50,.091,.006)],.0035,5)})
 // Filler ahead of the rear arch, on the driver's side; its cap hangs from the pump's hand while it is open.
 const X=flank(FILL[2],FILL[1])[0]
 k.at([X,FILL[1],FILL[2]],[0,0,-Q],()=>{k.on('chrome').lathe([[.066,-.004],[.066,.003],[.060,.006],[.052,.002],[.046,-.012]],24);k.on('black').lathe([[.047,-.012],[.040,-.022],[.028,-.024],[.026,-.05],[0,-.05]].reverse(),20)
  k.bone('cap',()=>{k.on('chrome').lathe([[.040,-.016],[.041,.006],[.037,.014],[.012,.018],[0,.018]],24);k.box(.060,.012,.012,[0,.022,0],.004)})})
 // Shelf for the can on the other side.
 const S=-1,x0=flank(CAN[2],.2)[0];k.on('iron').box(.21,.012,.39,[-(x0+.105),CAN[1]-.007,CAN[2]],.003);k.box(.010,.050,.39,[-(x0+.206),CAN[1]+.012,CAN[2]],.003);for(const q of [-.185,.185]){k.box(.21,.040,.010,[-(x0+.105),CAN[1]+.008,CAN[2]+q],.003);k.tube([[-(x0+.01),CAN[1]-.14,CAN[2]+q*.8],[-(x0+.17),CAN[1]-.012,CAN[2]+q*.8]],.008,6)}
 k.on('strap').box(.004,.034,.39,[-(x0+.204),CAN[1]+.22,CAN[2]],.001);for(const q of [-.19,.19])k.box(.205,.034,.004,[-(x0+.104),CAN[1]+.22,CAN[2]+q],.001);k.on('chrome').box(.006,.044,.044,[-(x0+.207),CAN[1]+.22,CAN[2]],.002)
}
export const TILT=Math.atan2(W0[1]-W1[1],W1[0]-W0[0]),FILL=[.886,.080,-.640],CAN=[-.995,.030,-1.780],WIPER={wiperL:[.62,.497,.545],wiperR:[-.04,.497,.545]}
/** The glass, in one piece of its own. */
export function glass(k){
 const f=k.far,pane=(l,map,o)=>k.on('glass').panel(l,[],map,{r:0,deep:0,...o})
 pane(round(FRONTGLASS,0,2),(u,v)=>add(screen(u,v),[0,0,-.008]));k.bone('hatch',()=>pane(round(BACKGLASS,0,2),(u,v)=>add(hatch(u,v),[0,0,.010]),{flip:true}))
 k.both(()=>{pane(round(SIDE,0,2),(u,v)=>add(cabin(u,v),[-.012,0,0]),{dv:[.75],flip:true});k.bone('doorL',()=>pane(round(DOOR.pane,0,2),(u,v)=>add(cabin(u,v),[-.012,0,0]),{dv:[.75],flip:true}))})
}
export function outside(k){shell(k);nose(k);doors(k);tail(k);bumpers(k);rack(k);cargo(k);trims(k)}
