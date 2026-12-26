import * as K from './kin.mjs'
import {t3,t3under,t3in,berth,t3face,t3back,t3side,t3windows} from './w25.mjs'
const {rect,round,lerp}=K,CREAM=0xd2c3a0,BROWN=0x7a4a30
const mix=(a,b,t)=>[16,8,0].reduce((o,q)=>o|Math.round(lerp(a>>q&255,b>>q&255,t))<<q,0)
const fade=Array.from({length:10},(_,i)=>{const t=i/9;return [lerp(.66,.44,t),lerp(.66,.44,(i+1)/9),t]})
/** The one with driven front wheels and heavy tyres, its roof raised for the night. */
export default {fifth:[0,.36,1.62],...t3,id:'50',name:'Syncro-T3',wb:2.48,R:.365,tw:.235,rr:.200,track:.800,colours:{paint:CREAM,cloth:0xa8916a,soft:0x2e2c2a,hard:0x35332f,liner:0xb7a98a,clad:0x3a3a39,carpet:0x3b332a,rim:0x70706c,inpaint:0xc2b392,pan:0x8a7a58},
 archF:[.435,.255,.795,.24],archB:[.435,.255,.795,.24],tone:fade.map(([a,b,t])=>[b,a,'paint',mix(CREAM,BROWN,K.smooth(.05,.95,t)*.9)]),side:t3windows,
 wheel:{tread:'at',rim:'steel',stuff:'rim',hub:'cap',capStuff:'black',dish:.30},
 under:{...t3under,front:{kind:'sla',drive:1,ix:.30,sub:1},tank:[{at:[-.27,.42,-.36],size:[.30,.18,.40],stuff:'steel',hex:0xa8adb0},{at:[-.27,.42,.06],size:[.30,.18,.36],stuff:'steel',hex:0x9ea4a7},{at:[.27,.42,.16],size:[.28,.16,.56]}],more(k,s,g){K.shield(k,[-.34,1.92,.34,1.44],.38,{stuff:'frame',holes:2});K.shield(k,[-.38,-1.28,.38,-1.86],.32,{stuff:'frame',holes:4})}},
 in:t3in({card:'vinyl',cardHex:0xb39d76,floor:'mat',door:{stuff:'cloth',hex:0xa8916a},seat:{stuff:'cloth',hex:0xb19a72,side:'cloth',sideHex:0x9b855f,seam:0xd3c29d,fold:0x7a684a,pipes:1,w:.54,back:.68},
  dash:{h:.28,topHex:0x32302d,stuff:'hard',hex:0x35332f,cluster:{w:.46,h:.150,hood:.035,out:.04,kind:'wide',max:180,rev:6,r:.054},vents:[[-.72,.02,.06,.05],[.62,.045,.10,.045]],list:[{t:'deck',x:.13,y:.045,w:.22,h:.040},{t:'radio',x:.13,y:-.010,w:.22,h:.050},{t:'switches',x:.13,y:-.062,w:.20,h:.028,n:5,lit:[0]},{t:'cubby',x:.08,y:-.115,w:.26,h:.048}],shelf:1,grab:1},
  wheel:{kind:'two',hub:'bar',r:.222,t:.0140,badge:.022},mid:{box:0,gear:{ribs:6,h:.28,x:.0,z:.98-.62+1.02-1.0,s:1.2},transfer:null,brake:{x:.02,z:.98,kind:'dash'}}}),
 within(k,s,r){berth(k,s,r,{wood:0x7d5c3a,cloth:0xa8916a,top:0xc9bfa6});if(k.far)return
  // A board with a sheet clipped to it, leaning on the shelf; the tray between the seats.
  const z=s.A[0][0]-.30,y=s.edge(z)+.030;k.at([-.10,y,z],[Math.PI/2+.22,0,.10],()=>{k.on('inwood',0x6a4a2c).box(.215,.295,.006,[0,0,0],.004);k.on('mark',0xe9e4d6).box(.195,.262,.002,[0,-.010,-.004],.001);k.on('inchrome').box(.085,.026,.010,[0,.132,-.006],.003);k.on('ink',0x5a5a58);for(let i=0;i<8;i++)k.box(.150-(i%3)*.03,.0025,.0008,[-(i%3)*.013,.075-i*.022,-.0055],.0002)});k.on('hard',0x2f2d2a).box(.17,.09,.40,[0,r.fl+.045,r.sz-.02],.018);k.on('inblack');for(const q of [.09,-.09])k.box(.13,.012,.15,[0,r.fl+.088,r.sz-.02+q],.006)
  k.both(()=>{const p=s.cabin(1.36,1.7);K.curtain(k,[p[0]-.075,1.79,1.44],1.16,{hex:0xb59f78,w:.13})})},
 body(k,s){const f=k.far,M=t3face(k,s,{bumper:'trim'});t3back(k,s,M,'SYNCRO-T3');t3side(k,s);s.sideBars=[[.20,1.255,1.735]]
  K.flares(k,s,{stuff:'clad',bolts:1,prof:[[0,-.03],[-.003,.044],[.006,.056],[.036,.050],[.060,.018],[.066,-.004]]});K.flaps(k,s,[0,1],{y0:.24,y1:.48})
  // Two brown lines round the waist.
  for(const [a,b] of [[1.105,1.075],[1.060,1.050]])K.strip(k,s,1.96,-2.04,[[0,a],[.003,a-.002],[.003,b+.002],[0,b]],'plate',BROWN);K.strip(k,s,.70,-.98,[[0,.55],[.016,.545],[.018,.480],[-.01,.465]],'clad')
  K.fit(k,s,{wipers:{x:[.58,-.10],len:.52},mirror:{kind:'square',w:.13,h:.19,out:.15,y:1.30},handles:{kind:'flap'}})
  // Tray before the roof, the roof up on its canvas, the rolled sail, a ladder behind.
  const Y=s.roof(0,.9)[1]+.010,tray=(q,g)=>round([[.70-g,1.46-g*1.6],[-.70+g,1.46-g*1.6],[-.70+g,.70+g],[.70-g,.70+g]],.08,f?1:5).map(([x,z])=>[x,Y+q,z]);k.on('plate',0xdfd3b6).loft([tray(-.05,-.03),tray(.03,-.01),tray(.135,.035),tray(.145,.05),tray(.135,.065),tray(.035,.075)],{closed:true,flip:true});k.panel(tray(0,.07).map(p=>[p[0],p[2]]),[],(x,z)=>[x,Y+.036,z],{flip:true,r:0,deep:0});if(!f)for(const x of [-.4,-.2,0,.2,.4])k.box(.03,.012,.52,[x,Y+.040,1.04],.004)
  K.poptop(k,s,{zf:.60,zb:-1.92,w:.655,h:.66,y:Y+.02,hex:0xdfd3b6,cloth:0xb8a47c})
  K.awning(k,[-.865,1.905,.70],[-.865,1.905,-1.95],{r:.060,hex:0x4d4e4c,stuff:'cover'});if(!f){k.on('trim');for(const z of [.45,-.60,-1.70])k.box(.09,.035,.05,[-.825,1.870,z],.006)}
  k.other(()=>{const P=y=>s.skin(...s.at(-1.62,Math.min(y,1.83)))[0]+.05;K.ladder(k,[[P(.80)+.05,.80,-1.80],[P(1.3)+.02,1.30,-1.80],[P(1.8)+.085,1.86,-1.80],[P(1.8)+.02,1.985,-1.80]],.30,[0,0,1],{r:.012,stuff:'trim'})})
 }}
