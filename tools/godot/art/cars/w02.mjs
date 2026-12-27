import * as K from './kin.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
export default {filler:{p:[.95,.74,-.92]},
 id:'02',calm:1,brand:'Ironwood',name:'Workhorse 85',wb:2.90,hw:.845,R:.385,tw:.235,rr:.205,track:.735,colours:{paint:0xd07a1e,cloth:0x8a5630,soft:0x4a3324,hard:0x553c2b,liner:0xa8683a,carpet:0x3a2a20,rim:0x4a4744},
 nose:2.055,rear:[[.5,-2.4],[1.2,-2.4]],sill:.52,lowF:.70,lowB:.60,cab:[-.315],deck:'bed',noquarter:1,
 edge:[[2.04,1.168],[1.5,1.195],[.908,1.216],[.283,1.213],[-.312,1.216],[-2.4,1.199]],rail:[[.56,1.79],[.183,1.801],[-.38,1.78]],
 sec:[[.52,.035],[.66,.010],[.88,0],[.98,.0],[1.01,.014],[1.17,.025]],roll:[.03,.03,.010,.018],
 A:[[.8,1.207],[.46,1.786]],C:[[-.312,1.228],[-.28,1.772]],cr:.07,tr:.05,bow:.03,sb:.05,cb:.02,lip:.04,lipY:.03,tf:.03,tb:.0,tum:.095,dv:[.93],
 archF:[.50,.30,.975,.30,],archB:[.52,.32,.99,.30],nowell:[0,1],
 mouth:[rect(-.785,.805,.785,1.150,.035,3)],lines:[[1.075,.011,.09],[.60,.006,.05]],bulge:[{w:.11,h:.016,flat:.3},{w:.01,h:0}],hl:[[.60,.014,.07,{ridge:0}],[.34,.007,.05,{ridge:1}],[0,.006,.05,{ridge:1}]],
 doors:[{a:.805,b:-.14,b2:-.12,sill:.57,bars:[[.50,.44]]}],side:[],
 dome:.025,edgeH:.03,crown:.02,swell:(x,z)=>.02*K.smooth(.46,.40,Math.abs(x))*K.smooth(2.16,2.0,z),drip:'paint',cm:.09,
 wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.34,pcd:.062},
 under:{kind:'ladder',transfer:1,rail:.40,bedpan:0,engine:{type:'V',n:6,cover:'black',air:'round',airR:.135},front:{kind:'ttb',drive:'4',ix:.24,big:.10,off:-.14,sub:0},rear:{kind:'solid',spring:'leaf',leaf:.62},pipe:{x:-.24,cat:.30,muffler:-.55,tail:[-.55,.50,-2.18]},tank:{at:[.20,.42,-.35],size:[.26,.22,.70]},
  more(k,s,g){k.on('frame').box(.10,.09,1.0,[0,.02+g.over(0)-.14,1.45],.01)}},
 in:{sz:.085,back:-.285,card:'vinyl',cardHex:0xa8602a,tunnel:[.17,.17],floor:'carpet',carpetHex:0x4a3526,pillar:'inpaint',liner:'liner',mats:1,door:{stuff:'vinyl',hex:0x9a5424},
  seat:{tilt:.10,head:0,d:.47,stuff:'leather',hex:0x8a5630,side:'leather',sideHex:0x74452a,pipes:5,seam:0xc08a56,w:.56,back:.66},
  dash:{h:.33,topHex:0x5a3b28,stuff:'inpaint',hex:0xa35c1e,under:'inblack',cluster:{w:.44,h:.16,hood:.02,kind:'twin',out:.02,stuff:'inwood',hex:0x3a2a20,rimHex:0x2f231b,max:160},vents:[[-.62,.06,.075,.05],[-.06,.075,.09,.055],[.62,.06,.10,.05]],
   list:[{t:'plate',x:.06,y:-.0,w:.34,h:.27,stuff:'hard',hex:0x4a3324},{t:'vents',x:-.055,y:.085,w:.10,h:.06,z:.008},{t:'radio',x:.06,y:-.075,w:.20,h:.055,z:.008},{t:'knobs',x:-.055,y:-.005,w:.08,h:.03,n:2,z:.008}]},
  wheel:{kind:'two',hub:'pad',r:.200,t:.013,stuff:'soft',rim:'soft'},mid:{box:0,gear:{x:.02,s:1.5,h:.36,lean:.03,z:.10,bootStuff:'inblack',knob:'inblack'},transfer:{x:-.12,h:.24,z:.08},brake:{kind:'dash'}}},
 within(k,s,r){K.console(k,{x:0,z0:-.235,z1:.030,w:.166,y0:r.fl,y:r.st+.085,stuff:'inpaint',hex:0xb46a22,rim:'hard',rimHex:0x4a3d30,cups:1,lid:'vinyl',lidHex:0xb8702a})},
 body(k,s){
  const M=K.front(k,s)
  // One chromed frame holds the grille and both lamps, amber under them.
  K.grille(k,s,M,{x0:-.485,x1:.485,y0:.842,y1:1.128,kind:'egg',n:5,nv:6,t:.015,d:.022,stuff:'silver',badge:.052,bo:.020})
  K.sheet(k,M.nose,[[-.775,.812,.03],[.775,.812,.03],[.775,1.145,.03],[-.775,1.145,.03]],'black',{o:-.045});for(const q of [1,-1]){K.sheet(k,M.nose,[[.505*q,.82],[.765*q,.82],[.765*q,1.138],[.505*q,1.138]],'iron',{o:-.020})}
  K.bezel(k,M.nose,[[-.785,.805,.045],[.785,.805,.045],[.785,1.152,.045],[-.785,1.152,.045]],'chrome',{w:.013,h:.018});for(const q of [1,-1]){K.bezel(k,M.nose,[[.495*q,.82],[.495*q,1.138]],'chrome',{w:.012,h:.014,closed:false,r:null});K.bezel(k,M.nose,[[.500*q,.935],[.770*q,.935]],'chrome',{w:.009,h:.010,closed:false,r:null})}
  K.lamp(k,M,{kind:'box',x:.640,y:1.040,w:.185,h:.145,o:-.006,ring:'chrome',bez:.016,bezStuff:'iron'});K.lamp(k,M,{kind:'box',x:.640,y:.878,w:.195,h:.062,o:-.006,ribs:0,ring:'black',lens:'amber'})
  K.sheet(k,M.nose,[[-.30,.776],[.02,.776],[.02,.796],[-.30,.796]],'black',{o:.001,r:.004});K.sheet(k,M.nose,[[.06,.776],[.34,.776],[.34,.796],[.06,.796]],'black',{o:.001,r:.004})
  K.sweep(k,M.nose,.95,[[.0,.768],[.095,.768],[.118,.758],[.128,.735],[.124,.722],[.108,.712],[.106,.655],[.116,.645],[.116,.628],[.108,.618],[.104,.580],[.088,.562],[.0,.560]],'bumper',{y:.80});K.sheet(k,(a,b)=>{const p=M.nose(a,.70);return [p[0],b,p[2]+.110]},[[-.13,.585],[.13,.585],[.13,.705],[-.13,.705]],'bumper',{o:.002,holes:[[[-.115,.655],[.115,.655],[.115,.685],[-.115,.685]]]})
  k.both(()=>{k.on('iron').at([.36,.735,s.nose+.10],[Q,0,0],()=>k.lathe([[.013,0],[.011,.006],[0,.008]],8))})
  K.hoodslots(k,s,.90,.14,.46,11,{len:.045});
  // Cab's back, the platform behind it with its gear.
  K.cabback(k,s,{y0:.60});K.tray(k,s,{zf:-.50,zb:-2.42,w:.93,y:.90,h:.40,stuff:'iron',hex:0x5a5d5b,ribs:3,posts:5});K.headboard(k,s,{z:-.415,y0:.84,y1:1.875,w:.80,top:.68,lean:.02,hex:0x3c3f40,bars:3})
  const y=.925;k.on('steel',0x7f8688).box(1.45,.52,.46,[.05,y+.26,-.80],.012);if(!k.far){k.on('steel',0x8e9698).box(1.48,.075,.49,[.05,y+.515,-.80],.010);k.on('iron');for(const x of [-.35,.42])k.box(.07,.10,.014,[x,y+.46,-1.040],.003);k.both(()=>k.on('iron').box(.014,.10,.05,[.790,y+.46,-.80],.003))}for(const [x,z,a,h] of [[.62,-1.42,.12,0xa3201c],[.60,-1.68,.05,0x9a1d1a]])K.jerry(k,[x,y+.12,z],{yaw:a+Q,hex:h});k.on('wood2').box(.55,.12,.60,[.60,y+.06,-1.55],.01)
  K.chain(k,[[.62,y+.50,-1.06],[.70,y+.60,-1.10],[.74,y+.52,-1.18],[.55,y+.50,-1.22],[.66,y+.44,-1.26],[.90,y+.40,-1.10]],{hex:0x8a5a2c,r:.022});K.chain(k,[[.955,1.30,-.72],[.965,1.10,-.70],[.965,.95,-.72],[.955,.86,-.70]],{hex:0x7a4c26,r:.018});K.coil(k,[-.45,y,-1.75],{r:.17})
  // Lamps under the platform, bumper bar, hitch.
  k.both(()=>{for(const [x,c] of [[.62,'red'],[.75,'amber'],[.50,'clear']]){k.on('black').box(.115,.085,.03,[x,.765,-2.44],.005);k.on(c).box(.10,.07,.012,[x,.765,-2.458],.004)}});k.on('frame').box(1.5,.10,.06,[0,.62,-2.42],.01);K.plate(k,s,[0,.755,-2.468],Math.PI);K.hitch(k,-2.46,.62)
  K.side(k,s,.95,1.035,()=>{k.on('chrome').box(.215,.040,.006,[0,0,.002],.004);k.on('ink',0x202224).box(.200,.028,.002,[0,0,.0055],.002)});K.sideword(k,s,'WORKHORSE',.95,1.035,.016,'chrome',{lift:.007});K.side(k,s,1.80,1.045,()=>{k.on('chrome').box(.155,.045,.006,[0,0,.001],.004);k.on('amber').box(.135,.028,.008,[0,0,.004],.003)});K.flaps(k,s,[1],{y0:.30,y1:.82,w:.28})
  K.flares(k,s,{only:0,stuff:'paint',prof:[[0,-.02],[-.002,.026],[.006,.032],[.034,.031],[.046,.022],[.050,.004]]})
  K.fit(k,s,{mirror:{kind:'arm',stuff:'chrome',w:.215,h:.15,out:.20,arm:'chrome'},handles:{kind:'bar'},panes:{trim:'seal'}})
 }
}
