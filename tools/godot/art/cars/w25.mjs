import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
const mix=(a,b,t)=>[16,8,0].reduce((o,q)=>o|Math.round(lerp(a>>q&255,b>>q&255,t))<<q,0)
/** The box with its engine behind; 30 and 50 are its brothers. */
export const t3={brand:'Volkner',wb:2.46,hw:.915,R:.332,tw:.215,rr:.185,track:.785,
 nose:2.31,rear:[[.4,-2.10],[1.1,-2.11],[1.86,-2.03]],sill:.43,lowF:.42,lowB:.46,
 edge:[[2.27,1.045],[1.98,1.150],[1.2,1.175],[-2.05,1.175]],rail:[[1.50,1.835],[.8,1.865],[-1,1.865],[-1.96,1.84]],
 sec:[[.43,.05],[.58,.014],[.78,0],[1.02,.004],[1.175,.020]],roll:[.055,.05,.010,.016],
 A:[[2.04,1.135],[1.55,1.825]],C:null,cr:.13,tr:.10,bow:.06,sb:.11,lip:.07,lipY:.08,tf:.05,tb:.03,tum:.115,post:.06,postU:.06,ledge:.005,rake:[[.42,-.03],[.70,0],[1.0,-.03]],
 archF:[.40,.235,.735,.24],archB:[.40,.235,.735,.24],doors:[{a:1.90,a1:1.92,b:.86,sill:.50,hy:1.06}],cowl:7,drip:'paint',mouth:[rect(-.76,.800,.76,.955,.012,1),rect(-.50,.625,.50,.735,.012,1)]}
export const t3under={kind:'uni',way:'rear',awd:1,rail:.40,mid:.40,over:[.56,.60],pan:'pan',engine:{type:'H',n:4,cover:'black',air:'round',airR:.11,at:[0,.47,-1.52],pitch:.10},front:{kind:'sla',drive:'4',ix:.30,sub:1},rear:{kind:'semi',drive:1},pipe:{path:[[.30,.40,-1.62],[.34,.36,-1.80],[.30,.34,-1.98],[.0,.35,-2.02]],can:[0,.36,-1.98],stuff:'rust'},
 tank:[{at:[.27,.40,.30],size:[.30,.16,.62],stuff:'steel',hex:0x9aa2a6},{at:[-.27,.40,.30],size:[.30,.16,.62]}]}
export const t3in=(o={})=>({sz:1.02,back:-2.0,fl:.53,deckZ:-1.02,deckY:.86,tunnel:[.10,.05],hump:0,card:'vinyl',cardHex:0xb8965c,liner:'liner',pillar:'liner',floor:'carpet',door:{stuff:'cloth',hex:0xb99a66},
 seat:{stuff:'cloth',hex:0xb79a6a,side:'vinyl',sideHex:0xa6864f,seam:0xd8c194,fold:0x86683c,pipes:1,w:.54,back:.68},
 dash:{h:.27,topHex:0x33312f,stuff:'hard',hex:0x353331,cluster:{w:.46,h:.150,hood:.03,out:.04,kind:'wide',max:160,rev:6,r:.052},vents:[[-.72,.02,.06,.05],[.14,.050,.10,.036],[.14,.005,.10,.036]],list:[{t:'radio',x:.03,y:-.075,w:.20,h:.050},{t:'switches',x:.03,y:-.125,w:.18,h:.028,n:4}],shelf:1,grab:1},
 wheel:{kind:'two',hub:'bar',r:.222,t:.0135,badge:.022},mid:{box:0,gear:{ribs:4,h:.30,x:.0,z:.34},transfer:null,brake:{x:.02,z:.98,kind:'dash'}},...o})
