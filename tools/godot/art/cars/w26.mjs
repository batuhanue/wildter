import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The square full-size pickup: chrome in front, a bench inside. */
export default {
 id:'26',brand:'Braddock',name:'K10 Utility',wb:2.985,hw:.985,R:.395,tw:.255,rr:.205,track:.845,colours:{paint:0xb5402c,cloth:0x7a3b2a,soft:0x4a3a34,hard:0x4c4440,liner:0x9c3a2a,carpet:0x4a3228,rim:0xb9a888,inpaint:0xa53a28,clad:0x3a3c3e},
 nose:2.213,rear:[[.5,-2.52],[1.2,-2.52]],sill:.53,lowF:.66,lowB:.66,cab:[-.72],deck:'bed',
 edge:[[2.182,1.193],[1.5,1.29],[.753,1.364],[.163,1.371],[-.438,1.373],[-2.48,1.365]],rail:[[.47,1.925],[.112,1.973],[-.36,1.975]],
 sec:[[.53,.035],[.68,.010],[.86,.0],[.93,.010],[.97,.008],[1.08,.004],[1.20,.024]],roll:[.040,.035,.012,.018],dv:[.90,.95],
 A:[[.8,1.351],[.39,1.929]],C:[[-.438,1.385],[-.26,1.963]],cr:.075,tr:.045,bow:.025,sb:.07,cb:.025,lip:.045,lipY:.035,tf:.03,tb:.0,tum:0.169,
 archF:[.52,.31,1.005,.30],archB:[.52,.31,1.005,.30],doors:[{a:.85,b:-.25,b2:-.19,sill:.59}],side:[],
 dome:.026,edgeH:.03,crown:.018,cm:.08,drip:'paint',swell:(x,z)=>.020*K.smooth(.50,.44,Math.abs(x))*K.smooth(2.34,2.1,z)-.010*K.smooth(.10,.05,Math.abs(x))*K.smooth(2.3,2.0,z),
 mouth:[rect(-.845,.765,.845,1.050,.012,1)],wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.32},
 under:{kind:'ladder',transfer:1,rail:.44,engine:{type:'V',n:8,cover:'orange',air:'round',airR:.165},box:{auto:0,L:.55},front:{kind:'solid',spring:'leaf',off:-.20,drive:1},rear:{kind:'solid',spring:'leaf',leaf:.70},pipe:{x:-.25,cat:.55,muffler:-.55,L:.50,tail:[-.60,.52,-2.05]},tank:{at:[.27,.46,-.62],size:[.28,.22,.50]},
  more(k,s,g){K.loose(k,{R:s.R-.03,tw:s.tw,rr:s.rr,...s.wheel},[0,.63,-2.06],[0,-1,0],{stays:1});k.on('frame').box(.86,.08,.10,[0,g.over(-.1)-.20,-.16],.012);if(!k.far){k.on('black');for(const x of [-.20,0,.20])k.at([x,g.over(-.1)-.243,-.16],[Q*2,0,0],()=>k.lathe([[.026,0],[0,.001]],14))}}},
 in:{sz:-0.085,back:-.66,front:'bench',benchF:{pipes:9,d:.52,back:.60},card:'vinyl',cardHex:0x9c3826,tunnel:[.19,.15],floor:'carpet',carpetHex:0x4c342a,pillar:'inpaint',liner:'liner',visorHex:0x7c3c30,mats:1,door:{stuff:'vinyl',hex:0x93331f,arm:'vinyl',armHex:0x7c2c1c},
  seat:{stuff:'leather',hex:0x7e3b2a,side:'leather',sideHex:0x6c3022,seam:0xb06a52,w:.56,head:0,back:.60},
  dash:{h:.33,topHex:0x8a3d2c,stuff:'inpaint',hex:0x9c3826,under:'inblack',cluster:{w:.56,h:.185,hood:.03,kind:'wide',out:.045,stuff:'hard',hex:0x57504b,rimHex:0x4a4440,max:160,r:.058},vents:[],glove:[.36,-.145,.78,-.020],
   list:[{t:'plate',x:-.02,y:-.02,w:.20,h:.27,stuff:'hard',hex:0x57504b},{t:'vents',x:-.02,y:.065,w:.15,h:.075,z:.010},{t:'heater',x:-.02,y:-.015,w:.16,h:.048,z:.010},{t:'radio',x:-.02,y:-.085,w:.17,h:.055,z:.010},{t:'vents',x:.62,y:.055,w:.20,h:.060}]},
  wheel:{kind:'two',hub:'pad',r:.205,t:.0135,stuff:'soft'},mid:{box:0,gear:{ribs:6,s:1.25,h:.34,x:-.02,z:.30},transfer:{x:-.15,h:.22,z:.26},brake:{kind:'dash'}}},
 within(k,s,r){
  // The tray on the hump with what a workman leaves in it.
  const y=r.fl+.17,z=r.sz+.38,x=-.20;k.on('hard',0x4c4038).box(.30,.10,.34,[x,y+.04,z-.02],.014);if(k.far)return;k.on('inblack').box(.25,.004,.13,[x,y+.0915,z+.065],.002);k.box(.25,.004,.13,[x,y+.0915,z-.095],.002);k.on('plate',0xd9d4c4).at([x-.03,y+.096,z+.07],[0,.35,0],()=>k.box(.11,.003,.09,[0,0,0],.001));k.on('wood',0xb8863c).rod([x+.02,y+.102,z+.11],[x+.09,y+.102,z+.02],.008,8);k.on('steel').rod([x+.09,y+.102,z+.02],[x+.12,y+.102,z-.02],.004,6);k.on('red').rod([x-.08,y+.102,z-.08],[x+.0,y+.102,z-.11],.010,8);k.on('steel').rod([x+.0,y+.102,z-.11],[x+.10,y+.102,z-.13],.004,6)},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  // Chrome from side to side: the egg-crate, and at each end the lamp over the amber.
  K.grille(k,s,M,{x0:-.52,x1:.52,y0:.778,y1:1.038,kind:'egg',n:5,nv:9,t:.013,d:.022,stuff:'silver',frame:'chrome',badge:.062,bo:.020,fat:.004});for(const q of [1,-1])K.lens(k,(u,v)=>M.nose(u*q+0,v),[[.545,.778],[.835,.778],[.835,1.038],[.545,1.038]],'iron',{both:false,o:-.026,r:.010,frame:'chrome'})
  K.lamp(k,M,{kind:'box',x:.690,y:.955,w:.215,h:.145,o:-.018,ribs:7,ring:'chrome'});K.lamp(k,M,{kind:'box',x:.690,y:.825,w:.230,h:.068,o:-.018,ribs:0,ring:'chrome',lens:'amber'})
  // The bumper with a winch standing on it, the plate under the rollers.
  K.sweep(k,M.nose,.98,[[0,.755],[.115,.755],[.165,.735],[.172,.665],[.160,.590],[.120,.560],[0,.560]],'bumper',{y:.80});if(!f){k.on('rust');for(const q of [.66,-.70,.30])k.box(.10,.012,.004,[q,.585,s.nose+.150],.001)}
  K.winch(k,[0,.845,s.nose+.095],{w:.42,stuff:'iron'});K.fairlead(k,[0,.665,s.nose+.180],{w:.27});k.on('steel');if(!f)k.both(()=>k.tube(bend([[.17,.735,s.nose+.150],[.17,.735,s.nose+.215],[.17,.600,s.nose+.215],[.17,.600,s.nose+.150]],.02),.012,8));K.plate(k,s,[-.42,.650,s.nose+.176],0,0,.30,.085)
  // Louvres before the screen, side lamps, stripe, name.
  if(!f)k.bone('hood',()=>{k.on('black');for(const q of [1,-1])for(let i=0;i<9;i++){const x=q*(.16+i*.050);k.box(.034,.006,.045,[x,s.hood(x,.95)[1]+.002,.95],.002)}});K.side(k,s,2.20,.84,()=>k.on('amber').box(.095,.045,.014,[0,0,.002],.004));K.side(k,s,-2.40,.84,()=>k.on('red').box(.095,.045,.014,[0,0,.002],.004))
  for(const [a,b] of [[2.02,2.30],[.93,.805],[.795,-.555],[-.565,-.715],[-.735,-.96],[-2.03,-2.48]]){const lo=Math.max(a,b),hi=Math.min(a,b);K.strip(k,s,lo,hi,[[0,.812],[.010,.806],[.013,.790],[.010,.772],[0,.766]],'chrome');K.strip(k,s,lo,hi,[[.010,.800],[.0145,.798],[.0145,.780],[.010,.778]],'rubber')}K.sideword(k,s,'K10',.96,1.04,.034,'chrome')
  K.cabback(k,s,{y0:.76});K.tub(k,s,{y:.76,lining:'inpaint',cap:'paint',gate:{y0:.72}});k.bone('hatch',()=>{K.word(k,'BRADDOCK',[0,.96,s.dish(0,.96)-.004],.075,'plate',{rot:[0,Math.PI,0],deep:.004});k.on('black').box(.20,.045,.02,[0,1.12,s.dish(0,1.12)-.006],.006)})
  K.rearlamp(k,M,.80,.93,[[1.00,1.15,'red'],[.905,.99,'clear'],[.82,.895,'red']],{frame:'chrome'});K.sweep(k,T,1.0,[[0,.70],[.105,.70],[.135,.68],[.135,.60],[.11,.575],[0,.575]],'bumper',{y:.80});K.plate(k,s,[0,.64,-2.665],Math.PI,0,.32,.09);K.hitch(k,-2.60,.55)
  // In the bed: the tool chest behind the cab and the wheel lying in the corner.
  k.on('steel',0x7f8a8c).box(1.34,.32,.40,[0,1.08,-1.00],.014);if(!f){k.on('steel',0x8b9698).box(1.37,.035,.43,[0,1.255,-1.00],.008);k.on('black');for(const x of [-.40,.40])k.box(.10,.05,.016,[x,1.20,-1.215],.004);k.on('alloy');for(const x of [-.62,.62])k.box(.02,.26,.42,[x,1.08,-1.00],.003)}K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[-.42,.80+s.R*.62,-1.62],[-.72,.70,.0])
  K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.002,.028],[.006,.038],[.026,.034],[.036,.016],[.038,-.004]]});K.flaps(k,s,[0,1],{y0:.32,y1:.70,w:.28})
  K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'arm',stuff:'chrome',w:.21,h:.155,out:.20,arm:'chrome'},handles:{kind:'bar'}})
 }}
