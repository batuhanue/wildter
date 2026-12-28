// The outside of the truck. The measures come from the side view of the reference: 328 of its pixels are a metre.
import {curve,round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from './kit.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
/** Height of the bonnet's side edge. */
export const top=curve([[-3,.483],[.515,.483],[.9,.472],[1.25,.450],[1.55,.418],[1.70,.388]])
// Over the shoulder: [share of the measure past the swage line, how far out, how high of what is left].
const CREST=[[0,.883,0,0],[.2,.880,.33,0],[.4,.866,.68,0],[.6,.838,.905,.1],[.76,.806,.966,.3],[.88,.762,.990,.65],[1,.704,1,1]]
const low=curve([[-.42,.842],[-.335,.858],[-.22,.874],[-.02,.884],[.2,.886],[.283,.883]]),SW=.283,NOSE=1.685,NR=.115,TAIL=-1.985,TR=.035
/** Half the face between its rounded corners; half the bonnet. */
const FX=.786,HX=.700,WIDE=z=>.050*clamp((1.70-z)/1.15,0,1)
export const BELT=.463,FACE=NOSE+NR,BACK=TAIL-TR,SILL=-.335
/** The middle of the fifth wheel. */
export const SPARE=[-.245,.300,BACK-.230]
/** The flank: u along the truck, v up it; past the swage line v runs over the shoulder. */
export function flank(u,v){
 const z=clamp(u,TAIL,NOSE),h=z>.5?top(z)-SW:.2;let x,y=v
 if(v<=SW)x=low(v)-.0075*smooth(SW-.001,SW-.011,v)*smooth(SW-.13,SW-.02,v)+.008*smooth(.011,.001,v)*smooth(-1.56,-1.64,z);else{const w=(v-SW)/.3,P=CREST;let i=0;while(i<P.length-2&&w>P[i+1][0])i++
  const a=P[max(0,i-1)],b=P[i],c=P[i+1],d=P[min(P.length-1,i+2)],t=(w-b[0])/(c[0]-b[0]),H=q=>{const m0=(c[q]-a[q])/(c[0]-a[0])*(c[0]-b[0]),m1=(d[q]-b[q])/(d[0]-b[0])*(c[0]-b[0]),s=t*t,r=s*t;return (2*r-3*s+1)*b[q]+(r-2*s+t)*m0+(-2*r+3*s)*c[q]+(r-s)*m1};const e=H(3);x=H(1)+e*WIDE(z)+.014*e*smooth(1.25,NOSE,z);y=SW+H(2)*h}
 x-=.014*smooth(1.25,NOSE,z)+.012*smooth(-1.4,TAIL,z)
 if(u>NOSE){const a=min(Q,(u-NOSE)/NR),X=FX;if(x>X)x=X+(x-X)*cos(a);if(y>.352)y=.352+(y-.352)*(.42+.58*cos(a));return [x,y,NOSE+NR*sin(a)]}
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
const LIP=.336
/** Half the raised field of the bonnet, narrower to the front; and the bonnet drawn so that its lines follow the field's edge. */
const FIELD=z=>lerp(.500,.372,clamp((z-.58)/1.04,0,1)),S0=[0,.44,.452,.464,.476,HX],lid=(s,v)=>{const w=FIELD(min(v,1.70)),g=1+WIDE(min(v,1.70))/HX,K=[0,(w-.012)/g,(w-.004)/g,(w+.004)/g,(w+.012)/g,HX],a=abs(s);let i=0;while(i<4&&a>S0[i+1])i++;return bonnet(Math.sign(s)*(K[i]+(a-S0[i])/(S0[i+1]-S0[i])*(K[i+1]-K[i])),v)}
export function bonnet(u,v){
 const N=1.70,z=min(v,N),e=top(z),c=1-(u/HX)**2,X=u*(1+WIDE(z)/HX),w=FIELD(z),field=smooth(w+.012,w-.012,abs(X))*.0145*smooth(1.624,1.600,z)*smooth(.552,.640,z);let y=e+.004+.024*c+field
 if(v>N){const a=min(Q,(v-N)/.09);y=lerp(y,LIP,1-cos(a)**.82);return [X,y,N+(.096+.008*c)*sin(a)**.88]}
 return [X,y,z]
}
const RB=.785,RF=.275,RR=-1.960,RC=(RF+RR)/2,RH=(RF-RR)/2,RY=1.032
const CROWN=curve([[RR,.122],[-1.6,.132],[-.8,.136],[-.2,.126],[.08,.108],[RF,.086]])
export function roof(u,v){
 const a=max(0,1-abs(u/RB)**6)**.70,b=max(0,1-abs((v-RC)/RH)**11)**.70,h=CROWN(v)
 const rib=[-.44,-.22,0,.22,.44].reduce((s,x)=>s+smooth(.035,.018,abs(u-x)),0)*smooth(-.42,-.36,v)*smooth(.17,.11,v)
 return [u,RY+.001+h*a*b+.010*(1-(u/RB)**2)*a*b+.006*rib*min(1,a*b*1.4),v]
}
// Wheel openings: the edge of the arch, front and back.
const ARCH=[[[1.728,-.172],[1.485,.112,.17],[1.025,.112,.15],[.750,SILL]],[[-.719,SILL],[-.951,.110,.16],[-1.478,.110,.17],[-1.705,-.262]]]
export const arch=(k,seg=5)=>{const p=ARCH[k],q=round(p,0,seg);return q}
const DU=(a,b,s)=>{const o=[];for(let v=Math.ceil(a/s)*s;v<b;v+=s)o.push(v);return o}
const UPV=[-.2,-.06,.0,.012,.08,SW-.11,SW-.05,SW-.022,SW-.011,SW-.006,SW-.001,SW+.004,.318,.348,.378,.408,.436,.466,.498,.53,.56]
export const DOOR={a:.503,b:-.523,sill:-.222,line:[[.503,-.222,.02],[.503,.455],[.452,.480],[.205,1.000,.02],[-.523,1.000,.03],[-.523,-.222,.03]],pane:[[.385,.500,.012],[.176,.963,.012],[-.480,.963,.03],[-.480,.500,.03]],split:.115}
export const SIDE=[[-.655,.545,.045],[-.655,.968,.045],[-1.742,.968,.05],[-1.815,.545,.05]]
export const BACKGLASS=[[-.60,.535,.04],[.60,.535,.04],[.575,.955,.04],[-.575,.955,.04]],FRONTGLASS=[[-.757,.082,.040],[.757,.082,.040],[.716,SCREEN-.050,.040],[-.716,SCREEN-.050,.040]]
const RUBBER=[[-.012,-.004],[-.012,.007],[-.004,.012],[.008,.011],[.014,.005],[.014,-.004]]

function shell(k){
 const f=k.far,seg=f?2:7,du=f?[]:DU(-2,1.68,.16),dv=f?[.1,SW,.38,.44,.5]:UPV,turn=f?[NOSE,NOSE+.09]:[NOSE,NOSE+.03,NOSE+.06,NOSE+.09,NOSE+.12,NOSE+.15]
 k.both(()=>{
  // Front wing, round the corner to the face, and over the shoulder to the bonnet.
  k.on('paint').panel([[.509,SILL+.005],...arch(0,seg).reverse(),[1.752,-.166],[FACEU,-.13],[FACEU,.583],[.533,.583],[.509,.555]],[],flank,{du:[...du,...turn],dv,flip:true,raw:p=>p[0]>FACEU-.002})
  // Rear quarter below the belt, round the corner to the tailgate.
    // Sill between the arches.
  k.panel([[.503,SILL+.005],[-.523,SILL+.005],[-.523,-.228],[.503,-.228]],[],flank,{du,dv,flip:true})
  // Hardtop: post, long window, back corner.
  const CU=(y,x)=>x-leanX(y)+rearZ(y)+.07*(2-Q)
  k.on('cream').panel([[-.529,BELT+.003],[-.529,1.03],[CU(1.03,.6715),1.03],[CU(BELT,.7155),BELT+.003]],[round(SIDE,0,f?1:4)],cabin,{du:[...du,...f?[]:[-1.92,-1.94,-1.96,-1.98,-2.00,-2.02]],dv:[.6,.75,.9],flip:true,deep:.03,r:.005})
  // Front pillar.
  k.on('paint').panel([[.509,.490],[.527,.487],[.262,1.032],[-.523,1.032],[-.523,1.004],[.208,1.004]],[],cabin,{du,dv:[.6,.75,.9],flip:true,deep:.02,r:.003})
  // The black of the wheel wells.
  for(const i of [0,1]){const e=arch(i,f?2:6),o=grow(e,.012,true),s=o[0][0]*0,x=[.872,.72,.50];k.on('black').loft(x.map(X=>o.map(([z,y])=>[X,y+.028,z])),{closed:false,flip:true});if(!f)k.panel([[i?-.70:.64,SILL-.02],...o.map(([z,y])=>[z,y+.03]),[i?-1.74:1.735,i?-.262:-.172]].filter((p,n,l)=>!n||hypot(p[0]-l[n-1][0],p[1]-l[n-1][1])>.004),[],(u,v)=>[.50,v,u],{flip:true,r:0,deep:0})}
 })
 // Rear quarter below the belt, round the corner to the tailgate; on the driver's side with the hole of the filler.
 {const RU=TAIL-TR*Q-.108,quarter=hole=>k.on('paint').panel([[-.529,SILL+.005],[-.529,BELT],[RU,BELT],[RU,-.250],[-1.75,-.262],...arch(1,seg).reverse()],hole,flank,{du:[...du,TAIL,TAIL-TR*.4,TAIL-TR*.8,TAIL-TR*1.2,TAIL-TR*Q],dv,flip:true})
  quarter(f?[]:[disc(FILL[2],FILL[1],.0565,28)]);k.other(()=>quarter([]))}
 // Flares: a broad band of rubbery black that stands out over the tyre.
 k.both(()=>{for(const i of [0,1]){
  const e=arch(i,f?2:9),X=(p,q)=>flank(p[0],clamp(p[1],-.34,SW))[0]+q,P=[[.0,-.030],[-.003,.046],[.001,.056],[.010,.061],[.026,.059],[.052,.046],[.074,.028],[.082,.014],[.083,-.006]]
  k.on('trim').loft((f?[P[0],P[2],P[5],P[8]]:P).map(([d,q])=>grow(e,d,true).map((p,n)=>[X(e[n],q),p[1],p[0]])),{closed:false})
  if(!f)for(let n=3;n<e.length-2;n+=6){const p=grow(e,.040,true)[n];k.on('black').at([X(e[n],.051),p[1],p[0]],[0,Q,0],()=>k.lathe([[.0055,0],[.005,.003],[0,.004]],6,[0,0,0],[Q,0,0]))}
 }})
 // Bonnet, cowl and screen frame.
 const E=1.70+.09*Q
 k.bone('hood',()=>{k.faint(()=>k.on('paint').panel([[-HX,.548],[HX,.548],[HX,E-.012],[HX-.008,E],[-HX+.008,E],[-HX,E-.012]],f?[]:[-1,1].flatMap(s=>[0,1,2,3,4,5,6].map(i=>rect(s*(.587+(i-3)*.0225)-.0058,.705,s*(.587+(i-3)*.0225)+.0058,.892,.0054,3))),lid,{du:f?[-.44,0,.44]:[-.476,-.464,-.452,-.44,-.3,-.15,0,.15,.3,.44,.452,.464,.476],dv:f?[1.2,1.7]:[.575,.60,.63,.8,1,1.2,1.4,1.55,1.60,1.608,1.616,1.624,1.66,1.70,1.72,1.74,1.76,1.78,1.80,1.82],flip:true,deep:.012,r:.0042}))
  if(!f)for(const s of [-1,1])k.on('black').panel(rect(s*.587-.082,.695,s*.587+.082,.902,.01,1),[],(u,v)=>add(lid(u,v),[0,-.0055,0]),{du:[],dv:[.8],flip:true,r:0,deep:0})})
 // Its inside: the skin again, a pressed frame that stiffens it, the latch, and the rod that holds it up (drawn out as it opens).
 k.bone('hood',()=>{const low=d=>(u,v)=>{const p=bonnet(u,v);return [p[0],p[1]-d,p[2]]};k.on('inpaint').panel(rect(-.6985,.549,.6985,1.794,.004,1),[],(u,v)=>{const p=bonnet(u,v);return [p[0],p[1]-.007,p[2]-.006]},{du:f?[0]:[-.5,-.3,0,.3,.5],dv:f?[1.70]:[.7,.9,1.1,1.3,1.5,1.70,1.74,1.77],r:0,deep:0})
  if(f)return;k.panel(rect(-.665,.590,.665,1.675,.03,3),[[-.605,.660,-.050,1.090],[.050,.660,.605,1.090],[-.605,1.170,-.050,1.600],[.050,1.170,.605,1.600]].map(q=>rect(...q,.05,4)),low(.032),{du:[-.5,-.3,0,.3,.5],dv:[.7,.9,1.1,1.3,1.5],r:.006,deep:.017})
  k.on('steel').box(.060,.030,.030,[0,bonnet(0,1.62)[1]-.045,1.62],.005);k.on('steel').rod([0,bonnet(0,1.62)[1]-.05,1.62],[0,bonnet(0,1.62)[1]-.10,1.62],.008,8)})
 if(!f){k.on('inpaint');k.both(()=>{k.box(.24,.012,.20,[.690,.330,1.665],.003);const y=x=>bonnet(x,1.66)[1]-.017;k.on('inpaint').quad([.530,.330,1.672],[.697,.330,1.672],[.697,y(.697),1.672],[.530,y(.530),1.672]);k.quad([.697,.330,1.672],[.697,.330,1.40],[.697,y(.697),1.40],[.697,y(.697),1.672]);k.on('black').box(.44,.060,.010,[.505,-.070,1.752],.002);k.on('paint').quad([.690,.330,1.768],[.800,.330,1.768],[.800,.360,1.768],[.690,.360,1.768]);k.on('inpaint')})}
 if(!f){const a=[.655,top(1.40)-.035,1.40],b=[.655,bonnet(.655,1.22)[1]-.040,1.22];k.link('prop',a,b,()=>k.on('steel').rod(a,b,.0065,8))}
 k.on('paint').panel([[-.80,.499],[.80,.499],[.80,.543],[-.80,.543]],[],(u,v)=>[u,.483+.024*(1-(u/.8)**2),v],{du:f?[0]:[-.5,-.25,0,.25,.5],flip:true,deep:.02,r:.003})
 k.panel([[-.833,0],[.833,0],[.772,SCREEN],[-.772,SCREEN]],[round(FRONTGLASS,0,f?1:4)],screen,{deep:.035,r:.005,flip:false})
 // The face: a painted frame round the black grille.
 {const g=f?1:5,top_=[.38,.405,.43,.46,.49,.52,.55,.583].map(v=>flank(FACEU,v)).map(p=>[p[0],p[1]+.003]).filter(p=>p[1]>.3552&&p[0]>HX-.006),a=[[FX,.355],...top_,[top_.at(-1)[0],.341],[.754,.341,.05],[.754,.013,.055]],R=round([[-FX,-.13],[FX,-.13],...a,...a.map(([x,y,q])=>[-x,y,q]).reverse()],0,g)
  k.panel(R,f?[]:[-1,1].flatMap(s=>[[.325,.477],[.492,.690]].map(([p,q])=>rect(s>0?p:-q,-.084,s>0?q:-p,-.058,.005,2))),face,{du:f?[0]:[-.5,-.25,0,.25,.5],dv:f?[]:[.29,.32],deep:.05,r:.009,seg:3,raw:p=>abs(p[0])>FX-1e-4||p[1]>.3515})}
 if(f)k.on('black').quad([-.75,.01,1.74],[.75,.01,1.74],[.75,.34,1.74],[-.75,.34,1.74])
 // Roof with its drip rail.
 k.on('cream').panel(rect(-RB,RR,RB,RF,.05,f?1:4),[],roof,{du:f?[-.76,-.68,-.45,.45,.68,.76]:[-.779,-.768,-.752,-.730,-.70,-.66,-.60,-.50,-.465,-.415,-.3,-.245,-.195,-.1,-.025,.025,.1,.195,.245,.3,.415,.465,.50,.60,.66,.70,.730,.752,.768,.779],dv:f?[-1.93,-1.82,-1.5,-.4,.1,.22]:[-1.952,-1.938,-1.918,-1.89,-1.85,-1.79,-1.7,-1.4,-1.1,-.8,-.6,-.42,-.36,-.2,-.05,.05,.12,.17,.205,.232,.252,.266],flip:true,deep:.0,r:0})
 k.loft([[0,.002],[.007,.001],[.010,-.004],[.009,-.012],[-.004,-.016],[-.03,-.010]].map(([d,y])=>grow(rect(-RB,RR,RB,RF,.05,f?1:4),d).map(([x,z])=>[x,RY+y,z])),{flip:false})
 if(!f)seams(k)
}
/** The joints between the pressed sheets: a fine dark line that lies on the skin. */
function seams(k){k.faint(()=>k.both(()=>{
 const run=(map,p,w=.0016)=>k.on('ink').loft([-w,w].map(d=>p.map(([u,v],i)=>{const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,q=map(u-(b[1]-a[1])/l*d,v+(b[0]-a[0])/l*d),h=1e-3,A=map(u+h,v),B=map(u-h,v),C=map(u,v+h),D=map(u,v-h),m=[0,1,2].map(j=>A[j]-B[j]),n=[0,1,2].map(j=>C[j]-D[j]),c=[n[1]*m[2]-n[2]*m[1],n[2]*m[0]-n[0]*m[2],n[0]*m[1]-n[1]*m[0]],L=hypot(...c)||1;return add(q,c,.0007/L)})),{closed:false,flip:true})
 const down=(u,a,b)=>[...UPV.filter(v=>v>a+.006&&v<b-.006),a,b].sort((x,y)=>y-x).map(v=>[u,v])
 run(flank,down(1.747,-.150,.575));run(flank,down(-1.905,-.246,BELT-.004))
}))}
const FACEU=NOSE+NR*Q,face=(u,v)=>[u,v,FACE+.012*(1-(u/FX)**2)]
function nose(k){
 const f=k.far
 if(!f){
  const slots=[];for(const y of [.311,.2755,.240,.111,.0755,.040])for(let i=0;i<6;i++)slots.push(rect((i-2.5)*.160-.0725,y-.0132,(i-2.5)*.160+.0725,y+.0132,.0125,3))
  k.on('grille').panel(rect(-.750,.017,.750,.345,.05,4),[...slots,rect(-.482,.138,.482,.214,.006,2),disc(-.61,.180,.119,36),disc(.61,.180,.119,36)],(u,v)=>[u,v,1.771],{deep:.026,r:.0055,seg:2})
  k.on('black').plate(rect(-.752,.012,.752,.347,.05,3),[],{deep:.004,r:0,at:[0,0,1.728]})
  k.on('grille').box(.970,.074,.014,[0,.176,1.756],.005)
  // The radiator behind the slots.
  for(let i=0;i<31;i++)k.on('iron').box(.004,.30,.008,[-.45+i*.03,.18,1.738],.001)
 }
 k.both(()=>{
  // Round lamp: a dished black ring, the polished rim, the reflector and a ribbed glass. Amber beside it.
  k.at([.61,.180,1.752],[Q,0,0],()=>{
   if(!f){k.on('grille').lathe([[.1185,.004],[.1200,.026],[.1260,.0275],[.1330,.022],[.1365,.0185]].reverse(),40);k.on('black').lathe([[.119,.012],[.112,-.01],[.02,-.03]].reverse(),28)}
   k.on('chrome').lathe([[.1165,.004],[.1175,.028],[.1140,.038],[.1080,.0415],[.1020,.0385],[.0990,.030],[.0985,.022]],f?16:44)
   if(f)k.on('lamp').lathe([[.0985,.022],[.083,.0415],[.040,.0545],[0,.057]],16)
  })
  if(!f)k.at([.61,.180,1.752],[0,0,0],()=>glassy(k,.0985,[[0,.057],[.018,.0565],[.040,.0545],[.064,.049],[.083,.0415],[.0945,.0335],[.0985,.022]]))
  k.on('amber').box(.142,.058,.020,[.401,.176,1.772],.007);if(!f){k.on('amber',0xb85f0c).box(.112,.036,.006,[.401,.176,1.7815],.003);for(const s of [-1,1])k.on('steel').at([.401+s*.0625,.176,1.7822],[Q,0,0],()=>k.lathe([[.0045,0],[.004,.0015],[0,.002]],8))}
 })
 text(k,'WILDTER',[0,.176,f?1.757:1.763],.047,.0805,'inchrome',f?0:.011)
}
/** The glass of a round lamp: ribs up and down with their own light each, a darker sky half above, the bright foot of the reflector below, the shield of the bulb in the middle. */
export function glassy(k,r,prof,n=11){
 const Z=q=>{for(let i=0;i<prof.length-1;i++)if(q<=prof[i+1][0])return lerp(prof[i][1],prof[i+1][1],(q-prof[i][0])/(prof[i+1][0]-prof[i][0]||1));return prof[prof.length-1][1]}
 const tone=(x,y)=>{const a=y/r,b=x/r,q=.60+.26*smooth(.15,-.75,a)-.13*smooth(.05,.55,a)+.10*smooth(.80,.97,hypot(a,b))+.05*Math.cos(b*7);return q}
 const shade=q=>{const c=[222,226,220].map((v,i)=>Math.round(clamp(v*q+(i===2?6:0),0,255)));return c[0]*65536+c[1]*256+c[2]}
 const w=2*r/n,rows=[-.62,-.30,0,.30,.62].map(v=>v*r);k.g++;const g=k.g
 for(let i=0;i<n;i++){const x0=-r+i*w,x1=x0+w,E=x=>Math.sqrt(max(0,r*r-x*x)),lift=t=>.0016*(1-(2*t-1)**2)
  for(let j=0;j<=rows.length;j++){const lo=j?rows[j-1]:-1,hi=j<rows.length?rows[j]:1,cut=(x,y)=>clamp(y,-E(x),E(x)),M=3
   for(let q=0;q<M;q++){const a=x0+w*q/M,b=x0+w*(q+1)/M,p=(x,y,t)=>{const Y=cut(x,y);return [x,Y,Z(min(r,hypot(x,Y)))+lift(t)]},A=p(a,lo,q/M),B=p(b,lo,(q+1)/M),C=p(b,hi,(q+1)/M),D=p(a,hi,q/M);if(abs(A[1]-D[1])+abs(B[1]-C[1])<1e-5)continue
    k.on('lamp',shade(tone((x0+x1)/2,(A[1]+B[1]+C[1]+D[1])/4)*((i%2)?1.05:.95)));k.g=g+i;if(abs(A[1]-D[1])<1e-6)k.tri(A,B,C);else if(abs(B[1]-C[1])<1e-6)k.tri(A,B,D);else k.quad(A,B,C,D)}}}
 k.g=g+n
 k.on('lamp',0x8f9694).panel(disc(0,-.004,r*.20,16),[],(u,v)=>[u,v,Z(hypot(u,v))+.0024],{r:.001,deep:.002});k.on('lamp',0xf1efe2).panel(rect(-r*.30,-r*.36,r*.30,-r*.24,r*.055,3),[],(u,v)=>[u,v,Z(hypot(u,v))+.0024],{r:.001,deep:.002})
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
  // Mirror on a chromed arm: its back is drawn to a point, as if it were folded from one sheet.
  const J=[.990,.522,.225];k.on('chrome').tube(bend([[.858,.436,.310],[.905,.462,.300],[J[0]-.012,J[1]-.012,J[2]+.052]],.03),.0075,10);k.box(.016,.012,.086,[.852,.436,.300],.005,[0,0,-.7]);k.lathe([[.013,-.004],[.013,.006],[.008,.012],[0,.013]],14,[.862,.442,.310],[0,0,-.7])
  k.at(J,[0,-.16,0],()=>{const o=rect(-.068,-.064,.068,.064,.020,5),ring=(g,z)=>grow(o,-g).map(([x,y])=>[x,y,z]),tip=o.map(([x,y])=>[x*.16,y*.16-.004,.058]);k.on('chrome').loft([ring(.003,-.022),ring(0,-.019),ring(0,-.004),ring(.0025,.002),o.map(([x,y])=>[lerp(x,x*.16,.45),lerp(y,y*.16-.004,.45),.033]),tip],{caps:true})
   k.on('mirror').plate(rect(-.060,-.056,.060,.056,.015,4),[],{deep:.002,r:.001,at:[0,0,-.0205],rot:[0,PI,0]});k.on('black').plate(rect(-.066,-.062,.066,.062,.019,4),[],{deep:.002,r:.001,at:[0,0,-.0195],rot:[0,PI,0]})})
 }))
 // On the quarter: axe in its sheath and clamps on the driver's side.
 if(f){k.on('wood').box(.022,.026,.62,[.905,.375,-1.42],.004);k.on('strap').box(.03,.16,.13,[.905,.34,-1.09],.01);return}
 const X=z=>flank(z,.372)[0],ax=X(-1.3)+.034,hoop=(z,y,h,w)=>Array.from({length:12},(_,i)=>{const a=i/12*2*PI;return [ax+cos(a)*w,y+sin(a)*h,z]})
 k.on('wood',0xb08a55).loft([[-1.792,.374,.018,.012],[-1.780,.373,.0225,.0145],[-1.745,.374,.0225,.0145],[-1.700,.378,.0190,.0130],[-1.560,.386,.0160,.0115],[-1.400,.384,.0160,.0115],[-1.250,.379,.0165,.0115],[-1.100,.381,.0180,.0120],[-1.030,.386,.0200,.0125],[-.80,.388,.0200,.0125]].map(q=>hoop(...q)),{caps:true})
 k.on('strap',0x9a5a36).loft([[-1.012,.3865,.0205,.0130],[-1.008,.3865,.0240,.0165],[-.905,.3875,.0250,.0175],[-.900,.3875,.0215,.0140]].map(q=>hoop(...q)))
 k.at([ax,.352,-.858],[0,Q,0],()=>{ // seen from the side: ahead is to the left
  const head=[[-.055,.108,.014],[.040,.108,.014],[.044,.030,.03],[.070,-.075,.06],[.086,-.132,.012],[.0,-.150,.09],[-.080,-.128,.012],[-.062,-.060,.05],[-.050,.030,.03]].map(([x,y,r])=>[-x,y,r]),l=round(head,0,4)
  k.on('strap',0x4f3b32).plate(l,[],{deep:.034,r:.008,at:[0,0,.017],back:true,seg:3});for(const e of grow(round(head,0,3),-.009))k.on('strap',0x8a6a4e).box(.0035,.0035,.002,[e[0],e[1],.0178],.0008)
  k.on('strap',0x3f2f28).box(.106,.020,.040,[.006,.006,0],.004);k.on('steel').box(.022,.026,.004,[.006,.006,.0215],.002);k.on('strap',0x3f2f28).box(.013,.014,.004,[.006,.006,.0225],.001)
 })
 k.at([X(-1.59),.352,-1.590],[0,0,0],()=>{k.on('iron').box(.010,.120,.030,[.004,-.004,0],.003);k.box(.034,.010,.030,[.020,.052,0],.003);k.box(.008,.084,.030,[.052,.020,0],.003);k.box(.050,.008,.030,[.028,-.016,0],.003);k.box(.016,.030,.024,[.012,-.050,0],.004,[0,0,.35]);k.on('steel').rod([.034,.058,0],[.034,.068,0],.006,8);k.lathe([[.006,0],[.006,.003],[0,.005]],8,[.009,-.046,.0],[0,0,-Q])})
 // Side lamps, name in chrome, aerial.
 k.both(()=>{for(const [z,y,c] of [[1.632,.205,'amber'],[-1.818,.140,'red']]){const x=flank(z,y)[0];k.on('steel',0xb9b4a4).box(.010,.054,.112,[x+.002,y,z],.005);k.on(c).box(.016,.038,.096,[x+.0055,y,z],.006);k.on(c,c==='red'?0x8f0f0c:0xb85f0c).box(.004,.022,.074,[x+.0135,y,z],.0015)}})
 k.faint(()=>{script(k);k.other(()=>script(k,-1))})
 k.at([.80,top(.70)+.004,.700],[0,0,0],()=>{k.on('chrome').lathe([[.018,-.006],[.017,.006],[.008,.014],[.005,.030],[0,.032]],14);k.tube([[0,.02,0],[0,.20,-.004],[-.002,.38,-.012]],q=>.0028-.0016*q,6)})
}
// The name in one stroke of wire, as it was written on wings: W i l d t e r.
function script(k,way=1){
 const P=[[[0,.9],[.1,.95],[.14,.1],[.30,.75],[.34,.1],[.56,1]],[[.60,.55],[.62,.08],[.72,.2],[.86,1.05],[.80,1.1],[.80,.12],[.90,.1],[1.0,.3]],[[1.16,.5],[1.02,.5],[1.0,.12],[1.14,.12],[1.26,1.1],[1.22,.15],[1.34,.15],[1.44,.95],[1.40,.12],[1.52,.12]],[[1.52,.12],[1.66,.45],[1.58,.55],[1.54,.2],[1.66,.08],[1.78,.45],[1.84,.42],[1.84,.1]],[[1.36,.68],[1.54,.70]],[[-.02,-.08],[.9,-.12],[1.95,-.02]]]
 const at=x=>way>0?.885-x*.115:.660+x*.115;k.on('chrome');for(const l of P)k.tube(spline(l.map(([x,y])=>{const z=at(x);return [flank(z,.215)[0]+.004,.190+y*.042+x*.004,z]}),4),.0026,5);k.box(.004,.005,.005,[.8885,.236,at(.61)],.001)
}
/** What the tailgate carries over from the flank: the swage line and the foot that stands out a little. */
const gate=(u,v)=>[u,v,BACK+.0065*smooth(SW-.001,SW-.011,v)*smooth(SW-.13,SW-.02,v)-.007*smooth(.011,.001,v)-.004*smooth(SW-.001,SW+.012,v)]
const bulge=(y,h=.022)=>(u,v)=>[u,v,h-1.6*(u*u)-1.2*(v-y)**2]
function tail(k){
 const f=k.far,LY=.152,RY_=-.058
 // The skirt under the tailgate, behind the bumper.
 k.on('paint').quad([.80,-.110,BACK+.012],[-.80,-.110,BACK+.012],[-.80,-.250,BACK+.012],[.80,-.250,BACK+.012])
 k.both(()=>{
  // Lamp cluster: one tall lens with round ends, amber over red, the white one let in at the foot; reflector below.
  k.at([.800,LY,BACK],[0,PI,0],()=>{
   if(f){k.on('red').box(.092,.262,.02,[0,0,.008],.004);k.on('amber').box(.086,.08,.024,[0,.09,.008],.004);k.on('red').box(.078,.056,.016,[0,RY_-LY,.007],.004);return}
   const R=rect(-.0455,-.1335,.0455,.1335,.036,6),I=grow(R,-.0055),cut=(y0,y1)=>I.map(([x,y])=>[x,clamp(y,y0,y1)]).filter((p,i,l)=>{const q=l[(i+l.length-1)%l.length];return hypot(p[0]-q[0],p[1]-q[1])>1e-4})
   k.on('black').panel(R,[I],(u,v)=>[u,v,.013],{deep:.016,r:.004,seg:2});const o={du:[-.028,-.014,0,.014,.028],r:.0045,deep:.016,seg:2}
   k.on('amber').panel(cut(.0425,1),[],bulge(.085,.021),{...o,dv:[.07,.10]});k.on('red').panel(cut(-1,.0415),[rect(-.031,-.121,.031,-.058,.027,6)],bulge(-.040,.021),{...o,dv:[-.10,-.04,0]});k.on('clear').panel(rect(-.0295,-.1195,.0295,-.0595,.0255,6),[],bulge(-.09,.0195),{...o,du:[-.012,.012],dv:[-.09]})
   for(let i=1;i<9;i++)k.faint(()=>{const x=-.040+i*.010,h=clamp(Math.sqrt(max(0,.036**2-max(0,abs(x)-.0095)**2)),0,.036)-.036;k.on('amber',0xb85f0c).box(.0016,.078+h,.002,[x,.085+h/2,.0212-1.6*x*x],.0005);if(abs(x)>.031||1)k.on('red',0x8f0f0c).box(.0016,.094,.002,[x,-.006,.0205-1.6*x*x],.0005)})
   k.on('steel',0xb9b4a4).box(.090,.068,.010,[0,RY_-LY,.004],.006);k.on('red').box(.074,.052,.014,[0,RY_-LY,.007],.005);for(let i=0;i<5;i++)k.on('red',0x8f0f0c).box(.064,.0016,.002,[0,RY_-LY-.018+i*.009,.0145],.0005)
  })
 })
 // Tailgate: lower half swings with the spare; the pressed field for a plate, its lamp, hinge arms.
 k.bone('gate',()=>{
  const PL=rect(.240,.046,.606,.246,.036,5)
  k.on('paint').panel(round([[-.727,-.112],[.727,-.112],[.727,BELT],[-.727,BELT]],.015,f?1:3),f?[]:[PL],gate,{du:f?[]:[-.6,-.3,0,.3,.6],dv:f?[]:[.0,.012,SW-.13,SW-.06,SW-.022,SW-.011,SW-.006,SW-.001,SW+.012],flip:true,deep:.055,r:.005})
  if(!f){const z=(g,d)=>grow(PL,-g).map(([x,y])=>[x,y,BACK+d]);k.on('paint').loft([z(-.001,-.0005),z(.003,.002),z(.007,.010),z(.012,.0125)],{flip:false});k.panel(grow(PL,-.0118),[],(u,v)=>[u,v,BACK+.0125],{flip:true,r:0,deep:0})
   k.at([.436,.292,BACK-.004],[0,PI,0],()=>{k.on('chrome').panel(rect(-.088,-.020,.088,.020,.007,3),[],(u,v)=>[u,v,.026-.20*max(0,v)],{deep:.030,r:.005,seg:2});k.on('dome').box(.120,.004,.016,[0,-.0205,.012],.001)})
   k.on('chrome').box(.030,.056,.012,[-.655,.355,BACK-.006],.004)}
  // Carrier: two arms from the corner hinges to the plate behind the wheel, a brace between them.
  const H=-.800,Z=BACK-.040,D=SPARE[2]+.052;k.on('trim')
  k.tube(bend([[H,.390,Z],[-.56,.390,Z],[-.36,.340,D+.012]],.06),.0165,10);k.tube(bend([[H,-.060,Z],[-.52,-.060,Z],[-.34,.18,D+.012]],.06),.0165,10);k.tube([[-.70,-.052,Z],[-.56,.060,Z-.006]],.0125,8);k.tube(bend([[.02,.10,BACK],[.0,.12,BACK-.05],[-.12,.20,D+.012]],.04),.0125,8)
  if(!f){k.on('iron').at([SPARE[0],SPARE[1],D+.030],[-Q,0,0],()=>k.lathe([[0,-.004],[.112,-.004],[.116,.004],[.112,.014],[.056,.020],[.049,.030],[.049,.085],[0,.085]],22))
   for(const y of [.390,-.060]){k.on('trim').box(.036,.070,.074,[H-.018,y,Z+.012],.008);k.on('steel').rod([H-.024,y-.046,Z-.020],[H-.024,y+.046,Z-.020],.009,10);for(const e of [-.018,.018])k.lathe([[.0065,0],[.0055,.004],[0,.005]],6,[H-.036,y+e,Z+.022],[0,0,Q])}}
  // Ladder.
  ladder(k)
 })
 k.bone('hatch',()=>{
  k.on('cream').panel([[-.7115,BELT+.012],[.7115,BELT+.012],[.668,1.022],[-.668,1.022]],[round(BACKGLASS,0,f?1:5)],hatch,{du:f?[]:[-.3,0,.3],flip:true,deep:.03,r:.005})
  if(!f){k.on('seal').bead(round(BACKGLASS,0,5),hatch,RUBBER,{flip:true});k.on('chrome').box(.085,.014,.020,[-.02,.500,rearZ(.5)-.010],.005);for(const s of [-1,1])k.on('iron').box(.06,.02,.02,[s*.45,1.018,rearZ(1.018)-.004],.004)}
 })
}
function ladder(k){
 const f=k.far;k.on('trim');const xs=[.640,.418],z=y=>y>BELT?rearZ(y)-.050:BACK-.050,R=.0155
 for(const x of xs)k.tube(bend([[x,-.082,BACK],[x,-.076,z(0)],[x,.44,z(.44)],[x,.470,z(.47)]],.03),R,f?5:10)
 for(const y of [-.030,.060,.424])k.rod([xs[0],y,z(y)],[xs[1],y,z(y)],.0125,f?5:9)
 if(!f)for(const x of xs)k.on('iron').at([x,-.082,BACK-.001],[-Q,0,0],()=>k.lathe([[0,.006],[.020,.006],[.024,.002],[.024,-.002]].reverse(),12))
 k.on('trim').bone('hatch',()=>{for(const x of xs)k.tube(bend([[x,.476,z(.476)],[x,.96,z(.96)],[x,1.105,rearZ(1.0)-.035],[x,1.112,rearZ(1)+.055]],.055),R,f?5:10);for(const y of [.565,.745,.930])k.rod([xs[0],y,z(y)],[xs[1],y,z(y)],.0125,f?5:9)
  if(!f)for(const x of xs)k.on('iron').at([x,1.106,rearZ(1)+.055],[.2,0,0],()=>k.lathe([[.021,-.012],[.021,.004],[.016,.010],[0,.010]],12))})
}
function bumpers(k){
 const f=k.far
 // Front: a heavy channel of steel, square at its ends, the winch sitting on it.
 const Z=x=>1.950-.030*smooth(.55,.878,abs(x)),F=[[-.878,-.086],[.878,-.086],[.878,-.180],[.50,-.226],[-.50,-.226],[-.878,-.180]]
 k.on('bumper').panel(round(F,.006,2),f?[]:[rect(-.098,-.186,.098,-.136,.004,1)],(u,v)=>[u,v,Z(u)],{du:[-.80,-.70,-.60,.60,.70,.80],deep:.135,r:.007})
 k.panel(rect(-.872,1.795,.872,1.933,.006,1),[],(u,v)=>[u,-.0865,v-.030*smooth(.55,.878,abs(u))],{du:[-.70,.70],deep:.008,r:.002,flip:true})
 if(!f)k.on('black').box(.26,.075,.004,[0,-.160,1.915],.001)
 k.both(()=>{
  // Lugs with their bow shackles.
  k.on('bumper').box(.020,.074,.060,[.391,-.172,1.970],.005);shackle(k,[.391,-.168,1.981]);if(f)return
  k.box(.050,.090,.006,[.391,-.172,1.9515],.002)
  for(const [x,y] of [[.640,-.135],[.780,-.140],[.235,-.135]])k.on('steel').at([x,y,Z(x)],[Q,0,0],()=>k.lathe([[.011,0],[.011,.004],[.004,.006],[0,.006]],6))
  k.on('bumper').box(.012,.060,.10,[.340,-.205,1.865],.003)
 })
 k.on('iron');if(f){k.box(.56,.10,.11,[0,-.035,1.865],.02);k.box(.27,.11,.03,[0,-.168,1.95],.006)}else winch(k)
 // Rear: the same steel, two pads, the plate of the hitch.
 const B=x=>-2.135+.030*smooth(.55,.885,abs(x)),R=[[-.888,-.118],[.888,-.118],[.888,-.206],[.56,-.262],[-.56,-.262],[-.888,-.206]]
 k.on('bumper').panel(round(R,.006,2),[],(u,v)=>[u,v,B(u)],{du:[-.80,-.70,-.60,.60,.70,.80],deep:.115,r:.007,flip:true});k.panel(rect(-.882,-2.118,.882,-2.018,.006,1),[],(u,v)=>[u,-.1185,v+.030*smooth(.55,.885,abs(u))],{du:[-.70,.70],deep:.008,r:.002,flip:true})
 if(f)return
 k.both(()=>{
  k.at([.330,-.186,-2.137],[0,PI,0],()=>{const o=rect(-.077,-.052,.077,.052,.010,3),ring=(g,z)=>grow(o,-g).map(([x,y])=>[x,y,z]);k.on('bumper').loft([ring(0,-.004),ring(0,.020),ring(.003,.0235),ring(.010,.0245)],{caps:true})})
  for(const x of [.560,.780])k.on('steel').at([x,-.166,B(x)],[-Q,0,0],()=>k.lathe([[.011,0],[.011,.004],[.004,.006],[0,.006]],6))
 })
 k.at([0,-.205,-2.137],[0,PI,0],()=>{k.on('iron').plate(rect(-.069,-.075,.069,.062,.016,4),[],{deep:.014,r:.003,at:[0,0,.014]});for(const s of [-1,1])for(const y of [.030,-.050])k.on('steel').at([s*.048,y,.014],[Q,0,0],()=>k.lathe([[.0105,0],[.0105,.006],[.004,.0085],[0,.0085]],6))
  k.on('iron').box(.052,.046,.075,[0,-.075,.045],.006);k.box(.050,.016,.050,[0,-.058,.092],.006)})
 k.on('chrome').lathe([[.015,0],[.0135,.012],[.018,.020],[.0245,.030],[.0265,.042],[.0225,.055],[.012,.064],[0,.066]],18,[0,-.256,-2.232])
}
/** A bow shackle on its pin: the bow hangs, the pin goes through the lug, its head on one side and the nut on the other. */
function shackle(k,p){k.on('steel',0xa3a5a4).at(p,[.10,0,0],()=>{const f=k.far,r=.040,A=[[.0275,.004],[.0275,-.026],[.0350,-.050],...Array.from({length:f?3:9},(_,i)=>{const a=i/(f?2:8)*PI;return [cos(a)*r,-.070-sin(a)*r]}),[-.0350,-.050],[-.0275,-.026],[-.0275,.004]].map(([x,y])=>[x,y,0]);k.tube(A,.0095,f?4:9,{cap:true})
 if(f)return;for(const s of [-1,1])k.at([s*.0275,.006,0],[0,0,Q],()=>k.lathe([[.0185,-.010],[.0205,-.006],[.0205,.006],[.0185,.010]],14));k.rod([-.048,.006,0],[.050,.006,0],.0095,10);k.at([.046,.006,0],[0,0,-Q],()=>k.lathe([[0,-.004],[.0165,-.004],[.0175,0],[.0165,.012],[0,.014]],6));k.at([-.046,.006,0],[0,0,Q],()=>k.lathe([[.0135,-.004],[.0145,.004],[.010,.012],[0,.013]],12))})}
