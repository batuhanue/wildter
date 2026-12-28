import * as K from './kin.mjs'
import {estate,estateTail,cabin} from './w07.mjs'
import {boxer} from './w04.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
const GRILLE=[[-.318,.706,.035],[.318,.706,.035],[.350,.795,.05],[.292,.876,.060],[-.292,.876,.060],[-.350,.795,.05]],SLOT=[[-.470,.418,.012],[.470,.418,.012],[.372,.542,.03],[-.372,.542,.03]]
/** The raised estate in bronze, with the flat six. */
export default {...estate,id:'29',filler:{side:-1,z:-1.6525,y:0.89,w:0.185,h:0.15,r:.045},name:'Timber-Wagon',colours:{paint:0x665834,cloth:0x86673c,soft:0x2d2d2e,hard:0x39393a,liner:0x8c7658,clad:0x4a4d50,carpet:0x2f2a24,inpaint:0x594d2e},
 fit:.045,edge:[[2.108,.918],[1.98,.946],[1.657,.990],[1.2,1.022],[.857,1.036],[.379,1.050],[-.957,1.078],[-2.3,1.10]],yt:.880,sec:[[.33,.045],[.48,.014],[.66,.002],[.80,0],[.93,.012],[1.05,.036]],lines:[[.925,.007,.05]],
 archF:[.415,.23,.735,.33],archB:[.415,.23,.715,.33],doors:[{a:.795,a1:.828,b:-.215,b1:-.185,b2:-.170,sill:.40,hy:.880,hz:.170,win:[[[.640,1.066,.012],[-.140,1.082,.012],[-.128,1.476,.02],[.08,1.470,.06],[.285,1.400,.10],[.45,1.262,.14]]]},{a:-.215,a1:-.185,a2:-.170,b:-1.060,b1:-1.105,b2:-.880,sill:.40,hy:.905,hz:.185,win:[[[-.232,1.084,.012],[-.985,1.104,.02],[-.835,1.484,.03],[-.215,1.480,.012]]]}],side:[[[-1.125,1.110,.02],[-.968,1.488,.03],[-1.660,1.474,.06],[-1.945,1.144,.04]]],
 mouth:[round(GRILLE,0,3),round(SLOT,0,2)],tone:[[0,.655,'clad',undefined,1.62,3],[0,.640,'clad']],wheel:{tread:'road',rim:'spoke',stuff:'alloy',hex:0x9a9c9b,n:5,hub:'cap',dish:.68,sw:.34},
 under:{...boxer,engine:{type:'H',n:6,air:'cover',cover:'alloy',y:.40},box:{auto:1,L:.62},pan:'pan',pipe:{...boxer.pipe,tail:[.575,.402,-2.43]},tank:[{at:[.24,.36,-.92],size:[.34,.17,.38]},{at:[-.24,.36,-.92],size:[.34,.17,.38]}],well:[0,-1.92,.25],out:undefined},
 in:cabin(0x8a6a3c,0x74582f,{seam:0xc0a070,fold:0x5a4424,wheel:{r:.193},gear:{kind:'auto',x:.0,h:.17},in:{auto:1,pillar:'liner',cardHex:0x6e5534,visorHex:0x86704f},dash:{topHex:0x38383a,stack:{w:.25,x:.03,y:.125,panel:'hard',hex:0x2f3032,gap:.006,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.055,dials:1},{t:'radio',h:.050},{t:'cubby',h:.040},{t:'radio',h:.045}]}},mid:{w:.125,h:.23,hex:0x38383a}}),
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,N=M.nose,sg=[1,-1],C=(x,y,a,b,n=f?8:24)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i/n*2*Math.PI),y+b*Math.sin(i/n*2*Math.PI),0])
  // The rounded grille: a broad bright frame, bars both ways, the oval in the middle.
  K.grille(k,s,M,{line:round(GRILLE,0,f?1:5),x0:-.350,x1:.350,y0:.706,y1:.876,kind:'egg',nv:8,n:4,t:.0085,d:.024,stuff:'silver',frame:'chrome',fat:.012});{const p=N(0,.792);k.at([0,.792,p[2]+.006],[-.08,0,0],()=>{k.on('chrome').plate(C(0,0,.060,.034,f?10:28),[],{deep:.030,r:.004});k.box(.150,.014,.012,[0,0,-.006],.004)});K.badge(k,s.brand,[0,.792,p[2]+.012],.024)}
  // Lamps under one glass that runs round into the wing: the main lamp inside, the turn lamp behind a bright rib.
  const L=[[.392,.707,.012],[.800,.710,.05],[1.080,.728,.03],[1.135,.790,.05],[1.125,.866,.02],[.860,.876,.06],[.640,.876,.06],[.500,.852,.06],[.420,.790,.04]]
  K.lens(k,N,L,'silver',{o:-.004,frame:'black',deep:.02});K.lens(k,N,[[.405,.716,.01],[.682,.717,.01],[.700,.866,.02],[.640,.867,.04],[.508,.843,.05],[.432,.786,.04]],'lamp',{o:.004,deep:.008});K.lens(k,N,[[.700,.718,.01],[.800,.720,.04],[1.072,.738,.03],[1.122,.794,.04],[1.114,.857,.015],[.860,.867,.05],[.717,.867,.012]],'lamp',{o:.004,deep:.008})
  // One dark bumper from arch to arch: a sill along its top, cheeks folded round the slot, lamps in hollows, a bright plate under it.
  const e=s.FU+s.FX-1.752,I=round(SLOT,0,f?1:3),W=[[-e,.372,.01],[-.520,.372,.02],[.520,.372,.02],[e,.372,.01],[e,.690,.01],[-e,.690,.01]]
  K.sheet(k,N,W,'clad',{o:.014,deep:.03,edge:.010,holes:[SLOT,...sg.map(q=>C(.640*q,.482,.098,.088))]});K.sweep(k,N,e-.004,[[.010,.704],[.022,.702],[.027,.694],[.027,.640],[.020,.628],[.010,.626]],'clad',{y:.55})
  K.sheet(k,N,[[-.425,.618,.03],[.425,.618,.03],[.570,.392,.02],[-.570,.392,.02]],'clad',{o:.027,edge:.010,deep:.03,holes:[SLOT]})
  K.sheet(k,N,[[-.50,.400],[.50,.400],[.50,.555],[-.50,.555]],'black',{o:-.034,deep:0});K.grille(k,s,M,{line:I,x0:-.47,x1:.47,y0:.418,y1:.542,n:3,nv:7,t:.008,d:.016,stuff:'grille'})
  for(const q of sg){K.sheet(k,N,C(.640*q,.482,.100,.090,f?8:22),'black',{o:.000,r:0,deep:0});K.bezel(k,K.raised(N,.014),C(.640*q,.482,.098,.088,f?8:24),'clad',{w:.008,h:.005,deep:.022,r:null});const x=.632*q,d=.02,g=(N(x+d,.482)[2]-N(x-d,.482)[2])/(N(x+d,.482)[0]-N(x-d,.482)[0]);k.at(N(x,.482),[0,-Math.atan(g)*.6,0],()=>k.at([0,0,.003],[Q,0,0],()=>{const r=.056;k.on('black').lathe([[r*1.30,-.010],[r*1.18,.006],[r*1.06,.008]],f?8:22);k.on('chrome').lathe([[r*1.08,.002],[r*1.04,.012],[r*.95,.010]],f?8:22);k.on('lamp').lathe([[r*.96,.006],[r*.8,.015],[r*.4,.020],[0,.021]],f?8:22)}))}
  K.guard(k,N,.42,.565,.470,.345,.416,{o:.042,w:.045});K.plate(k,s,[0,.586,N(0,.586)[2]+.033],0,0,.42,.105)
  if(!f)k.bone('hood',()=>{for(const q of sg){const p=s.hood(.30*q,.98);k.at([p[0],p[1],p[2]],[.10,0,0],()=>{k.on('black').lathe([[.013,0],[.012,.006],[.006,.010],[0,.010]],10)})}})
  // Its tail; dark panels pressed into three steps along the doors, broad dark arches, the wing's small amber lamp.
  estateTail(k,s,M,{wing:['red','red'],words:[['TIMBER-WAGON',.56,.826,.022],['AWD',-.52,.826,.028]]})
  K.strip(k,s,.800,-.900,[[0,.655],[.010,.652],[.014,.642],[.014,.625],[.008,.612],[.004,.606],[.012,.598],[.014,.588],[.014,.500],[.012,.490],[.004,.482],[.010,.474],[.012,.462],[.012,.410],[0,.396]],'clad');K.strip(k,s,.85,-.93,[[0,.388],[.016,.384],[.022,.368],[.016,.345],[-.02,.330]],'clad',0x57524a)
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.012],[.006,.020],[.040,.024],[.086,.021],[.106,.012],[.112,-.004]]});K.strip(k,s,-1.90,-2.20,[[0,.655],[.012,.650],[.014,.630],[.014,.48],[0,.46]],'clad')
  K.side(k,s,.920,.845,()=>{k.on('black').box(.078,.044,.008,[0,0,.000],.010);k.on('amber').box(.066,.034,.014,[0,0,.003],.010)});K.flaps(k,s,[0,1],{y0:.18,y1:.42,w:.21})
  // Black between the panes, mirrors in the car's colour, dark pulls; a big pane in the roof.
  K.dlo(k,s,{});K.fit(k,s,{wipers:{x:[.52,-.10],len:.58},mirror:{kind:'mod',stuff:'paint',w:.215,h:.130,out:.150},handles:{kind:'mod',stuff:'trim'}});K.sunroof(k,s,-.04,-.86,.43);if(!f)k.on('black').box(.86,.006,.020,[0,s.roof(0,-.45)[1]+.007,-.45],.002)
  // Rails that stand on three feet, two bars across, a pair of skis tip to the rear in their jaws and the poles beside them.
  const X=z=>s.roofX(z)-.040,H=z=>s.roof(X(z),z)[1]-.004,a=.13,b=-1.76
  k.both(()=>{const n=f?6:26;k.on('trim').loft(Array.from({length:n+1},(_,i)=>{const t=i/n,z=lerp(a,b,t),h=.078*Math.min(1,.06+Math.min(t/.13,(1-t)/.10));return [[X(z)-.022,H(z)],[X(z)-.021,H(z)+h*.8],[X(z)-.012,H(z)+h],[X(z)+.010,H(z)+h],[X(z)+.021,H(z)+h*.75],[X(z)+.026,H(z)]].map(([x,y])=>[x,y,z])}),{caps:true});if(!f)for(const [c,d] of [[-.115,-.72],[-.86,-1.56]])k.on('ink',0x0c0d0e).loft(Array.from({length:9},(_,i)=>{const z=lerp(c,d,i/8),e=i===0||i===8?.006:.021;return [[X(z)+.0262,H(z)+.028-e,z],[X(z)+.0225,H(z)+.028+e,z]]}),{closed:false,flip:true})})
  const zs=[-.36,-1.32],Y=Math.max(...zs.map(z=>s.roof(0,z)[1]))+.052;for(const z of zs){k.on('trim').box(2*X(z)+.07,.024,.046,[0,Y,z],.009);k.both(()=>{k.on('black').box(.075,Y-H(z)-.06,.082,[X(z)+.002,(Y+H(z)+.060)/2,z],.014);if(!f)k.on('iron').at([X(z)+.044,Y-.012,z],[0,0,-Q],()=>k.lathe([[.012,0],[.011,.006],[0,.008]],10))})}
  k.bone('cargo',()=>{k.at([0,0,-.84],[0,Math.PI,0],()=>K.skis(k,s,Y+.020,{x:.18,z:0,hex:[0xdde3ea,0xdde3ea],len:1.86,n:1}));k.at([0,0,-.84],[0,Math.PI,0],()=>K.skis(k,s,Y+.020,{x:.40,z:.04,hex:[0xcfd8e2,0xcfd8e2],len:1.78,n:1}))
   if(!f){for(const z of zs)for(const [x,w] of [[-.335,.44],[.215,.42]]){k.on('black').box(w,.030,.056,[x,Y+.022,z],.010);k.box(w-.01,.028,.050,[x,Y+.082,z],.010);for(const q of sg)k.box(.036,.074,.060,[x+q*(w/2-.010),Y+.050,z],.010);k.on('trim').at([x+w/2+.010,Y+.052,z],[0,0,-Q],()=>k.lathe([[.030,0],[.030,.012],[.024,.018],[0,.019]],12));k.on('red').box(.016,.010,.030,[x+w/2-.02,Y+.099,z],.003)}
    for(const x of [.12,.20]){k.on('alloy').rod([x,Y+.052,-.15],[x+.03,Y+.052,-1.62],.0085,8);k.on('black').rod([x,Y+.052,-.15],[x-.004,Y+.052,-.02],.015,8);k.at([x+.028,Y+.052,-1.54],[Q,0,0],()=>k.on('black').lathe([[.040,0],[.036,.004],[.010,.006]],12))}}})
 }}
