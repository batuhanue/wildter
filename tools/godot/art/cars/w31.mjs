import * as K from './kin.mjs'
import {guard,guardunder,guardin,guardBody,guardBack} from './w14.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The short one, green under a cream roof with its little lights in the edge. */
export default {...guard,id:'31',name:'Guard 90',wb:2.360,colours:{paint:0x6d8f76,paint2:0xe5dfcc,cloth:0x6a8a5c,soft:0x352a22,hard:0x353936,liner:0x3c5a42,carpet:0x33402f,inpaint:0x53745a,rim:0xcfc4a4,clad:0x33373a},
 nose:1.723,rear:[[.6,-2.03],[1.37,-2.03],[2.02,-1.88]],edge:[[1.68,1.176],[.78,1.277],[.43,1.367],[.018,1.378],[-2.01,1.405]],rail:[[.251,1.94],[-.154,1.961],[-1.851,1.985]],A:[[.433,1.358],[.273,1.933]],C:null,yt:1.17,roofStuff:'paint2',headerStuff:'paint2',
 trap:1,archF:[.49,.30,1.045,.10],archB:[.49,.30,1.02,.10],doors:[{a:.425,b:-.47,sill:.68}],side:[[[-.613,1.452,.03],[-.6,1.882,.03],[-1.711,1.897,.03],[-1.782,1.467,.03]]],sideBars:[[-1.23,1.40,1.83]],dv:[.74,1.12],
 swell:(x,z)=>.030*K.smooth(.44,.36,Math.abs(x))*K.smooth(1.70,1.58,z)+.022*Math.exp(-((x/.19)**6))*K.smooth(1.53,.98,z),mouth:[rect(-.43,.835,.43,1.135,.015,2)],
 wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'grease',dish:.36,n:8,lugN:5},spare:{at:[-.12,1.14,-2.22]},
 under:{...guardunder,pipe:{x:.24,cat:.30,muffler:-.52,L:.40,rear:-1.55,tail:[-.46,.50,-1.92],stuff:'rust'},tank:{at:[0,.50,-1.66],size:[.58,.20,.32]}},
 in:guardin({sz:-0.378,rear:[{z:-1.10,heads:0,w:.98}],card:'inpaint',cardHex:0x5c7c60,pillar:'inpaint',liner:'liner',visorHex:0xa79c86,door:{stuff:'inpaint',hex:0x55755a,arm:'inblack'},belt:0x3a3c3a,seat:{stuff:'leather',hex:0x6d8c5e,side:'leather',sideHex:0x5f7d52,pipes:4,seam:0x9db58a,fold:0x476040,w:.52,bolster:.05},
  dash:{h:.28,stuff:'inpaint',hex:0x55755a,topHex:0x55755a,top:'inpaint',cluster:{w:.40,h:.145,hood:.006,out:.055,kind:'twin',stuff:'inpaint',hex:0x64856a,rimHex:0x45604a,max:160,r:.050},vents:[],glove:0,shelf:1,
   list:[{t:'plate',x:.02,y:-.035,w:.27,h:.15,stuff:'inpaint',hex:0x64856a,z:.012},{t:'knobs',x:.02,y:-.080,w:.18,h:.03,n:4,z:.020},{t:'cubby',x:.42,y:.040,w:.42,h:.075}]},
  wheel:{kind:'drill',hub:'round',hr:.046,r:.215,t:.0115,stuff:'soft',metal:'steel',badge:.022,at:[.10,Math.PI-.10,-Q]},mid:{w:.17,h:.27,stuff:'inpaint',hex:0x5c7d60,cups:1,gear:{ribs:3,x:.05,h:.27,z:.22,bootStuff:'inblack'},transfer:{x:-.07,h:.17,z:.20},arm:'leather',armHex:0x5f7d52,brake:{x:.17,z:.14}}}),
 within(k,s,r){if(k.far)return
  // Two small dials in the middle plate, its screws, the slide for the heat, bolts on the top.
  const [x0,y0,Z]=r.D??[0,r.dy-.16,r.dz];for(const q of [-.075,.0,.075]){if(q===0)continue;k.at([-(.02+q),y0-.012,Z-.020],[0,Math.PI,0],()=>{k.on('inchrome').at([0,0,0],[Q,0,0],()=>k.lathe([[.030,0],[.030,.004],[.026,.006]],24));k.on('dial').at([0,0,.001],[Q,0,0],()=>k.lathe([[.026,.002],[0,.003]],20));k.on('mark');for(let i=0;i<7;i++){const a=-2.1+i*.7;k.box(.0016,.006,.0006,[Math.sin(a)*.021,Math.cos(a)*.021,.0045],.0002,[0,0,-a])}k.on('red').box(.0018,.018,.0008,[.004,.006,.005],.0003,[0,0,-.6])})}
  k.on('steel');for(const [a,b] of [[-.12,.030],[.12,.030],[-.12,-.100],[.12,-.100]])k.at([-(.02+a),y0+b,Z-.018],[-Q,0,0],()=>k.lathe([[.0055,0],[.0045,.0025],[0,.003]],8));k.on('inpaint',0x64856a).box(.030,.11,.010,[-.235,y0+.02,Z-.012],.004);k.on('black').box(.005,.085,.004,[-.235,y0+.02,Z-.018],.001);k.on('inblack').box(.020,.014,.016,[-.235,y0+.040,Z-.022],.004)},
 body(k,s){
  const f=k.far,M=guardBody(k,s,{rivets:[[-.60,-1.98,1.34],[1.10,.44,1.20]],rear:[[1.17,'red'],[.87,'amber'],[.77,'clear']]});guardBack(k,s,{x0:-.46,x1:.46});K.sideword(k,s,'GUARD 90',.76,1.13,.034,'silver')
  // The dark cheeks round the lamps, a plain steel bumper before them.
  k.both(()=>k.on('clad').panel(rect(.45,.835,.845,1.135,.02,3),[K.disc(.60,.985,.098,f?10:28)],(x,y)=>[x,y,M.nose(x,y)[2]+.006],{r:.003,deep:.006,flip:false}));const z=s.nose,B=[[0,.655],[.012,.665],[.115,.665],[.125,.655],[.125,.545],[.115,.535],[.012,.535],[0,.545]];k.on('bumper').loft([-.88,-.86,-.4,0,.4,.86,.88].map(x=>B.map(([d,y])=>[x,y,z+.085+d-(Math.abs(x)>.87?.02:0)])),{closed:true,caps:true});if(!f){k.on('rust');for(const [x,w] of [[-.55,.16],[.05,.10],[.62,.14]])k.box(w,.010,.003,[x,.562,z+.2105],.001);k.on('frame');k.both(()=>k.box(.06,.12,.10,[.38,.60,z+.05],.006));k.on('steel');k.both(()=>{for(const y of [.57,.63])k.at([.38,y,z+.211],[Q,0,0],()=>k.lathe([[.011,0],[.010,.006],[0,.007]],8))})}K.plate(k,s,[0,.600,z+.214],0,0,.34,.085)
  K.flares(k,s,{prof:[[0,-.03],[-.004,.045],[.006,.060],[.040,.058],[.066,.030],[.072,-.004]],bolts:2,stuff:'paint'});K.steps(k,s,{y:.53,out:.07,r:.030});K.flaps(k,s,[0,1],{y0:.30,y1:.64,w:.27})
  // Behind: the wheel on the door, a black cross-member with its towing eye and jaws.
  k.on('frame').box(1.56,.12,.09,[0,.60,-2.055],.01);if(!f){k.on('frame').box(.22,.16,.05,[0,.60,-2.11],.012);k.both(()=>K.shackle(k,[.52,.555,-2.09]));k.bone('hatch',()=>k.on('frame').box(.26,.26,.09,[-.12,1.14,-2.075],.02))}K.hitch(k,-2.12,.58);K.plate(k,s,[.700,1.02,s.dish(.7,1.02)-.012],Math.PI,0,.25,.13)
  K.fit(k,s,{mirror:{kind:'square',w:.17,h:.22,out:.17,y:1.42},handles:{kind:'flap'}})
  // Lights in the shoulder of the roof.
  if(!f)k.both(()=>{const m=raisedRoof(s),L=round([[-.60,.035,.03],[-.60,.115,.03],[-1.34,.115,.03],[-1.34,.035,.03]],0,5);k.on('seal').bead(L,(z,t)=>m(z,t),[[-.012,-.004],[-.010,.008],[.004,.008],[.010,-.002]],{flip:false});k.on('dial',0x1d2529).panel(L,[],(z,t)=>K.add(m(z,t),[.001,.004,0]),{r:0,deep:0})})
  const Y=K.rack(k,s,{a:.02,b:-1.90,w:.72,h:.13,n:11,feet:4,taper:.02,y:2.05,r:.013});for(const q of f?[]:[-.25,.25])k.on('trim').rod([q*1.4,Y+.006,.02],[q*1.4,Y+.006,-1.90],.010,6)
 }}
/** The shoulder of the roof as a sheet: z along, t in from the rail. */
const raisedRoof=s=>(z,t)=>{const p=s.roof(s.roofX(z)-.004-t,z);return [p[0],p[1]+.002,p[2]]}