/** The winch: motor and gears on either side of a drum between two frames, its black relay box over the motor, the rollers in the bumper. */
function winch(k){
 const y=-.032,z=1.868,X=(r,n,p,x)=>k.at([x,y,z],[0,0,-Q],()=>k.lathe(p??r,n))
 k.on('iron').box(.58,.008,.135,[0,-.082,z-.006],.002)
 for(const x of [-.126,.141])k.on('iron').at([x,y,z],[0,Q,0],()=>{k.plate(round([[-.058,-.052,.004],[.058,-.052,.004],[.058,.010,.030],[.026,.040,.016],[-.026,.040,.016],[-.058,.010,.030]],0,4),[],{deep:.022,r:.003,back:true,at:[0,0,.011]})})
 for(const [q,h] of [[.040,.032],[-.040,.032]])k.on('steel').rod([-.120,y+h,z+q],[.136,y+h,z+q],.0075,9)
 // Rope laid turn beside turn, on the drum and heaped at its end.
 const rope=(x0,x1,r)=>{const n=Math.round((x1-x0)/.0105);k.on('steel',0xa09c92).at([0,y,z],[0,0,-Q],()=>{const l=[];for(let i=0;i<n;i++){const c=x0+(i+.5)*(x1-x0)/n,e=(i%5===2?.0022:0)+(i%7===4?-.0015:0);l.push([r+e,c-.0050],[r+e+.0042,c-.0024],[r+e+.0042,c+.0024],[r+e,c+.0050])}k.lathe(l,22)})}
 rope(-.113,.128,.0400)
 k.on('steel',0x74777a).at([-.222,y,z],[0,0,-Q],()=>k.lathe([[0,-.082],[.040,-.082],[.0455,-.076],[.0470,-.068],[.0470,.074],[.043,.082],[0,.084]],24));for(const x of [-.292,-.160])k.on('iron').at([x,y,z],[0,0,-Q],()=>k.lathe([[.047,-.006],[.0495,-.005],[.0495,.005],[.047,.006]],24))
 k.on('steel',0x74777a).at([.215,y,z],[0,0,-Q],()=>{const l=[[0,-.064]];for(let i=0;i<9;i++){const c=-.060+i*.0135;l.push([.0455,c],[.0480,c+.0025],[.0480,c+.0085],[.0455,c+.011])}l.push([.040,.068],[0,.070]);k.lathe(l,24)});k.on('iron').box(.110,.014,.030,[.216,y+.052,z],.004);k.on('iron').tube([[.250,y+.058,z],[.250,y+.072,z],[.205,y+.074,z]],.0055,7);k.on('black').rod([.215,y+.074,z],[.188,y+.074,z],.0085,8)
 // The relay box with its lid and the label.
 k.at([-.204,.026,z],[0,0,0],()=>{const o=rect(-.078,-.052,.078,.052,.012,4),R=(g,h)=>grow(o,-g).map(([x,q])=>[x,h,q]);k.on('black').loft([R(.002,-.036),R(0,-.032),R(0,.016),R(-.004,.017),R(-.004,.026),R(.004,.034),R(.012,.036)],{caps:true,flip:true});k.on('orange',0xd9612a).box(.050,.030,.003,[-.010,-.006,.0525],.0008);k.on('black').box(.034,.005,.002,[-.010,.001,.0545],.0004);k.box(.034,.005,.002,[-.010,-.011,.0545],.0004);for(const s of [-1,1])k.on('steel').at([s*.064,-.006,.0525],[Q,0,0],()=>k.lathe([[.0045,0],[.004,.002],[0,.0025]],6))})
 k.on('black').tube(bend([[-.150,.030,z-.050],[-.110,.030,z-.075],[-.050,-.030,z-.080]],.03),.0055,7);k.tube(bend([[-.150,.012,z-.050],[-.100,.012,z-.085],[-.030,-.050,z-.090]],.03),.0055,7)
 // Fairlead: a box frame with two rollers across and two upright, the hook on its rope.
 const G=1.963,E=x=>k.on('bumper').at([x,-.161,G],[0,0,0],()=>k.box(.034,.112,.052,[0,0,0],.006))
 E(-.116);E(.116);k.on('steel',0xa3a5a4);for(const q of [-.124,-.197])k.at([0,q,G+.002],[0,0,-Q],()=>k.lathe([[0,-.100],[.0135,-.100],[.0155,-.094],[.0155,.094],[.0135,.100],[0,.100]],16));for(const s of [-1,1]){k.rod([s*.088,-.188,G-.022],[s*.088,-.132,G-.022],.011,12);for(const q of [-.124,-.197])k.at([s*.1335,q,G+.002],[0,0,-s*Q],()=>k.lathe([[.0105,0],[.0105,.004],[0,.0055]],6))}
 k.on('steel',0xa09c92).tube([[0,-.075,1.892],[0,-.158,1.945],[0,-.161,1.977]],.0048,7);k.on('red',0xa8321f).tube([[0,-.161,1.975],[0,-.163,1.991],[.013,-.170,2.005],[.017,-.187,2.005],[.004,-.198,2.000],[-.010,-.190,1.997]],.0068,8)
}
/** The rack: a deep frame, a rail on posts that lean in at the ends, a slatted floor, three pressed feet a side in the gutter. */
function rack(k){
 const f=k.far,a=-.390,b=-1.826,x=.645,Y=1.222,T=1.363,n=f?5:9;k.on('trim')
 const ring=(y,g,e,r)=>k.tube(round([[x+g,a+e],[-x-g,a+e],[-x-g,b-e],[x+g,b-e]],.075,f?1:5).map(([p,q])=>[p,y,q]),r,n,{closed:true})
 // The frame is a flat bar on edge between two tubes.
 ring(Y+.004,0,0,.0155);ring(Y-.034,-.012,-.012,.0125);const L=(g,y)=>round([[x+g,a+g],[-x-g,a+g],[-x-g,b-g],[x+g,b-g]],.075,f?1:5).map(([p,q])=>[p,y,q]);k.loft([L(.004,Y-.002),L(-.006,Y-.032)],{flip:false});k.loft([L(-.008,Y-.002),L(-.018,Y-.032)],{flip:true})
 ring(T,-.012,-.028,.0125)
 for(const s of [-1,1])for(const z of f?[-.62,-1.13,-1.65]:[-.520,-.750,-.985,-1.220,-1.455,-1.690])k.rod([s*x,Y,z],[s*(x-.012),T,z],.0095,f?4:8)
 for(const [z,o] of [[a,-.028],[b,.028]])for(const q of f?[0]:[-.43,-.145,.145,.43])k.rod([q,Y,z],[q,T,z+o],.0095,f?4:8)
 // Slats along it on three bearers.
 for(const q of f?[-.40,0,.40]:[-.525,-.375,-.225,-.075,.075,.225,.375,.525])k.box(f?.16:.052,.012,a-b-.02,[q,Y-.004,(a+b)/2],.003)
 if(!f)for(const z of [-.62,-1.13,-1.65])k.box(2*x-.03,.022,.030,[0,Y-.024,z],.004)
 for(const s of [-1,1])for(const z of [-.62,-1.13,-1.65]){
  // A strap of steel .083 wide: out from the frame, round, and down to the gutter.
  const P=(f?[[x-.02,Y-.004],[.735,Y-.012],[.802,1.10],[.806,1.022]]:bend([[x-.03,Y+.004,0],[.728,Y+.004,0],[.796,1.135,0],[.806,1.022,0]],.045,5).map(p=>[p[0],p[1]])),O=grow(P,-.0045,true),I=grow(P,.0045,true),w=.0415,sec=i=>[[O[i],-w],[O[i],w],[I[i],w],[I[i],-w]].map(([p,e])=>[s*p[0],p[1],z+e]);k.on('trim').loft(P.map((_,i)=>sec(i)),{caps:true,flip:s>0})
  if(!f){k.box(.014,.060,.092,[s*.809,1.050,z],.004);for(const e of [-.022,.022]){k.on('steel').at([s*.816,1.056,z+e],[0,0,-s*Q],()=>k.lathe([[.0085,0],[.0085,.005],[.003,.007],[0,.007]],6));k.on('steel').at([s*(x+.010),Y+.0085,z+e],[0,0,0],()=>k.lathe([[.008,0],[.008,.005],[0,.0065]],6))}k.on('trim')}
 }
}
/** What it carries to camp, as it was stowed: a crate in the corner, a square bundle of canvas before it, the long roll beside both. */
const CRATE=[0x86623e,0x7a5836,0x907049,0x6f5032]
function cargo(k){
 const Y=1.226
 k.bone('cargo',()=>{
  crate(k,[.322,Y,-1.452],.50,.345,.560,0,CRATE);bundle(k,'canvas',[.318,Y,-.805],[.500,.235,.560],[-.15,.15],0,0xa08c63);bundle(k,'canvas',[-.292,Y,-1.070],[1.150,.245,.450],[-.33,.33],Q,0x9a8a68)
  if(k.far)return
  // Ropes from the straps down to the rail.
  k.on('rope');for(const [x,z] of [[.605,-.62],[.605,-1.02],[-.560,-.70],[-.560,-1.42]]){const s=Math.sign(x);k.tube(spline([[x-s*.050,Y+.150,z],[x-s*.012,Y+.095,z+.004],[s*.632,Y+.012,z+.010],[s*.640,Y-.012,z+.022]],3),.0048,6)}
 })
}
/** Canvas folded square and strapped: flat on what it lies on, full at the sides, drawn in where the straps go round and gathered at its ends. */
export function bundle(k,stuff,p,[w,h,d],straps,turn=0,hex,strap=0x6b452c){
 const f=k.far,n=f?12:28,m=f?6:26,wob=Array.from({length:m+1},()=>[k.rnd()*7,k.rnd()*7,(k.rnd()-.5)])
 k.at(p,[0,turn,0],()=>{
  const sec=(t,g=0,smoothed)=>{const x=(t-.5)*w,e=Math.sqrt(max(0,1-(clamp(abs(x)-(w/2-.075),0,.075)/.075)**2)),tight=straps.reduce((s,q)=>s+Math.exp(-(((x-q)/.028)**2)),0),bag=straps.reduce((s,q)=>s+Math.exp(-(((abs(x-q)-.075)/.045)**2)),0)
   const i=clamp(Math.round(t*m),0,m),[A,B,C]=wob[i];return Array.from({length:n},(_,j)=>{const a=(j+.5)/n*2*PI,c=cos(a),s=sin(a),q=(abs(c)**4.2+abs(s)**4.2)**(-1/4.2),low=s<-.4?0:1,crease=(.0045*sin(a*3+A)+.0035*sin(a*5+B)+.004*C)*low*(smoothed?0:1-.95*min(1,tight*1.6)),E=.56+.44*e,Kd=(d/2)*q*E-.013*tight+.006*bag*low+crease,Kh=(h/2)*q*(.62+.38*e)-.011*tight*low+.007*bag*low+crease;return [x,max(0,h/2+s*Kh)+(g?(s>-.6?s*g:0):0),c*Kd+(g?c*g:0)]})}
  const T=Array.from({length:m+1},(_,i)=>{const u=i/m*2-1;return .5+.5*Math.sign(u)*(1-(1-abs(u))**1.9)})
  k.on(stuff,hex).loft(T.map(t=>sec(t)),{caps:true,flip:true})
  if(f)return
  // The flap that closes it along the top, a seam round each end.
  k.on(stuff,hex).loft([-.46,-.30,0,.30,.46].map(q=>{const t=q+.5,l=sec(t);const top=l.filter(v=>v[1]>h*.86).sort((a,b)=>a[2]-b[2]),y=top[Math.floor(top.length/2)][1];return [[q*w,y-.004,.030],[q*w,y+.007,.034],[q*w,y+.0085,.050],[q*w,y+.004,d*.36],[q*w,y-.012,d*.37]]}),{closed:false,flip:true})
  for(const q of straps){const o=[-.0165,-.0145,.0145,.0165].map((v,i)=>sec((q+v)/w+.5,i%3?.0060:-.001,1));k.on('strap',strap).loft(o,{flip:true})
   const y=h*.60,z=max(...o[1].map(v=>v[2]));k.on('chrome').at([q,y,z+.001],[0,0,0],()=>{k.tube([[-.021,-.017,0],[.021,-.017,0],[.021,.017,0],[-.021,.017,0]],.0026,5,{closed:true});k.rod([0,-.016,.002],[0,.017,.002],.002,5)});k.on('strap',strap).box(.029,.075,.004,[q,y-.050,z+.001],.0015)}
 })
}
export function crate(k,p,w,h,d,dark,tones=[0xa9743f,0xb07c46,0x9d6a38,0xb5814a]){
 const f=k.far;k.at(p,[0,0,0],()=>{
  if(f){k.on(dark?'inwood':'wood').box(w,h,d,[0,h/2,0],.006);return}
  const t=.014,n=3,A=dark?'inwood':'wood',own=tones[0]!==0xa9743f,FR=own?tones[3]:0x9a6634,DG=own?tones[1]:0xa56f3b,tint=()=>tones[Math.floor(k.rnd()*4)]
  k.on(dark?'inblack':'black').box(w-.03,h-.02,d-.03,[0,h/2,0],.002)
  for(const s of [-1,1])for(let i=0;i<n;i++){const y=h*(i+.5)/n,g=h/n-.005;k.on(A,tint()).box(w-.010,g,t,[0,y,s*(d/2-.012)],.003);k.on(A,tint()).box(t,g,d-.010,[s*(w/2-.012),y,0],.003)}
  for(let i=0;i<5;i++)k.on(A,tint()).box(w-.008,t,(d-.01)/5-.004,[0,h-.006,-d/2+(i+.5)*d/5],.003)
  for(const s of [-1,1]){for(const e of [-1,1]){k.on(A,FR).box(.034,h+.006,.016,[e*(w/2-.017),h/2,s*(d/2+.001)],.003);k.box(.016,h+.006,.034,[e*(w/2+.001),h/2,s*(d/2-.017)],.003);k.box(w-.06,.032,.014,[0,e>0?h-.016:.016,s*(d/2+.001)],.003);k.box(.014,.032,d-.06,[s*(w/2+.001),e>0?h-.016:.016,0],.003);for(const y of [.014,h-.014])k.on('iron').box(.006,.006,.003,[e*(w/2-.017),y,s*(d/2+.010)],.001)}
   for(const q of own?[1,-1]:[1]){const s_=s*q,L=hypot(w-.08,h-.06),a=Math.atan2(h-.06,w-.08);k.on(A,DG).box(L,.028,.010,[0,h/2,s*(d/2+(q>0?.001:-.0015))],.003,[0,0,a*s_]);const L2=hypot(d-.08,h-.06),b=Math.atan2(h-.06,d-.08);k.box(.010,.028,L2,[s*(w/2+(q>0?.001:-.0015)),h/2,0],.003,[b*s_,0,0])}
   if(own)for(const e of [-1,1])for(const y of [.022,h-.022]){k.on('iron').box(.044,.040,.003,[e*(w/2-.020),y,s*(d/2+.0095)],.001);k.box(.003,.040,.044,[e*(w/2+.0095),y,s*(d/2-.020)],.001);for(const o of [-.012,.012])k.on('steel').box(.006,.006,.003,[e*(w/2-.020)+o,y,s*(d/2+.0112)],.001)}}
  // The lid of the big one: a frame and a cross on its boards.
  if(own){const y=h+.006;k.on(A,FR);for(const s of [-1,1]){k.box(w-.006,.012,.046,[0,y,s*(d/2-.026)],.003);k.box(.046,.012,d-.10,[s*(w/2-.026),y,0],.003)}const L=hypot(w-.10,d-.10),a=Math.atan2(d-.10,w-.10);k.on(A,DG).box(L,.0115,.040,[0,y-.0005,0],.003,[0,a,0]);k.box(L,.0100,.040,[0,y-.001,0],.003,[0,-a,0]);for(const s of [-1,1])for(const e of [-1,1])k.on('iron').box(.007,.004,.007,[s*(w/2-.026),y+.0055,e*(d/2-.026)],.001)}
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
 k.both(()=>{k.on('bumper').box(.150,.050,1.26,[.875,-.372,-.012],.012);if(f)return;for(let i=0;i<3;i++)k.on('black').box(.018,.006,1.16,[.840+i*.036,-.346,-.012],.002);for(const z of [.45,-.05,-.50])k.on('frame').box(.30,.030,.040,[.68,-.375,z],.006);for(const z of [.616,-.640])k.on('bumper').box(.146,.046,.006,[.875,-.372,z],.010)
  k.on('seal').bead(round(SIDE,0,4),cabin,RUBBER,{flip:true});const RU=TAIL-TR*Q-.108,l=[-.53,-1.2,-1.85,-1.90,-1.93,-1.96,-1.985,-2.005,-2.02,-2.04,-2.06,-2.09];k.on('seal').tube(l.map(u=>{const p=cabin(u,BELT+.0035);return [p[0]+(u>-1.93?.0015:0),p[1],p[2]-(u<-2?.0015:0)]}),.0032,5);k.on('paint').loft([l.map(u=>flank(max(u,RU),BELT-.0004)),l.map(u=>{const p=cabin(u,BELT);return [p[0]-.05,BELT-.0004,p[2]+(u<-1.9?.05:0)]})],{closed:false,flip:true})})
 if(f)return
 k.on('seal').bead(round(FRONTGLASS,0,4),screen,RUBBER)
 {const n=[0,sin(TILT),cos(TILT)],P=(u,v,h)=>add(screen(u,v),n,h),bar=(l,r,q)=>k.on('chrome').loft(l.map(([u,v,h],i)=>{const a=l[max(0,i-1)],b=l[min(l.length-1,i+1)],L=hypot(b[0]-a[0],b[1]-a[1]),d=[-(b[1]-a[1])/L,(b[0]-a[0])/L],w=lerp(r,q,i/(l.length-1));return [[-w,0],[-w*.6,.004],[w*.6,.004],[w,0],[w*.6,-.003],[-w*.6,-.003]].map(([o,e])=>P(u+d[0]*o,v+d[1]*o,h+e))}),{caps:true})
  // An arm from its spindle to the middle of the blade; the blade in its polished holder.
  const wiper=(u,v,s,down)=>{const m=[u+s*.272,v+down*.078],e=m;k.on('chrome').at(P(u,v,.004),[Q-TILT,0,0],()=>k.lathe([[.019,-.016],[.0185,.008],[.014,.016],[.006,.020],[0,.020]],16));bar([[u,v,.016],[lerp(u,m[0],.45),lerp(v,m[1],.45),.024],[m[0],m[1],.018]],.0095,.0055)
   const B=[-.215,-.11,0,.11,.195].map(q=>[e[0]+q,e[1]+.010*down*(q*s<0?-q*s/.2:0)-q*s*0,.0125+.004*(1-(q/.2)**2)]);bar(B,.0052,.0042);k.on('black').loft(B.map(([a,b,h])=>[[-.004,.0],[.004,.0],[.0015,-.0105],[-.0015,-.0105]].map(([o,c])=>P(a,b+o,h+c))),{caps:true})}
  for(const b of ['wiperL','wiperR'])k.bone(b,()=>wiper(WIPER[b][0],.034,-1,1))
  // A second pair parked at the head of the screen, for snow.
  for(const x of [.460,-.098])wiper(x,SCREEN-.020,-1,-1)}
 // The flap of the filler lies flush ahead of the rear arch, on the driver's side; behind it the neck.
 {const M=(u,v)=>flank(u,v),[z,y]=[FILL[2],FILL[1]],C=r=>disc(z,y,r,28);k.on('black').panel(C(.056),[C(.0535)],(u,v)=>add(M(u,v),[.0006,0,0]),{r:0,deep:0,flip:true})
  k.at([M(z,y)[0],y,z],[0,0,-Q],()=>{k.on('inblack').lathe([[.0585,-.004],[.057,-.030],[.030,-.034]],24);k.on('steel').lathe([[.030,-.036],[.030,-.012],[.027,-.010],[.024,-.012],[.024,-.050],[0,-.050]],20)})
  k.bone('cap',()=>{k.on('paint').panel(C(.0535),[],(u,v)=>add(M(u,v),[.0010+.0016*(1-(hypot(u-z,v-y)/.0535)**2),0,0]),{r:.0022,deep:.004,flip:true,seg:2});k.on('ink').at([M(z,y)[0]+.0030,y,z-.034],[0,Q,0],()=>k.box(.008,.020,.001,[0,0,0],.0004))})}
}
export const TILT=Math.atan2(W0[1]-W1[1],W1[0]-W0[0]),FILL=[.886,.080,-.640],CAN=[-.340,-.096,-1.815],WIPER={wiperL:[.445,.515,.520],wiperR:[-.140,.515,.520]}
/** The glass, in one piece of its own. */
export function glass(k){
 const f=k.far,pane=(l,map,o)=>k.on('glass').panel(l,[],map,{r:0,deep:0,...o})
 pane(round(FRONTGLASS,0,2),(u,v)=>add(screen(u,v),[0,0,-.008]));k.bone('hatch',()=>pane(round(BACKGLASS,0,2),(u,v)=>add(hatch(u,v),[0,0,.010]),{flip:true}))
 k.both(()=>{pane(round(SIDE,0,2),(u,v)=>add(cabin(u,v),[-.012,0,0]),{dv:[.75],flip:true});k.bone('doorL',()=>pane(round(DOOR.pane,0,2),(u,v)=>add(cabin(u,v),[-.012,0,0]),{dv:[.75],flip:true}))})
}
export function outside(k){k.fit=k.far?0:.06;shell(k);k.fit=0;nose(k);doors(k);tail(k);bumpers(k);rack(k);cargo(k);trims(k)}
