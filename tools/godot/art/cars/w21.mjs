import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The small square one on a ladder frame. */
export default {
 id:'21',brand:'Taro',name:'Ibex 4x4',wb:2.25,hw:.755,R:.352,tw:.225,rr:.195,track:.690,colours:{paint:0x4d6856,cloth:0x3c3e40,soft:0x2b2d2e,hard:0x34373a,liner:0x6b7466,carpet:0x26282a,clad:0x1c2024,inpaint:0x3e5847},
 nose:1.660,rear:[[.55,-1.66],[1.182,-1.662],[1.60,-1.585]],sill:.47,lowF:.54,lowB:.54,yt:1.030,mouth:[[[-.692,.835,.05],[-.655,.800,.04],[-.36,.752,.06],[.36,.752,.06],[.655,.800,.04],[.692,.835,.05],[.692,.988,.028],[-.692,.988,.028]]],
 edge:[[1.64,1.078],[1.1,1.128],[.72,1.166],[.52,1.168],[-.037,1.163],[-1.66,1.162]],rail:[[.41,1.652],[-.30,1.660],[-1.50,1.628]],
 sec:[[.47,.022],[.60,.006],[.715,.004],[.735,0],[.90,0],[1.03,.006],[1.115,.018]],roll:[.030,.030,.018,.020],
 A:[[.58,1.148],[.35,1.649]],C:null,cr:.085,tr:.060,bow:.016,sb:.030,lip:.045,lipY:.03,tf:.018,tb:.015,tum:.062,post:.060,postU:.052,ledge:.010,dome:.026,edgeH:.030,crown:.012,drip:'paint',cowl:5,hl:[[.60,.010,.03],[.962,0,.020]],
 swell:(x,z,h)=>.036*K.smooth(h-.006,h-.036,Math.abs(x))*K.smooth(.60,.74,z),
 trap:1,archF:[.46,.29,.845,.17],archB:[.46,.29,.845,.17],doors:[{a:.60,b:-.535,b1:-.535,b2:-.50,sill:.49,hy:1.012,hz:.125,m:.075,mb:.020,mt:.052,r:.05}],side:[[[-.640,1.190,.05],[-.625,1.582,.055],[-1.330,1.565,.075],[-1.385,1.190,.06]]],dv:[.725],
 wheel:{tread:'mud',rim:'holes',holes:8,hr:.078,hc:.735,stuff:'black',hex:0x2b2e30,hub:'cap',capStuff:'black',dish:.30},spare:{at:[.06,1.02,-1.735]},
 under:{kind:'ladder',transfer:1,rail:.36,engine:{n:4,cover:'cover',air:'cover'},box:{auto:0,L:.42},front:{kind:'solid',spring:'coil',off:-.18,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:-.22,cat:.42,muffler:-.50,L:.34,rear:-1.45,tail:[-.46,.44,-1.62]},tank:{at:[.22,.455,-.55],size:[.26,.18,.46]},more(k,s,g){if(!k.far)k.on('steel').at([0,.50,-1.44],[0,0,Q],()=>k.lathe([[0,-.20],[.04,-.20],[.055,-.18],[.055,.18],[.04,.20],[0,.20]],18));K.shield(k,[-.30,1.52,.30,1.20],.50,{holes:4})}},
 in:{sz:-0.315,back:-1.55,rear:[{z:-.99,heads:[-.34,.34],w:1.16}],card:'hard',cardHex:0x303336,pillar:'liner',tunnel:[.15,.17],door:{stuff:'cloth',hex:0x3f4244},pod:1,
  seat:{stuff:'cloth',hex:0x47494a,side:'cloth',sideHex:0x35373a,pipes:3,seam:0x5a5d5e,fold:0x2c2e30,w:.50,back:.62,bolster:.07},
  dash:{h:.29,stuff:'hard',hex:0x35383b,topHex:0x33363a,cluster:{w:.40,h:.145,hood:.02,out:.05,kind:'mod',max:180,rev:8,ring:'orange',r:.052},vents:[[-.60,.03,.055,.055],[.63,.03,.055,.055]],grab:1,trim:'hard2',trimHex:0x4b4f52,trimY:-.02,trimH:.03,
   stack:{w:.27,x:.03,y:.10,panel:'hard',hex:0x2a2c2e,gap:.008,list:[{t:'screen',h:.110,sw:.74},{t:'vents',h:.052,hazard:1},{t:'heater',h:.055,dials:1},{t:'switches',h:.034,n:5,lit:[1]}]}},
  wheel:{kind:'air',hub:'round',hr:.062,r:.192,trim:'hard2',badge:.026},mid:{w:.13,h:.17,gear:{ribs:6,h:.26,x:.02,z:.24},transfer:{x:-.05,h:.17,z:.05},brake:{x:.05},cups:1}},
 body(k,s){
  const f=k.far,F=s.mouth[0],M=K.front(k,s),T=M.tail,N=M.nose,A=Math.abs
  // One dark mask with softened corners: a bowl for either lamp, five fields of slots between them, small amber ones outside.
  K.sheet(k,N,[[-.33,.775],[.33,.775],[.33,.980],[-.33,.980]],'black',{o:-.034,deep:0});K.sheet(k,N,F,'clad',{o:.004,deep:.03,edge:.005,holes:[rect(-.305,.792,.305,.966,.014,2),...[1,-1].map(q=>K.disc(.468*q,.884,.098,f?10:30))]});K.bezel(k,N,F,'black',{w:.005,h:.007,deep:.006})
  K.grille(k,s,M,{x0:-.300,x1:.300,y0:.797,y1:.961,n:4,nv:4,t:.021,d:.010,stuff:'clad'});for(const q of [1,-1]){const c=N(.468*q,.884),n=N(.40*q,.884),t=Math.atan2(n[2]-c[2],A(c[0]-n[0]))*q;k.at([c[0],c[1],c[2]],[0,t,0],()=>k.at([0,0,0],[Q,0,0],()=>k.on('clad').lathe([[.099,.003],[.092,-.010],[.080,-.034]],f?10:30)))}
  K.lamp(k,M,{kind:'round',x:.468,y:.884,r:.080,o:-.020,ring:'chrome'});for(const q of [1,-1]){const p=N(.628*q,.942);k.at(p,[Q,0,.18*q],()=>{k.on('black').lathe([[.033,-.004],[.032,.006],[.028,.007]],f?8:20);k.on('amber').lathe([[.028,.003],[.026,.012],[.014,.018],[0,.019]],f?8:20)})}
  {const p=N(0,.905);k.on('silver').at([0,.905,p[2]+.003],[Q,0,0],()=>k.lathe([[.030,-.012],[.030,.004],[.026,.008],[0,.009]],f?8:22));if(!f)K.badge(k,s.brand,[0,.905,p[2]+.012],.024)}
  // The bumper in three pieces: strong corners with a pocket for the lamp, between them a dark mouth over a lip.
  K.sweep(k,N,1.02,[[0,.742],[.060,.738],[.104,.722],[.128,.696],[.134,.640],[.128,.540],[.108,.500],[.060,.478],[0,.472]],'clad',{y:.74,slim:.62});const W=K.wall(N,.70);
  K.sheet(k,W,[[-.325,.520,.012],[.325,.520,.012],[.345,.660,.02],[-.345,.660,.02]],'black',{o:.1355,deep:.004});if(!f){k.on('clad');for(let i=0;i<4;i++){const y=.546+i*.030;k.box(.62,.010,.012,[0,y,W(0,y)[2]+.139],.003)}for(const x of [-.17,0,.17])k.box(.012,.125,.010,[x,.590,W(x,.6)[2]+.138],.003)}
  K.sweep(k,N,.42,[[.10,.530],[.150,.528],[.160,.515],[.160,.468],[.146,.452],[.10,.450]],'clad',{y:.74});K.bezel(k,W,[[-.355,.505],[.355,.505],[.378,.700],[-.378,.700]],'clad',{w:.012,h:.140,deep:-.120});
  for(const q of [1,-1]){const O=K.raised(W,.129),L=[[.470,.530],[.740,.548],[.735,.655],[.490,.668]].map(([a,b])=>[a*q,b]);K.bezel(k,O,q>0?L:[...L].reverse(),'clad',{w:.010,h:.010,deep:.01,r:.03});const p=O(.610*q,.596);k.at(p,[Q,0,.20*q],()=>{k.on('black').lathe([[.052,-.006],[.051,.008],[.042,.010]],f?8:22);k.on('lamp').lathe([[.042,.004],[.038,.012],[.020,.017],[0,.018]],f?8:22)})}
  // The tube before it, brushed skid plate at its foot, two caged lamps on its top rail.
  const Z=s.nose+.172;k.on('trim').tube(bend([[-.40,.400,Z-.22],[-.435,.345,Z-.055],[-.425,.375,Z-.010],[-.295,.705,Z],[.295,.705,Z],[.425,.375,Z-.010],[.435,.345,Z-.055],[.40,.400,Z-.22]],.075,f?2:5),.030,f?6:14);
  k.at([0,.352,Z-.085],[.50,0,0],()=>{k.on('silver').panel(round([[-.320,0,.02],[.320,0,.02],[.372,.112,.012],[-.372,.112,.012]],0,f?1:3),f?[]:Array.from({length:5},(_,i)=>round([[-.250+i*.110,.030,.010],[-.198+i*.110,.030,.010],[-.180+i*.110,.082,.010],[-.232+i*.110,.082,.010]],0,3)),(x,y)=>[x,y,0],{deep:.010,r:.003,back:true})});k.on('black').box(.66,.02,.20,[0,.468,Z-.13],.006)
  K.lamps(k,[[-.215,.824,Z+.030],[.215,.824,Z+.030]],{r:.096,ring:'black',cage:1});if(!f)k.both(()=>k.on('trim').box(.045,.055,.030,[.205,.728,Z-.005],.006))
  // Slots before the screen; the lines of the lid over the wings.
  if(!f)k.bone('hood',()=>{k.on('ink',0x14110e);for(let i=0;i<15;i++){const x=-.23+i*.033;k.panel(rect(-.006,0,.006,.052,.005,2),[],(a,b)=>{const p=s.hood(x+a,.665+b);return [p[0],p[1]+.0016,p[2]]},{flip:true,r:0,deep:0})}})
  k.both(()=>{const p=s.skin(...s.at(.735,.930));k.at([p[0],p[1],p[2]],[0,0,-Q],()=>{k.on('black').lathe([[.026,-.002],[.025,.004],[.022,.005]],f?6:16);k.on('amber').lathe([[.022,.002],[.020,.010],[.010,.014],[0,.015]],f?6:16)})})
  // Behind: one door hung on the car's right with the spare on it, lamps in the bumper.
  K.lid(k,s,{y0:.62,y1:1.595,x0:-.545,x1:.545,bone:'hatch',hinge:'right',swing:1.6,win:{y0:1.185,y1:1.545,m:.060,r:.06}});K.sweep(k,T,1.0,[[0,.650],[.060,.648],[.100,.632],[.112,.600],[.112,.510],[.096,.480],[.050,.470],[0,.470]],'clad',{y:.70,slim:.62});const B=K.wall(T,.70)
  for(const q of [1,-1]){K.lens(k,B,[[.440*q,.545],[.585*q,.545],[.585*q,.610],[.440*q,.610]],'red',{o:.1145,both:false,r:.012,frame:'black',rib:.02});K.lens(k,B,[[.600*q,.545],[.680*q,.545],[.680*q,.610],[.600*q,.610]],'amber',{o:.1125,both:false,r:.012,frame:'black',rib:.02});K.lens(k,B,[[.365*q,.545],[.425*q,.545],[.425*q,.610],[.365*q,.610]],q>0?'clear':'red',{o:.1145,both:false,r:.012,frame:'black'})}
  K.sheet(k,T,[[-.66,1.150],[.66,1.150],[.66,1.163],[-.66,1.163]],'paint',{o:.006,deep:.012});K.plate(k,s,[-.36,.795,s.dish(-.36,.795)-.010],Math.PI,0,.30,.15)
  k.bone('hatch',()=>{k.on('frame');k.box(.22,.22,.09,[.06,1.02,s.dish(0,1.02)-.045],.02);K.script(k,s,'IBEX',-.33,1.085,.034,'silver');k.on('black').box(.13,.036,.030,[-.43,.975,s.dish(-.43,.975)-.016],.010)});if(!f){k.on('paint');for(const y of [.78,1.10])for(const d of [0,1])k.box(d?.075:.060,.052,.018,[d?.500:.590,y,s.dish(.54,y)-.008],.005);k.on('steel');for(const y of [.78,1.10])k.rod([.545,y-.034,s.dish(.545,y)-.018],[.545,y+.034,s.dish(.545,y)-.018],.010,8)}K.hitch(k,-1.72,.46);k.both(()=>K.shackle(k,[.38,.44,-1.66]))
  // Broad dark arches that run into the sill, the crease under the panes.
  K.flares(k,s,{stuff:'clad',prof:[[-.012,-.03],[-.012,.040],[.004,.064],[.030,.070],[.062,.060],[.096,.022],[.106,-.004]],bolts:0});K.strip(k,s,.70,-.68,[[0,.500],[.026,.494],[.046,.470],[.050,.425],[.036,.385],[-.02,.372]],'clad');k.both(()=>{const z=-.60;k.faint(()=>k.on('ink',0x14110e).tube([.66,1.0,1.152].map(y=>{const p=s.skin(...s.at(z,y));return [p[0]-.001,y,z]}),.0025,4))});K.strip(k,s,-.56,-1.60,[[0,1.128],[.007,1.124],[.007,1.114],[0,1.110]],'paint');
  K.fit(k,s,{wipers:{x:[.46,-.10],len:.46},mirror:{kind:'square',w:.18,h:.165,out:.15},handles:{kind:'flap'}});K.fuel?.(k,s,-1.30,-1.46,.955,1.075,{side:-1,r:.02})
  // Two flat bars over the roof, the basket on them with a plate against the wind.
  K.bars(k,s,[-.12,-1.02],{flat:1,y:1.782});const Y=1.812;K.rack(k,s,{a:.10,b:-1.22,w:.50,h:.125,n:11,feet:0,taper:.022,y:Y,r:.012});k.on('trim').loft([[.112,Y-.012],[.128,Y+.128]].map(([z,y])=>[-.505,-.46,0,.46,.505].map(x=>[x,y,z-(A(x)>.5?.03:0)])),{closed:false});k.loft([[.104,Y-.012],[.120,Y+.128]].map(([z,y])=>[-.505,-.46,0,.46,.505].map(x=>[x,y,z-(A(x)>.5?.03:0)])),{closed:false,flip:true})
  K.flaps(k,s,[1],{y0:.24,y1:.50})
 }}
