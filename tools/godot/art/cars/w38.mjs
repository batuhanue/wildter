import * as K from './kin.mjs'
import {estate,estateTail,cabin} from './w07.mjs'
import {boxer} from './w04.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
const GRILLE=[[-.284,.655,.04],[.284,.655,.04],[.350,.780,.05],[.290,.857,.06],[-.290,.857,.06],[-.350,.780,.05]],SLOT=[[-.378,.402,.012],[.378,.402,.012],[.398,.484,.012],[-.398,.484,.012]]
/** The raised estate in green, with the tray and the lamp bar on its roof. */
export default {...estate,id:'38',name:'Valais Estate',colours:{paint:0x507064,cloth:0x5f8468,soft:0x2f3132,hard:0x3b3d3e,hard2:0x4a4c4d,liner:0x7a7d74,clad:0x4d5052,carpet:0x26302a,inpaint:0x4a675f,pan:0x5d7a62},
 hw:.880,R:.355,tw:.225,nose:2.172,bow:.125,yt:.872,N:1.86,faceIn:-.48,fit:.045,rake:[[.29,-.045],[.40,-.004],[.55,0],[.70,-.012],[.86,-.045]],
 edge:[[2.10,.890],[1.95,.915],[1.70,.958],[1.3,1.000],[.9,1.030],[.66,1.045],[-.36,1.094],[-1.25,1.128],[-2.3,1.160]],rail:[[.10,1.505],[-.35,1.548],[-1.16,1.552],[-1.86,1.512]],
 sec:[[.33,.045],[.48,.012],[.64,0],[.80,.002],[.97,.012],[1.08,.040]],lines:[[.975,.007,.045]],A:[[.830,1.040],[.100,1.500]],tum:.180,
 archF:[.40,.25,.800,.30],archB:[.40,.25,.795,.30],tone:[[0,.770,'clad',undefined,1.60,3],[0,.505,'clad']],filler:{side:-1,z:-1.690,y:.950,w:.165,h:.135,r:.02},
 doors:[{a:.758,a1:.665,b:-.375,b1:-.362,b2:-.345,sill:.40,hy:.965,hz:.165,win:[[[.600,1.085,.012],[-.215,1.120,.012],[-.285,1.514,.02],[-.104,1.498,.06],[.065,1.456,.10],[.235,1.391,.12],[.397,1.294,.12],[.525,1.180,.06]]]},{a:-.375,a1:-.362,a2:-.345,b:-1.270,b1:-1.262,b2:-1.020,sill:.40,hy:.990,hz:.165,win:[[[-.385,1.122,.012],[-1.100,1.148,.02],[-.950,1.510,.03],[-.405,1.519,.012]]]}],side:[[[-1.235,1.160,.02],[-1.090,1.520,.03],[-1.662,1.488,.06],[-1.945,1.186,.04]]],
 mouth:[round(GRILLE,0,3),round(SLOT,0,2)],wheel:{tread:'at',rim:'spoke',stuff:'alloy',hex:0xa5a6a2,n:6,hub:'cap',dish:.60,sw:.30},
 under:{...boxer,box:{auto:1,L:.62},pan:'pan',pipe:{...boxer.pipe,tail:[.575,.402,-2.43],two:1},tank:[{at:[.24,.36,-.92],size:[.34,.17,.38]},{at:[-.24,.36,-.92],size:[.34,.17,.38]}],well:[0,-1.92,.25],out:undefined},
 in:cabin(0x5b8265,0x4b6e55,{seam:0x9ab8a0,fold:0x34503c,wheel:{r:.192},gear:{kind:'auto',x:.0,h:.17},in:{auto:1,cardHex:0x4c6c55,door:{mod:1,trim:'hard2',stuff:'leather',hex:0x537a5e,arm:'hard2',armHex:0x3d5a46}},dash:{topHex:0x55585a,hex:0x44474a,stack:{w:.27,x:.03,y:.125,panel:'hard',hex:0x33363a,gap:.006,list:[{t:'vents',h:.060,hazard:1},{t:'heater',h:.060,dials:1},{t:'deck',h:.045},{t:'radio',h:.050}]},glove:[.24,-.12,.68,.0]},mid:{w:.135,h:.23,hex:0x3b3e40,cups:1,arm:'leather',armHex:0x5b8265}}),
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,N=M.nose,sg=[1,-1],C=(x,y,a,b,n=f?8:24)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i/n*2*Math.PI),y+b*Math.sin(i/n*2*Math.PI),0]),LN=K.level(N,s.yt)
  // The grille: a fat bright frame with drawn-in flanks, four broad slats, the oval in the middle.
  K.grille(k,s,M,{line:round(GRILLE,0,f?1:5),x0:-.350,x1:.350,y0:.655,y1:.857,n:4,t:.017,d:.030,stuff:'black',frame:'silver',fat:.015});{const p=N(0,.757);k.at([0,.757,p[2]+.004],[-.06,0,0],()=>{k.on('silver').plate(C(0,0,.064,.037,f?10:28),[],{deep:.034,r:.005});k.on('badge',0x24406c).plate(C(0,0,.055,.029,f?10:28),[],{deep:.004,r:.002,at:[0,0,.003]});k.on('black').box(.40,.012,.010,[0,0,-.012],.003)});K.badge(k,s.brand,[0,.757,p[2]+.012],.020)}
  // The lamps: one glass drawn out into the wing, its lower edge bellied round the big lens.
  const L=[[.410,.729,.012],[.505,.738,.03],[.560,.714,.03],[.660,.714,.03],[.725,.737,.03],[.872,.744,.02],[.905,.897,.02],[.760,.905,.05],[.620,.896,.08],[.485,.852,.05],[.445,.805,.03]]
  K.lens(k,LN,L,'lampbowl',{o:.003,frame:'black',deep:.02});K.lens(k,LN,[[.805,.812,.01],[.878,.816,.01],[.888,.884,.015],[.818,.886,.01]],'amber',{o:.0075,deep:.004});K.lens(k,LN,[[.462,.772,.02],[.535,.768,.02],[.560,.848,.03],[.500,.840,.03]],'silver',{o:.0065,deep:.004})
  if(!f)for(const q of sg)for(const [x,y,r,st] of [[.622,.788,.060,'lamp'],[.744,.808,.040,'lamp']]){const d=.02,g=(LN(x*q+d,y)[2]-LN(x*q-d,y)[2])/(LN(x*q+d,y)[0]-LN(x*q-d,y)[0]);k.at(LN(x*q,y),[-.10,-Math.atan(g)*.8,0],()=>k.at([0,0,.005],[Q,0,0],()=>{k.on('silver').lathe([[r*1.22,-.004],[r*1.18,.002],[r*1.08,.003]],24);k.on('chrome').lathe([[r*1.10,-.004],[r*1.08,.005],[r*1.00,.006],[r*.94,.001]],24);k.on(st).lathe([[r*.94,.001],[r*.8,.006],[r*.45,.010],[0,.011]],24)}))}
  K.lens(k,LN,K.grow(round(L,0,f?1:4),-.004),'glass',{o:.022,deep:0,r:0})
  // The dark mask: a broad slot, cheeks that stand out round the fog lamps, the bright plate under the chin.
  const e=s.FU+s.FX-1.735
  K.sheet(k,N,[[-.50,.385],[.50,.385],[.50,.505],[-.50,.505]],'black',{o:-.040,deep:0});K.grille(k,s,M,{line:round(SLOT,0,f?1:3),x0:-.398,x1:.398,y0:.402,y1:.484,n:2,t:.009,d:.024,stuff:'black'});k.on('clad').box(.034,.090,.030,[0,.443,N(0,.44)[2]-.012],.006);K.bezel(k,N,SLOT,'clad',{w:.009,h:.006,deep:.03})
  for(const q of sg){const P=[[.402,.300,.02],[e,.300,.01],[e,.405,.01],[.930,.415,.05],[.800,.572,.06],[.560,.586,.08],[.490,.545,.05],[.402,.400,.03]].map(([x,y,r])=>[x*q,y,r]),H=C(.652*q,.440,.094,.088);K.sheet(k,N,q<0?[...P].reverse():P,'clad',{o:.024,deep:.034,edge:.014,holes:[H]});K.sheet(k,N,C(.652*q,.440,.102,.096,f?8:24),'black',{o:-.018,deep:0,r:0});K.bezel(k,K.raised(N,.024),H,'clad',{w:.011,h:.006,deep:.045,r:null})
   const x=.645*q,d=.02,g=(N(x+d,.44)[2]-N(x-d,.44)[2])/(N(x+d,.44)[0]-N(x-d,.44)[0]);k.at(N(x,.440),[0,-Math.atan(g)*.6,0],()=>k.at([0,0,-.006],[Q,0,0],()=>{const r=.058;k.on('trim').lathe([[r*1.34,-.012],[r*1.20,.006],[r*1.04,.010]],f?8:22);k.on('chrome').lathe([[r*1.05,.006],[r*1.01,.013],[r*.95,.011]],f?8:22);k.on('lamp').lathe([[r*.96,.008],[r*.8,.016],[r*.4,.021],[0,.022]],f?8:22)}))}
  K.guard(k,N,.40,.440,.412,.288,.378,{o:.040,w:.062,n:2});K.sweep(k,N,.95,[[0,.306],[.012,.300],[.002,.276],[-.05,.268],[-.05,.306]],'black',{y:.40})
  // Tail, the plain moulding along the doors, clad sills in two steps, arches.
  estateTail(k,s,M,{wing:['red','red'],words:[['VALAIS',.56,.826,.024],['AWD',-.52,.826,.028]]})
  const up=(a,b)=>z=>lerp(a,b,(.74-z)/1.80);K.strip(k,s,.735,-1.060,[[0,up(.690,.728)],[.012,up(.687,.725)],[.016,up(.680,.718)],[.016,up(.664,.702)],[.010,up(.655,.693)],[0,up(.652,.690)]],'paint',0x637a72)
  K.strip(k,s,.800,-.915,[[0,up(.508,.542)],[.012,up(.505,.539)],[.017,up(.497,.531)],[.017,.440],[.010,.428],[0,.424]],'clad');K.strip(k,s,.85,-.93,[[0,.420],[.020,.415],[.028,.398],[.022,.340],[.004,.318],[-.03,.312]],'clad',0x5a5349)
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.003,.014],[.006,.024],[.050,.028],[.096,.024],[.118,.013],[.124,-.004]]});K.strip(k,s,-1.90,-2.20,[[0,.655],[.012,.650],[.014,.630],[.014,.48],[0,.46]],'clad')
  K.side(k,s,.905,.850,()=>{k.on('black').box(.066,.034,.008,[0,0,.000],.008);k.on('amber').box(.055,.024,.012,[0,0,.003],.006)});K.flaps(k,s,[0,1],{y0:.18,y1:.42,w:.21})
  K.dlo(k,s,{});K.fit(k,s,{wipers:{x:[.52,-.10],len:.60},mirror:{kind:'mod',stuff:'paint',w:.225,h:.140,out:.155},handles:{kind:'mod',stuff:'trim'}});K.sunroof(k,s,-.03,-.86,.40)
  rails(k,s);basket(k,s)
 }}
