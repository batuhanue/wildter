import * as K from './kin.mjs'
import {sub,unit} from '../wildter/kit.mjs'
const {rect,round,lerp,bend,disc}=K,Q=Math.PI/2
/** Wings that stand apart from a narrow bonnet: a flat shelf over each wheel, rounded at its edge. L: its line in (z, y) from the sill up and over. */
export function wings(k,s,L,{x0=.50,x1=.83,stuff='paint',lip=.050}={}){
 const f=k.far,P=bend(L.map(([z,y])=>[0,y,z]),.10,f?2:5),n=P.length;k.both(()=>{
  const R=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],t=unit(sub(b,a)),N=[0,t[2],-t[1]];return [[x0,0],[lerp(x0,x1,.5),.004],[x1-.030,0],[x1-.010,-.006],[x1,-.020],[x1,-lip],[x1-.006,-lip],[x1-.008,-.022],[x1-.030,-.010],[x0,-.010]].map(([x,h])=>[x,p[1]+N[1]*h,p[2]+N[2]*h])});k.on(stuff).loft(R,{closed:true,caps:true,flip:true})})
}
export default {
 id:'27',calm:1,brand:'Kuroda',name:'FJ-Classic',wb:2.285,hw:.832,R:.385,tw:.235,rr:.195,track:.720,colours:{paint:0x747457,paint2:0xe4dfd0,cloth:0x6d6d4c,soft:0x2f302c,hard:0x5f6047,liner:0x8a8a70,carpet:0x3a392d,rim:0xb3a37e,inpaint:0x6b6c50,clad:0x3a3c37},
 nose:1.53,rear:[[.5,-1.8],[1.113,-1.8],[2,-1.825]],sill:.60,lowF:.70,lowB:.62,slim:[.665,.560,.545],
 edge:[[1.517,1.105],[1.2,1.194],[.268,1.305],[-.251,1.285],[-1.78,1.204]],rail:[[.133,1.851],[-.242,1.873],[-1.803,1.894]],
 sec:[[.60,.018],[.74,.004],[.95,0],[1.10,.003],[1.19,.012]],roll:[.055,.045,.012,.016],
 A:[[.24,1.296],[.15,1.844]],C:null,cr:.045,tr:.050,bow:.012,sb:.02,lip:.05,lipY:.035,tf:0,tb:.0,tum:0.057,post:.06,postU:.06,ledge:.006,dome:.030,edgeH:.045,crown:.034,roofStuff:'paint2',headerStuff:'paint',drip:'paint2',cowl:0,hz:.690,
 swell:(x,z)=>.030*K.smooth(.30,.18,Math.abs(x))*K.smooth(.8,1.55,z),
 trap:[1,0],archF:[.52,.30,.695,.10],archB:[.46,.29,.985,.20],nowell:[1,0],doors:[{a:.195,b:-.53,b2:-.52,sill:.64,hy:1.131,m:.05}],
 side:[[[-.621,1.334,.05],[-.632,1.798,.05],[-1.685,1.809,.05],[-1.672,1.289,.05]]],sideBars:[[-1.03,1.265,1.765]],
 mouth:[rect(-.455,.790,.455,1.045,.03,3)],wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.30},spare:{at:[-.40,1.10,-1.985]},
 under:{kind:'ladder',transfer:1,rail:.36,engine:{type:'I',n:6,cover:'black',air:'round',airR:.13},box:{auto:0,L:.45},front:{kind:'solid',spring:'leaf',off:-.17,drive:1},rear:{kind:'solid',spring:'leaf',leaf:.56},pipe:{x:-.22,cat:.42,muffler:-.42,L:.36,rear:-1.58,tail:[-.46,.50,-1.72]},tank:[{at:[.22,.52,-.52],size:[.22,.20,.38]},{at:[0,.55,-1.50],size:[.56,.20,.34]}],
  more(k,s,g){k.on('frame').box(.66,.07,.10,[0,g.mid-.08,-.12],.012);if(!k.far){k.on('black');for(const x of [-.18,-.06,.06,.18])k.at([x,g.mid-.118,-.12],[Q*2,0,0],()=>k.lathe([[.022,0],[0,.001]],12))}
   // The bare frame ahead of the grille, with its horns and tow hooks.
   k.on('frame');k.both(()=>{k.box(.06,.11,.34,[.33,.62,1.78],.008)});k.box(.72,.08,.06,[0,.62,1.66],.008);k.both(()=>K.shackle(k,[.33,.555,1.88]))}},
 gateInner:'inpaint',in:{sz:-0.51,st:.90,wc:[.366,1.115,.035],eye:[.366,1.52,-.27],back:-1.70,rear:[{z:-.96,heads:0,w:1.02}],card:'inpaint',cardHex:0x6d6e52,pillar:'inpaint',liner:'liner',visorHex:0x9a9a80,tunnel:[.17,.17],floor:'mat',carpetHex:0x34342c,mats:1,door:{stuff:'inpaint',hex:0x66674c,plain:0,arm:'inblack'},grab:'inblack',
  seat:{stuff:'leather',hex:0x6f7050,side:'leather',sideHex:0x62634a,pipes:5,seam:0x989a74,fold:0x4e4f3a,w:.50,back:.56},
  dash:{h:.30,topHex:0x2f312c,stuff:'inpaint',hex:0x66674c,under:'inblack',cluster:{w:.34,h:.135,hood:.012,out:.020,kind:'one',stuff:'hard',hex:0x8a8a74,rimHex:0x54553f,max:160,r:.058},vents:[],glove:[.34,-.120,.70,.035],gloveHex:0x6d6e52,
   list:[{t:'plate',x:.06,y:-.055,w:.22,h:.10,stuff:'inblack'},{t:'radio',x:.06,y:-.030,w:.19,h:.050,z:.008},{t:'cubby',x:.06,y:-.082,w:.17,h:.032,z:.008},{t:'knobs',x:.10,y:.060,w:.30,h:.028,n:6},{t:'knobs',x:-.62,y:.045,w:.08,h:.030,n:2}]},
  wheel:{kind:'t4',spokes:3,hub:'round',hr:.050,r:.212,t:.0125,stuff:'soft',badge:.024},mid:{box:0,gear:{ribs:6,s:1.0,h:.30,x:.06,z:.30},transfer:{x:-.09,h:.21,z:.24},brake:{x:.10,z:-.02}}},
 within(k,s,r){
  // The ball compass on the dash, warm air box and vents under it, the console by the seat with its own little lever.
  if(k.far)return;const y=r.dy+.010,z=r.dz+.05;k.on('inblack').at([-.08,y,z],[0,0,0],()=>k.lathe([[.040,0],[.042,.010],[.034,.026],[.030,.032]],20));k.on('dial').at([-.08,y+.028,z],[0,0,0],()=>k.lathe([[.030,0],[.034,.012],[.031,.026],[.020,.038],[0,.043]],20));k.on('mark');for(let i=0;i<12;i++){const a=i*Math.PI/6;k.box(.003,.007,.0015,[-.08+Math.sin(a)*.0345,y+.042,z+Math.cos(a)*.0345],.0004,[0,a,0])}
  k.on('hard',0x3c3d34).box(.30,.13,.12,[-.06,r.dy-.40,r.dz+.03],.010);for(const x of [-.125,.005]){k.on('black').box(.10,.045,.004,[x,r.dy-.375,r.dz-.031],.002);k.on('hard');for(let i=0;i<5;i++)k.box(.004,.040,.006,[x-.036+i*.018,r.dy-.375,r.dz-.034],.001)}
  k.on('hard',0x5d5e46).box(.16,.20,.38,[-.10,r.fl+.24,r.sz+.02],.014);k.on('inblack').at([-.10,r.fl+.34,r.sz+.10],[0,0,0],()=>k.lathe([[.030,0],[.012,.006],[.006,.03],[.006,.06],[.018,.07],[.020,.085],[0,.095]],14))},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,F=s.F
  // Inner wings and the walls beside the bonnet, then the wings.
  k.both(()=>{k.on('black').panel([[.67,.52],[.67,1.0],[1.62,.98],[1.62,.62],[1.50,.60]],[],(z,y)=>[.505,y,z],{flip:true,r:0,deep:0});k.quad([.50,.60,.664],[.50,1.10,.664],[s.hw-.03,1.10,.664],[s.hw-.03,.60,.664])})
  wings(k,s,[[.618,.60],[.700,.720],[.790,.925],[1.05,.955],[1.44,.945],[1.600,.900],[1.665,.795]],{x0:.500,x1:.838});k.both(()=>{k.on('paint').box(.012,.20,.40,[.548,.90,1.10],.004)})
  for(const q of [1,-1]){k.on('black').box(.105,.012,.075,[q*.705,.958,1.47],.004);k.on('paint').box(.100,.085,.070,[q*.705,1.000,1.465],.014);k.on('amber').box(.088,.066,.018,[q*.705,1.002,1.505],.008);k.on('amber').box(.012,.050,.045,[q*.758,1.002,1.468],.005)}
  // The pale mask with its lamps, the net between them, slots below, the scoop over it.
  const z0=s.nose,m=(x,y)=>{const p=M.nose(x,y);return [x,y,p[2]+.012]},frame=round([[-.470,.785,.05],[.470,.785,.05],[.470,1.050,.09],[-.470,1.050,.09]],0,f?1:6),hole=rect(-.225,.825,.225,1.010,.018,3)
  k.on('plate',0xb9b18f).panel(frame,[hole,...[1,-1].map(q=>disc(.350*q,.918,.080,f?10:30)),...(f?[]:[1,-1].map(q=>round([[.350*q-.07,.800,.008],[.350*q+.07,.800,.008],[.350*q+.07,.818,.008],[.350*q-.07,.818,.008]],0,2)))],m,{du:f?[]:K.range(-.45,.45,.15),r:.010,deep:.045});k.on('black').panel(rect(-.45,.80,.45,1.03),[],(x,y)=>[x,y,z0-.045],{r:0,deep:0})
  if(!f){k.on('grille');for(let i=1;i<21;i++){const x=-.225+i*.0214;k.box(.004,.186,.006,[x,.9175,z0-.012],.001)}for(let i=1;i<10;i++)k.box(.45,.004,.006,[0,.825+i*.0185,z0-.008],.001);k.on('plate',0xb9b18f).box(.45,.010,.012,[0,.9175,z0-.002],.003)}K.badge(k,s.brand,[0,.918,z0+.010],.036)
  K.lamp(k,M,{kind:'round',x:.350,y:.918,r:.074,o:.002,ring:'chrome'});if(!f){k.on('black').panel(rect(-.24,.0,.24,.034,.015,3),[],(x,y)=>{const p=s.hood(x,s.N-.02);return [x,p[1]-.012+y*.9,p[2]+.030-y*.5]},{r:.002,deep:.004});k.on('black');for(const q of [-.18,.18])k.box(.20,.022,.010,[q,.742,z0+.002],.004)}
  k.on('paint');k.bone('hood',()=>k.loft([[0,0],[.018,.004],[.030,-.006],[.034,-.026]].map(([h,d])=>K.range(-.30,.301,.06).map(x=>{const p=s.hood(x,s.N-.10);return [x,p[1]+h*K.smooth(.30,.20,Math.abs(x)),p[2]+.02+(h/.034)*.090+d]})),{closed:false,flip:false}))
  // The steel channel for a bumper.
  const B=[[0,.690],[.018,.700],[.150,.700],[.160,.690],[.160,.585],[.150,.575],[.018,.575],[0,.585]];k.on('bumper').loft([-.80,-.78,-.40,0,.40,.78,.80].map(x=>B.map(([d,y])=>[x,y,z0+.095+d-(Math.abs(x)>.79?.02:0)])),{closed:true,caps:true});if(!f){k.on('rust');for(const q of [-.55,.18,.62])k.box(.12,.010,.004,[q,.600,z0+.256],.001);k.on('steel');for(const q of [-.33,.33])for(const y of [.612,.665])k.at([q,y,z0+.256],[Q,0,0],()=>k.lathe([[.011,0],[.010,.006],[0,.007]],8))}K.plate(k,s,[0,.640,z0+.260],0,0,.34,.085)
  // Louvres and catches of the bonnet, hinges of the screen that folds down.
  if(!f)k.bone('hood',()=>{k.on('paint');for(const q of [1,-1])for(let i=0;i<8;i++){const x=q*.30,z=.80+i*.026,p=s.hood(x,z);k.box(.115,.010,.014,[x,p[1]+.004,z],.004,[0,0,-q*.10])}k.on('black');for(const q of [1,-1])for(const z of [1.18,1.46]){const p=s.hood(q*.17,z);k.box(.022,.018,.060,[q*.17,p[1]+.010,z],.006);k.on('steel').rod([q*.17-.018,p[1]+.022,z+.03],[q*.17+.018,p[1]+.022,z+.03],.005,6);k.on('black')}});if(!f)k.both(()=>{k.on('paint').box(.06,.045,.05,[.70,1.205,.625],.010);for(let i=0;i<5;i++){const y=.93+i*.030;k.at(s.flank(...s.at(.60,y)),[0,Q,0],()=>{})}})
  // Behind: two doors, the right one carries the wheel on its bracket.
  K.barn(k,s,{y0:.68,y1:1.775,win:{y0:1.27,y1:1.70,in:.07,r:.05}});k.bone('gate',()=>{k.on('frame').box(.30,.30,.10,[-.40,1.10,-1.835],.02)});K.lens(k,T,[[.665,.75],[.745,.75],[.745,.92],[.665,.92]],'red',{o:.018,frame:'black'});K.lens(k,T,[[.665,.69],[.745,.69],[.745,.742],[.665,.742]],'amber',{o:.018,frame:'black'});K.sweep(k,T,.98,[[0,.655],[.075,.655],[.085,.645],[.085,.555],[.075,.545],[0,.545]],'bumper',{y:.72});K.plate(k,s,[.36,.89,s.dish(.36,.89)-.012],Math.PI,0,.30,.13);K.hitch(k,-1.90,.52);k.bone('hatch',()=>{K.script(k,s,'FJ-CLASSIC',.62,1.12,.036,'silver')})
  // Swage lines, sill, step, side vents.
  K.strip(k,s,.655,-1.74,[[0,1.140],[.009,1.134],[.011,1.122],[.007,1.112],[0,1.108]],'paint');K.strip(k,s,.53,-.62,[[-.02,.630],[.050,.625],[.110,.620],[.112,.602],[.050,.600],[-.02,.590]],'paint');if(!f)K.side(k,s,.61,.99,()=>{k.on('black').box(.055,.115,.004,[0,0,.001],.004);k.on('paint');for(let i=0;i<5;i++)k.box(.056,.011,.012,[0,-.044+i*.022,.004],.003)})
  K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.002,.022],[.006,.030],[.030,.026],[.044,.012],[.046,-.004]]});K.flaps(k,s,[1],{y0:.30,y1:.62})
  // Hinges out in the open, the round mirrors, the basket with its canvas load.
  if(!f)k.both(()=>k.bone('doorL',()=>{k.on('paint');for(const y of [.80,1.05]){const p=s.flank(...s.at(.50,y));k.box(.020,.055,.100,[p[0]+.008,y,.52],.006);k.rod([p[0]+.014,y-.032,.562],[p[0]+.014,y+.032,.562],.010,8)}}))
  K.fit(k,s,{wipers:{x:[.46,-.10],len:.40},mirror:{kind:'arm',stuff:'chrome',w:.13,h:.165,out:.17,arm:'chrome',y:1.34},handles:{kind:'bar'}})
  const Y=K.rack(k,s,{a:.30,b:-1.45,w:.66,h:.16,n:10,feet:4,r:.012,taper:-.03,y:1.955});k.bone('cargo',()=>{k.on('canvas',0x8a7a54);k.loft([[0,.02],[.03,-.005],[.16,.0],[.24,.03],[.27,.10]].map(([h,g])=>round([[.52-g,.02-g],[-.52+g,.02-g],[-.52+g,-1.16+g],[.52-g,-1.16+g]],.10,f?1:5).map(([x,z],i)=>[x,Y+.012+h+(f||h<.1?0:.006*Math.sin(i*2.1)),z])),{closed:true,flip:true});k.panel(round([[.424,-.076],[-.424,-.076],[-.424,-1.064],[.424,-1.064]],.10,f?1:5),[],(x,z)=>[x,Y+.281+(f?0:.016*(1-(x/.42)**2)*(1-((z+.57)/.49)**2)+.004*Math.sin(x*9+z*7)*(1-(x/.42)**4)*(1-((z+.57)/.49)**4)),z],{flip:true,r:0,deep:0,du:f?[]:K.range(-.4,.4,.1),dv:f?[]:K.range(-1.05,-.1,.12)})})
  k.on('belt',0x4b3c28);for(const x of f?[]:[-.24,.22])k.loft([-.016,.016].map(d=>[[.03,.02],[.03,.16],[-.02,.25],[-.10,.290],[-.55,.295],[-1.04,.290],[-1.12,.25],[-1.17,.16],[-1.17,.02]].map(([z,h])=>[x+d,Y+h+.008,z+(z>-.1?.008:z<-1.1?-.008:0)])),{closed:false,flip:true});if(!f)for(const z of [-.36,-.80])k.loft([-.016,.016].map(d=>[[.535,.02],[.535,.16],[.50,.25],[.42,.292],[0,.297],[-.42,.292],[-.50,.25],[-.535,.16],[-.535,.02]].map(([x,h])=>[x,Y+h+.006,z+d])),{closed:false})
 }}