/** The camper's furniture behind the front seats. */
export function berth(k,s,r,{wood=0xa07a4c,cloth=0xb79a6a,top=0xcfc6b0}={}){
 const f=k.far,D=r.fl,x=s.hw-.30;k.on('inwood',wood).box(.44,.72,1.36,[x-.01,D+.36,-.20],.012);k.on('hard2',top).box(.46,.035,1.40,[x-.01,D+.735,-.20],.008);if(!f){k.on('steel').lathe([[.13,.002],[.14,.006],[.14,0]],20,[x-.02,D+.752,.18]);k.on('inblack');for(const z of [-.18,-.40])k.lathe([[.075,0],[.075,.012],[.05,.014],[0,.014]],16,[x-.02,D+.752,z]);for(const z of [.24,-.20,-.64])k.box(.006,.56,.38,[x-.233,D+.34,z],.004);k.on('inchrome');for(const z of [.12,-.32,-.76])k.box(.012,.012,.07,[x-.238,D+.56,z],.003)}
 k.on('inwood',wood).box(1.0,.34,.50,[-.26,D+.17,-.76],.012);k.on('cloth',cloth).at([-.26,D+.41,-.76],[0,0,0],()=>K.pillow(k,1.02,.14,.52,3));k.at([-.26,D+.48,-1.00],[Q-.16,0,0],()=>{k.on('cloth',cloth).at([0,-.03,-.29],[0,0,0],()=>K.pillow(k,1.02,.12,.58,3))})
 k.on('cloth',mix(cloth,0x6b5234,.35)).box(1.56,.12,.92,[0,r.deckY+.07,-1.50],.045);if(!f){k.on('liner',0xe4d9bd);for(const q of [-.36,.36])k.at([q,r.deckY+.18,-1.74],[.2,0,0],()=>K.pillow(k,.52,.13,.34,1));k.on('cloth',0x8a4f2c).box(1.10,.05,.46,[0,r.deckY+.145,-1.30],.02)}
 k.both(()=>{for(const [z,w] of [[.62,.13],[-.34,.12],[-.56,.12],[-1.72,.12]]){const p=s.cabin(z,1.74);K.curtain(k,[p[0]-.055,1.78,z],1.20,{hex:0xc2a678,w,ax:[0,0,1]})}})
}
/** Its face: upper grille with the lamps, the lower one, bumper. */
export function t3face(k,s,{lamp='round',bumper='clad',lower=1,ring='black'}={}){
 const f=k.far,M=K.front(k,s,s.mouth=lower?s.mouth:[s.mouth[0]]);K.grille(k,s,M,{x0:-.525,x1:.525,y0:.808,y1:.947,n:6,t:.009,d:.022,stuff:'grille',badge:.052,bo:.018});K.lamp(k,M,{kind:'round',x:.640,y:.878,r:.072,o:-.008,ring});if(lower)K.grille(k,s,M,{x0:-.49,x1:.49,y0:.633,y1:.727,n:4,nv:6,kind:'egg',t:.010,d:.018,stuff:'grille',frame:'black'})
 K.lens(k,M.nose,[[.72,.615],[.875,.615],[.875,.705],[.72,.705]],'amber',{o:.010,rib:.03,frame:'black'});K.sweep(k,M.nose,1.10,[[0,.570],[.075,.568],[.110,.550],[.114,.485],[.108,.430],[.08,.415],[0,.415]],bumper,{y:.62});K.sweep(k,M.nose,1.08,[[.110,.505],[.120,.502],[.120,.472],[.108,.468]],'rubber',{y:.62});K.plate(k,s,[0,.490,s.nose+.126],0,0,.42,.095);return M}
export function t3back(k,s,M,word){const T=M.tail;K.lid(k,s,{y0:.90,y1:1.80,win:{y0:1.24,y1:1.70,m:.09,r:.08}});k.bone('gate',()=>{});K.lid(k,s,{y0:.605,y1:.885,x0:-.58,x1:.58,bone:'gate',hinge:'top',swing:1.0});K.rearlamp(k,M,.70,.875,[[.86,.945,'amber'],[.735,.855,'red'],[.655,.73,'clear']],{rib:.03,frame:'black'});K.sweep(k,T,1.08,[[0,.575],[.075,.572],[.105,.555],[.108,.44],[.08,.42],[0,.42]],'clad',{y:.62});K.sweep(k,T,1.06,[[.104,.515],[.114,.512],[.114,.482],[.102,.478]],'rubber',{y:.62});K.plate(k,s,[0,.755,s.dish(0,.755)-.010],Math.PI)
 k.bone('hatch',()=>{K.emblem(k,s,0,1.10,.05);K.script(k,s,word,.60,1.04,.034,'silver');k.on('black').box(.14,.035,.02,[0,.965,s.dish(0,.965)-.008],.006)})}