/** Fat rails, broadest at the front foot, drawn down to the roof at both ends. */
const railX=(s,z)=>s.roofX(z)-.055,railY=(s,z)=>s.roof(railX(s,z),z)[1]-.004
function rails(k,s){const f=k.far,a=.10,b=-1.74,n=f?6:28;k.both(()=>{k.on('trim').loft(Array.from({length:n+1},(_,i)=>{const t=i/n,z=lerp(a,b,t),h=.082*Math.min(1,.05+Math.sin(Math.min(1,t/.20,(1-t)/.14)*Q)),w=lerp(1.25,1,Math.min(1,t/.3)),X=railX(s,z),H=railY(s,z);return [[X-.026*w,H],[X-.024*w,H+h*.75],[X-.012*w,H+h],[X+.010*w,H+h],[X+.024*w,H+h*.72],[X+.030*w,H]].map(([x,y])=>[x,y,z])}),{caps:true});if(!f)k.on('ink',0x0c0d0e).loft(Array.from({length:15},(_,i)=>{const z=lerp(-.24,-1.52,i/14),e=i===0||i===14?.005:.021,X=railX(s,z),H=railY(s,z);return [[X+.0302,H+.030-e,z],[X+.0262,H+.030+e,z]]}),{closed:false,flip:true})})}
/** The basket: a lamp panel leaning ahead, flared flanks of flat bar, two duffels under crossed straps. */
function basket(k,s){
 const f=k.far,a=-.300,b=-1.640,y=1.700,h=.106,W=.475,V=.512,sg=[1,-1]
 const ring=(Y,x,g,r)=>k.tube(round([[x,a+g],[-x,a+g],[-x,b-g],[x,b-g]],.05,f?1:4).map(([p,q])=>[p,Y,q]),r,f?5:9,{closed:true})
 k.on('trim');ring(y,W,0,.0125);ring(y+h,V,.02,.0125);for(let i=0;i<(f?3:7);i++)k.box(2*W-.01,.010,.040,[0,y-.004,lerp(a-.10,b+.08,i/(f?2:6))],.003);if(!f)for(const x of [-.3,0,.3])k.box(.030,.008,a-b-.02,[x,y-.012,(a+b)/2],.003)
 k.both(()=>{for(const z of f?[-.8,-1.3]:[-.52,-.76,-1.0,-1.24,-1.47])k.loft([[-.016,-.004],[-.016,.004],[.016,.004],[.016,-.004]].map(([d,o])=>[[W+o,y,z+d],[V+o,y+h,z+d]]),{closed:true,caps:true,flip:true});for(const x of f?[]:[.12,.34])k.box(.030,h,.008,[x,y+h/2,b-.012],.002)
  // Jaws on the rails.
  for(const z of [-.46,-1.40]){const X=railX(s,z),H=railY(s,z)+.080;k.loft([[X+.044,H-.052,.018],[X+.040,H-.006,.021],[X+.026,H+.014,.024],[W+.012,y+.004,.027],[W-.040,y+.004,.027]].map(([x,Y,w],i,l)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(4,i+1)],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/q*.007,ny=-(b[0]-a[0])/q*.007;return [[x-nx,Y-ny,z-w],[x+nx,Y+ny,z-w],[x+nx,Y+ny,z+w],[x-nx,Y-ny,z+w]]}),{closed:true,caps:true});k.box(.050,.022,.048,[X+.002,H+.006,z],.006);if(!f)k.on('steel').at([X+.050,H-.022,z],[0,0,-Q],()=>k.lathe([[.011,0],[.010,.006],[0,.008]],10));k.on('trim')}})
 // Its panel, with two bars of light and two small marks.
 const P=(x,t,o=0)=>[x*lerp(W+.035,V+.012,t),y-.012+t*(h+.020),a+.040-t*.030+o];k.on('black').loft([[0,0],[1,0],[1,-.022],[0,-.022]].map(([t,o])=>[-1,-.96,-.5,0,.5,.96,1].map(x=>P(x,t,o-(Math.abs(x)===1?.016:0)))),{closed:true,caps:true,flip:true})
 if(!f){k.on('trim');for(const t of [.02,.98])k.loft([-.007,.007].flatMap(d=>[[d,.0005],[d*.6,.006]]).sort((p,q)=>p[0]-q[0]).map(([d,o])=>[-.97,-.5,0,.5,.97].map(x=>{const p=P(x,t,o);return [p[0],p[1]+d,p[2]]})),{closed:false});k.box(.012,h*.86,.012,[-.02,y+h*.5-.004,a+.026],.003);for(const [x,w] of [[-.385,.080],[.165,.165]])k.at(P(x/W,.56),[-.26,0,0],()=>{k.on('trim').box(w+.018,.046,.014,[0,0,.000],.012);k.on('chrome').box(w+.004,.034,.012,[0,0,.004],.010);k.on('lamp').box(w-.006,.024,.012,[0,0,.007],.008)});for(const x of [-.075,.425])k.at(P(x/W,.52),[-.26,0,0],()=>k.on('plate').box(.026,.024,.004,[0,0,.002],.002))}
 k.bone('cargo',()=>{duffel(k,[-.262,y+.004,-1.02],[.375,.205,.90],0x4a6040,1);duffel(k,[.215,y+.004,-1.05],[.385,.180,.92],0xc27a34,2);if(f)return
  // One long cord crosses both.
  k.on('black');for(const z of [-.80,-1.24])k.tube(bend([[-.50,y+.02,z],[-.455,y+.20,z+.01],[-.262,y+.222,z+.02],[-.02,y+.150,z],[.215,y+.196,z-.02],[.415,y+.172,z],[.495,y+.02,z]],.04),.0055,6)})
}
/** A soft travel bag lying lengthwise: round corners, a sagging top, belts that bite, the zip, its grip. */
function duffel(k,p,[w,h,d],hex,sd){const f=k.far;k.at(p,[0,sd*.012-.02,0],()=>{
 const n=f?5:26,m=f?8:20,belts=[-.27,.27],R=(t,g=0)=>{const e=Math.pow(1-Math.abs(t)**7,.32),bite=1-.055*belts.reduce((a,z)=>a+Math.exp(-(((t/2-z*1)/.030)**2)),0),sag=1-.035*Math.cos(t*3)+.018*Math.sin(t*11+sd*2);return Array.from({length:m},(_,j)=>{const A=(j+.5)/m*2*Math.PI,c=Math.cos(A),q=Math.sin(A),x=Math.abs(c)**.42*Math.sign(c)*w/2*(.84+.16*e)*bite,y=h/2*(1+Math.abs(q)**.45*Math.sign(q)*(.82+.18*e)*(q>0?bite*sag:1));return [x+Math.sign(c)*g*(Math.abs(c)>.3?1:0),y+(q>0?g:0),t*d/2]})}
 k.on('canvas',hex).loft(Array.from({length:n+1},(_,i)=>R(-1+2*i/n)),{closed:true,caps:true});if(f)return
 for(const z of belts){k.on('belt').loft([-.021,-.020,.020,.021].map((q,i)=>R(z*2+q*2/d,i===0||i===3?-.002:.005)),{closed:true,caps:false});k.on('black').box(.050,.012,.052,[w*.22,h*1.0+.004,z*d],.004)}
 k.on('black').box(.010,.006,d*.74,[0,h*1.005,0],.002);k.on('belt').tube(bend([[-.07,h*.985,0],[-.062,h+.020,.0],[.062,h+.020,.0],[.07,h*.985,0]],.025),.009,7)
 k.on('canvas',hex).box(w*.52,h*.44,.022,[0,h*.42,d/2-.004],.012);k.on('black').box(w*.46,.006,.006,[0,h*.58,d/2+.008],.002)
})}
