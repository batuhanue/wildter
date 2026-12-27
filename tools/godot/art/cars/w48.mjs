import * as K from './kin.mjs'
import {golf} from './w03.mjs'
import {golfunder,golfin} from './w13.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
const HALF=[[.655,.764],[.655,.626],[.642,.604],[.612,.586],[.568,.579],[.522,.586],[.478,.606],[.452,.615]],MOUTH=[...HALF,...HALF.map(([x,y])=>[-x,y]).reverse()].reverse()
/** The first of the line: flat planes, round eyes, black arches. */
export default {...golf,id:'48',gateInner:'liner',name:'Scout 82',wb:2.38,hw:.806,R:.302,tw:.180,rr:.199,track:.700,colours:{paint:0xc18f35,cloth:0x625c50,soft:0x2a2a2b,hard:0x333436,liner:0x857965,carpet:0x232425,rim:0x7f8283,inpaint:0xb0852a,clad:0x3d3b3a,trim:0x3f3c3a,pan:0x8a7448},
 nose:1.830,rear:[[.33,-1.655],[.78,-1.672],[.900,-1.650],[1.405,-1.175]],sill:.315,lowF:.345,lowB:.345,fit:.045,age:[.22,.5,.2],
 edge:[[1.78,.803],[1.68,.838],[1.5,.880],[1.2,.920],[.84,.954],[.02,.962],[-.94,.960],[-1.7,.950]],rail:[[.30,1.390],[-.1,1.432],[-.6,1.442],[-1.14,1.408]],
 sec:[[.315,.036],[.46,.010],[.60,0],[.78,.003],[.88,.012],[.94,.026],[.965,.038]],roll:[.026,.026,.010,.016],A:[[.745,.965],[.285,1.380]],apil:.045,cr:.100,tr:.07,bow:.030,sb:.05,lip:.055,lipY:.030,yt:.770,tf:.05,tb:.035,tum:.195,crown:.014,shut:z=>lerp(.612,.648,(1.77-z)/.95),
 archF:[.368,.20,.694,.26,.345,.345,.052],archB:[.325,.19,.682,.24,.315,.345,.034],doors:[{a:.822,a1:.772,b:-.385,b1:-.368,b2:-.440,sill:.368,hy:.878,win:[[[.665,.988,.018],[-.245,.996,.020],[-.345,1.368,.025],[.232,1.352,.020]]]}],side:[[[-.420,1.000,.03],[-.505,1.366,.03],[-.965,1.342,.05],[-1.150,1.090,.05],[-1.075,1.004,.05]]],dv:[.55,.63,.31,.42],
 hl:[[.643,.0055,.012,{t1:.596}]],swell:(x,z)=>.006*K.smooth(.05,-.05,Math.abs(x)-lerp(.360,.415,(1.70-z)/.75))*K.smooth(1.76,1.6,z),mouth:[MOUTH],drip:'black',dripO:.0075,dripR:.0085,dome:.020,edgeH:.026,filler:{p:[-.80,.909,-1.248]},wheel:{tread:'road',rim:'holes',stuff:'rim',hub:'cap',hubStuff:'steel',dish:.17,n:12,holes:11,hr:.118,hc:.715},
 under:{...golfunder,pipe:{x:.05,cat:.50,muffler:-.05,rear:-1.44,tail:[-.40,.275,-1.72]},tank:[{at:[.23,.315,-.36],size:[.34,.10,.40],stuff:'steel',hex:0x8f7d5a},{at:[.14,.32,-.80],size:[.52,.17,.32]}],well:[.10,-1.40,.24]},
 in:golfin({sz:-0.185,rear:[{z:-.74,heads:0,w:.90}],card:'hard',cardHex:0x3a3a39,pillar:'soft',visorHex:0x7d6f5c,door:{stuff:'vinyl',hex:0x403e3b},seat:{stuff:'cloth',hex:0x5c564b,side:'cloth',sideHex:0x48443c,fold:0x38352f,pipes:1,seam:0x767061,w:.50,back:.60},
  dash:{h:.29,topHex:0x2f3031,stuff:'hard',hex:0x353638,cluster:{w:.38,h:.140,hood:.035,out:.045,kind:'twin',max:220,r:.052},vents:[[-.62,.045,.08,.045],[.60,.045,.09,.05]],stack:{w:.24,x:.015,y:.115,panel:'hard',hex:0x292a2c,list:[{t:'radio',h:.050},{t:'deck',h:.042},{t:'vents',h:.052},{t:'knobs',h:.032,n:4}]}},
  wheel:{kind:'t4',spokes:4,hub:'pad',r:.186,t:.0150},mid:{w:.115,h:.17,hex:0x303133,gear:{boot:'soft',h:.19,x:.01},transfer:null,brake:{x:.04}}}),
 within(k,s,r){if(k.far)return
  // Two small dials and the ash drawer in the console's upright face.
  const z=r.dz-.035,y=r.dy-.26;k.on('hard',0x2e2f31).box(.20,.20,.10,[0,y-.02,z+.055],.010);k.on('inblack').box(.17,.060,.008,[0,y+.035,z+.004],.003);for(const q of [-.042,.042])k.at([q,y+.035,z-.001],[-Math.PI/2,0,0],()=>{k.on('inchrome').lathe([[.025,0],[.026,.004],[.023,.007]],20);k.on('dial').lathe([[.023,.003],[0,.003]],20);k.on('needle').box(.002,.0012,.018,[0,.0045,.004],.0004,[0,q>0?.8:-.5,0])});k.on('hard2').box(.16,.055,.008,[0,y-.050,z+.003],.004)},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,N=M.nose,sg=[1,-1],X=.553,Y=.678,R=.094,out=K.raised,xg=.444
  // The face: one black frame with a round lamp at each end, that hangs a little below it, and five thick louvres between them.
  K.sheet(k,N,MOUTH,'ink',{o:-.056,deep:0,r:null});K.bezel(k,N,MOUTH,'trim',{w:.007,h:.005,deep:.050,r:null})
  for(const q of sg){const n=f?14:36,C=X*q,O=[[.448,.761],[.652,.761],[.652,.627],[.640,.607],[.610,.589],[.568,.582],[.524,.589],[.480,.609],[.448,.619]].map(([x,y])=>[x*q,y]),H=Array.from({length:n},(_,i)=>[C+Math.cos(i/n*2*Math.PI)*(R+.001),Math.min(.7605,Math.max(.584,Y+Math.sin(i/n*2*Math.PI)*(R+.001)))]).map(([x,y])=>[q*Math.min(.6510,Math.max(.4490,x*q)),y])
   k.on('trim',0x2f2d2c).panel(q>0?O:[...O].reverse(),[H],out(N,-.016),{r:.002,deep:.04})
   if(!f)k.on('trim').box(.008,.142,.048,[.447*q,.690,N(.447*q,.69)[2]-.022],.003)}
  K.lamp(k,M,{kind:'round',x:X,y:Y,r:.0880,o:-.010,ring:'grille',yaw:.05})
  for(let i=0;i<5;i++){const y=lerp(.636,.741,i/4),xs=(f?[-1,0,1]:[-1,-.7,-.4,0,.4,.7,1]).map(v=>v*xg);k.on('grille',0x57504a).loft([[-.030,-.004],[-.010,-.0074],[-.004,-.0055],[-.006,.0035],[-.030,.0060]].map(([o,d])=>xs.map(x=>{const p=N(x,y+d);return [p[0],p[1],p[2]+o]})),{closed:false})}
  // The maker's square in the middle of them.
  {const p=N(0,.697),z=p[2]+.004;k.on('chrome').box(.084,.096,.012,[0,.697,z],.004);if(!f){k.on('silver',0x8d877c).box(.070,.082,.004,[0,.697,z+.0062],.002);K.badge(k,s.brand,[0,.697,z+.0085],.033)}}
  // A beam on its own line: worn pale on top, the face with a groove, ends that run on to the arch.
  const FB=[[0,1.874],[.35,1.870],[.62,1.856],[.712,1.836],[.764,1.720],[.800,1.592]],RB=[[0,-1.775],[.40,-1.768],[.68,-1.752],[.772,-1.708],[.812,-1.600],[.815,-1.530]],P=[[-.075,.584],[-.012,.560],[.000,.546],[.0015,.512],[-.004,.509],[-.004,.501],[.0015,.498],[.0015,.455],[-.010,.443],[-.075,.440]]
  for(const B of [FB,RB]){K.wrap(k,B,P,'trim',{hex:0x45403d});if(!f)K.wrap(k,B,[[-.078,.588],[-.011,.5635],[.0015,.5485],[.0018,.5400],[-.004,.5400],[-.078,.578]],'trim',{hex:0x645c55})}
  for(const q of sg){k.at([.574*q,.482,1.8625],[0,q*.055,0],()=>{k.on('black').box(.166,.050,.010,[0,0,.001],.004);if(!f)k.on('trim',0x7d756c).box(.160,.0025,.004,[0,-.0235,.005],.001);k.on('amber',0xc05a1c).box(.146,.036,.012,[0,0,.004],.004);if(!f)for(const x of [-.045,0,.045])k.on('amber',0x9a4212).box(.002,.034,.003,[x,0,.0098],.0005)})}
  K.plate(k,s,[0,.470,1.8835],0,-.05,.44,.102)
  // Three cuts for air at each end of the apron; the black lip hangs from it.
  if(!f)for(const q of sg)for(const [a,b] of [[.655,.395],[.545,.402],[.430,.402]])K.sheet(k,N,[[(a+.004)*q,b-.022],[(a+.013)*q,b-.022],[(a-.014)*q,b+.022],[(a-.023)*q,b+.022]],'ink',{o:.0035,deep:.001,r:null})
  K.wrap(k,[[0,1.824],[.42,1.820],[.592,1.796],[.660,1.735],[.722,1.655]],x=>{const d=Math.max(0,(x-.592)/.13)*.062;return [[-.05,.372],[.012,.366],[.020,.352],[.002,.276+d],[-.010,.268+d],[-.05,.276+d]]},'trim',{hex:0x4a4542})
  // Air for the cabin, the two sharp pleats.
  K.hoodslots(k,s,.985,.040,.335,16,{len:.092,w:.0125})
  // Behind: the hatch under its slanting pane, small square lamps, the plate between them.
  K.lid(k,s,{y0:.612,y1:1.372,win:[[-.575,.965,.05],[.575,.965,.05],[.470,1.312,.06],[-.470,1.312,.06]]})
  const L=(a,b,c,d,st,hex)=>K.lens(k,T,[[a,c],[b,c],[b,d],[a,d]],st,{o:.014,rib:.018,r:.005,hex});L(.500,.742,.752,.800,'amber');L(.500,.742,.690,.746,'red');L(.590,.742,.636,.684,'red');L(.500,.584,.636,.684,'clear');k.faint(()=>{for(const q of sg)K.bezel(k,T,[[.494*q,.630,.008],[.748*q,.630,.008],[.748*q,.806,.008],[.494*q,.806,.008]],'black',{w:.005,h:.010,deep:.005})})
  K.plate(k,s,[0,.690,s.dish(0,.690)-.010],Math.PI,0,.46,.100);K.skirt(k,s,T,.86,.606,.345)
  k.bone('hatch',()=>{const D=(x,y,o)=>[x,y,s.dish(x,y)-o];if(!f){K.bezel(k,T,[[-.262,.626,.018],[.262,.626,.018],[.276,.762,.018],[-.276,.762,.018]],'paint',{w:.007,h:.004,deep:.002});k.on('black').box(.32,.020,.026,D(0,.757,.008),.006);k.both(()=>k.on('lamp').box(.045,.008,.018,D(.095,.745,.010),.002));k.at(D(0,.812,.002),[-Q,0,0],()=>{k.on('black').lathe([[.024,-.002],[.022,.008],[.016,.010]],20);k.on('chrome').lathe([[.016,.008],[.015,.014],[0,.0145]],18)})
    const a=1.0;k.on('black').at(D(0,.940,.002),[-Q,0,0],()=>k.lathe([[.016,-.002],[.015,.020],[0,.022]],12));k.tube([D(0,.940,.024),D(-.14,.985,.028),D(-.24,1.012,.024)],.0055,6);k.tube([D(-.02,.980,.014),D(-.20,1.008,.016),D(-.42,1.040,.014)],.0055,6)}
   K.emblem(k,s,0,.875,.036);K.script(k,s,'SCOUT',-.50,.868,.026);K.script(k,s,'82',.50,.868,.026,'red')})
  // Broad black arches, the band between them, the fine black line under the windows with its pressed edge.
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.003,.028],[.004,.040],[.022,.043],[.046,.036],[.060,.016],[.064,-.004]]})
  K.strip(k,s,.86,-.86,[[0,.539],[.009,.537],[.014,.529],[.014,.484],[.009,.476],[0,.474]],'clad')
  {const c=d=>z=>.783+d-.034*Math.max(0,(z-.80)/.93)**1.6;K.strip(k,s,1.735,-1.60,[[-.001,c(.0055)],[.0035,c(.0045)],[.0035,c(-.0045)],[-.001,c(-.0050)]],'black');K.strip(k,s,1.735,-1.60,[[-.001,c(-.0045)],[.0055,c(-.0085)],[.0060,c(-.0120)],[-.001,c(-.0270)]],'paint')}
  K.side(k,s,1.715,.700,()=>{k.on('black').box(.096,.056,.008,[0,0,.000],.006);k.on('red',0xa8381f).box(.080,.042,.014,[0,0,.003],.006);if(!f)k.on('red',0x7a2312).box(.034,.024,.003,[-.006,0,.0098],.002)})
  K.side(k,s,.893,.727,()=>{k.on('black').box(.064,.040,.006,[0,0,.000],.014);k.on('amber',0xb0501f).box(.052,.030,.014,[0,0,.003],.012)})
  // Flat black pulls with the lock over them.
  k.bone('doorL',()=>K.side(k,s,-.222,.878,()=>{k.on('ink').box(.226,.032,.005,[0,0,0],.006);k.on('black').box(.216,.020,.022,[0,.002,.010],.006);k.on('black').box(.044,.024,.026,[.088,.002,.012],.007);if(!f)k.at([-.012,.034,.001],[Q,0,0],()=>{k.on('steel',0x6e5a3a).lathe([[.018,-.001],[.017,.005],[.012,.007]],18);k.on('ink').lathe([[.012,.006],[0,.0065]],14)})}))
  // The black cap of the tank on the flank, ribbed to grip.
  k.other(()=>{const p=s.skin(...s.at(-1.248,.909)),q=s.skin(...s.at(-1.248,.949));k.at(p,[0,Q,0],()=>k.at([0,0,0],[-Math.atan2(p[0]-q[0],.04),0,0],()=>{k.at([0,0,-.002],[Q,0,0],()=>{k.on('ink').lathe([[.056,0],[.055,.004],[.047,.0045]],f?10:28);k.on('black').lathe([[.048,.002],[.047,.007],[.043,.0085],[.036,.0065],[0,.0065]],f?10:28)});if(!f){k.on('black').box(.015,.066,.008,[0,0,.0085],.003);k.on('steel').at([0,0,.0125],[Q,0,0],()=>k.lathe([[.0085,0],[.008,.002],[0,.002]],12))}}))})
  K.fit(k,s,{wipers:{x:[.505,-.005],len:.60},mirror:{kind:'square',stuff:'trim',w:.180,h:.118,z:.575,y:1.050,out:.110},handles:null});K.bars(k,s,[-.03,-.840],{y:1.540,w:.520,stuff:'trim',r:.0155,drop:.026})
  if(!f)k.on('black').rod(K.add(s.roof(0,-1.02),[0,-.01,0]),K.add(s.roof(0,-1.02),[0,.30,-.24]),.003,5)
 }}