/** Slats behind the last window, the sliding door and its rail. */
export function t3side(k,s,{rail=1.075}={}){
 if(!k.far)k.both(()=>{const R=rect(-1.985,1.42,-1.845,1.70,.02,3),m=(z,y)=>s.skin(...s.at(z,y));k.on('black').panel(R,[],(z,y)=>{const p=m(z,y);return [p[0]+.002,p[1],p[2]]},{flip:true,r:.002,deep:.004});k.on('grille');for(let i=0;i<8;i++){const y=1.445+i*.0325,p=m(-1.915,y);k.at([p[0]+.006,y,-1.915],[0,0,-.35],()=>k.box(.014,.018,.120,[0,0,0],.003))}})
 K.slide(k,s,-.36,-1.72,rail);if(!k.far)k.other(()=>{k.on('black');for(const z of [.80,-.36])k.tube(Array.from({length:8},(_,i)=>{const y=lerp(.50,1.80,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]}),.003,4);k.at(s.skin(...s.at(.66,1.06)),[0,Q,0],()=>{k.box(.15,.044,.006,[0,0,0],.002);k.box(.10,.03,.014,[0,0,.006],.004)})})
 k.other(()=>{const p=s.skin(...s.at(.72,.80));k.at(p,[0,Q,0],()=>k.on('black').panel(rect(-.05,-.06,.05,.06,.03,3),[],(u,v)=>[u,v,.004],{r:.003,deep:.006}))})
}
export const t3windows=[[[.70,1.255,.03],[.70,1.735,.05],[-.28,1.735,.05],[-.28,1.255,.03]],[[-.46,1.255,.03],[-.46,1.735,.05],[-1.72,1.725,.05],[-1.72,1.255,.03]]]
const CREAM=0xd6c08a,ORANGE=0xb8742a,fade=Array.from({length:24},(_,i)=>{const t=i/23;return [lerp(1.10,.42,t),lerp(1.10,.42,(i+1)/23),t]})
export default {fifth:[0,.36,1.62],...t3,filler:{y:.93,hex:0xe0a860},id:'25',name:'Camp-T3',R:.345,colours:{paint:CREAM,cloth:0xb79a6a,soft:0x2f2d2b,hard:0x353331,liner:0xb59c70,clad:0x3a3b3c,carpet:0x5a3a24,rim:0x7d8081,inpaint:0xc4ac74,pan:0x7a6844},
 tone:fade.map(([a,b,t])=>[b,a,'paint',mix(CREAM,ORANGE,K.smooth(.12,.92,t))]),side:t3windows,
 wheel:{tread:'at',rim:'steel',stuff:'alloy',hex:0x6f7273,hub:'cap',capStuff:'black',dish:.30},under:t3under,
 in:t3in(),within(k,s,r){berth(k,s,r)},
 body(k,s){
  const f=k.far,M=t3face(k,s);t3back(k,s,M,'CAMP-T3');t3side(k,s);s.sideBars=[[.20,1.255,1.735]]
  K.flares(k,s,{stuff:'paint',hex:mix(CREAM,ORANGE,.80),prof:[[0,-.03],[-.002,.030],[.006,.036],[.022,.030],[.034,.010],[.038,-.004]]});K.strip(k,s,1.92,-2.00,[[0,1.022],[.005,1.020],[.005,1.012],[0,1.010]],'plate');K.flaps(k,s,[1],{y0:.24,y1:.46})
  K.fit(k,s,{wipers:{x:[.58,-.10],len:.52},mirror:{kind:'square',w:.13,h:.19,out:.15,y:1.30},handles:{kind:'flap'}})
  // The tray over the cab, the roof on its canvas, the sail with its two poles, the ladder.
  const Y=s.roof(0,.9)[1]+.010,tray=(q,g)=>round([[.70-g,1.46-g*1.6],[-.70+g,1.46-g*1.6],[-.70+g,.70+g],[.70-g,.70+g]],.08,f?1:5).map(([x,z])=>[x,Y+q,z]);k.on('plate',0xe6e1d2).loft([tray(-.05,-.03),tray(.03,-.01),tray(.135,.035),tray(.145,.05),tray(.135,.065),tray(.035,.075)],{closed:true,flip:true});k.panel(tray(0,.07).map(p=>[p[0],p[2]]),[],(x,z)=>[x,Y+.036,z],{flip:true,r:0,deep:0});if(!f)for(const x of [-.4,-.2,0,.2,.4])k.box(.03,.012,.52,[x,Y+.040,1.04],.004)
  K.poptop(k,s,{zf:.60,zb:-1.92,w:.655,h:.80,y:Y+.02})
  K.canopy(k,s,{x:.845,y:1.905,z0:.62,z1:-1.80,out:1.35,drop:.20,hex:0xc9b083})
  k.other(()=>{const P=y=>s.skin(...s.at(-1.45,Math.min(y,1.83)))[0]+.05;K.ladder(k,[[P(.80)+.05,.80,-1.56],[P(1.3)+.02,1.30,-1.56],[P(1.8),1.86,-1.56],[P(1.8)-.12,1.93,-1.56]],.34,[0,0,1],{r:.012});if(!f){k.on('trim');for(const y of [.95,1.70])for(const z of [-1.56,-1.22])k.rod([P(y)-.055,y,z],[P(y)+.02,y,z],.009,7)}})
 }}
