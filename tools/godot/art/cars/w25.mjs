import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
const mix=(a,b,t)=>[16,8,0].reduce((o,q)=>o|Math.round(lerp(a>>q&255,b>>q&255,t))<<q,0)
/** The box with its engine behind; 30 and 50 are its brothers. */
export const t3={brand:'Volkner',wb:2.46,hw:.915,R:.332,tw:.215,rr:.185,track:.785,
 nose:2.31,rear:[[.4,-2.1],[1.26,-2.11],[1.827,-2.03]],sill:.43,lowF:.42,lowB:.46,
 yt:1.082,edge:[[2.27,1.108],[2.02,1.210],[1.812,1.294],[1.14,1.32],[-2.05,1.336]],rail:[[1.454,1.802],[.788,1.832],[-1,1.832],[-1.96,1.807]],
 sec:[[.43,.05],[.58,.014],[.78,0],[1.02,.004],[1.175,.020]],roll:[.055,.05,.010,.016],
 A:[[1.863,1.256],[1.5,1.795]],C:null,cr:.13,tr:.10,bow:.06,sb:.11,lip:.07,lipY:.08,tf:.05,tb:.03,tum:.115,post:.06,postU:.06,ledge:.005,rake:[[.42,-.03],[.70,0],[1.0,-.03]],
 archF:[.40,.25,.765,.24],archB:[.40,.25,.765,.24],doors:[{a:1.85,a1:1.835,b:.85,sill:.5,hy:1.130,r:.05}],cowl:7,drip:'paint',mouth:[rect(-.760,.862,.760,1.080,.012,1),round([[-.475,.660,.01],[.475,.660,.01],[.500,.806,.01],[-.500,.806,.01]],0,1)]}
export const t3under={kind:'uni',way:'rear',awd:1,rail:.40,mid:.40,over:[.56,.60],pan:'pan',engine:{type:'H',n:4,cover:'black',air:'round',airR:.11,at:[0,.47,-1.52],pitch:.10},front:{kind:'sla',drive:'4',ix:.30,sub:1},rear:{kind:'semi',drive:1},pipe:{path:[[.30,.40,-1.62],[.34,.36,-1.80],[.30,.34,-1.98],[.0,.35,-2.02]],can:[0,.36,-1.98],stuff:'rust'},
 tank:[{at:[.27,.40,.30],size:[.30,.16,.62],stuff:'steel',hex:0x9aa2a6},{at:[-.27,.40,.30],size:[.30,.16,.62]}]}
export const t3in=(o={})=>({sz:0.887,back:-2.0,fl:.53,deckZ:-1.02,deckY:.86,tunnel:[.10,.05],hump:0,card:'vinyl',cardHex:0xb8965c,liner:'liner',pillar:'liner',floor:'carpet',door:{stuff:'cloth',hex:0xb99a66},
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
export function t3face(k,s,{lamp='round',bumper='clad',lower=1,ring='chrome',plate=0}={}){
 const f=k.far,M=K.front(k,s,s.mouth=lower?s.mouth:[s.mouth[0]]),N=M.nose
 // One black field across the face: slats in the middle that stand a little proud, a round lamp in a flat plate on either side.
 K.sheet(k,N,[[-.752,.868],[.752,.868],[.752,1.074],[-.752,1.074]],'black',{o:-.030,deep:0});for(const q of [1,-1])K.sheet(k,N,[[.520*q,.872,.006],[.748*q,.872,.012],[.748*q,1.070,.012],[.520*q,1.070,.006]],'black',{o:-.006,deep:.03,edge:.004});K.lamp(k,M,{kind:'round',x:.636,y:.972,r:.086,o:.002,ring})
 K.grille(k,s,M,{x0:-.508,x1:.508,y0:.876,y1:1.068,n:9,t:.0085,d:.012,stuff:'grille',badge:.048,bo:.020});K.bezel(k,N,[[-.512,.872],[.512,.872],[.512,1.072],[-.512,1.072]],'black',{w:.007,h:.007,deep:.03,r:.008})
 if(lower){const L=round([[-.470,.668,.008],[.470,.668,.008],[.492,.798,.008],[-.492,.798,.008]],0,2);K.grille(k,s,M,{line:L,x0:-.485,x1:.485,y0:.668,y1:.798,n:7,t:.0085,d:.012,stuff:'grille',frame:'black',fat:.010});K.sheet(k,N,[[-.36,.640],[.36,.640],[.37,.664],[-.37,.664]],'black',{o:.006,deep:.02,edge:.004})}
 K.lens(k,N,[[.735,.660,.010],[.868,.660,.010],[.868,.768,.010],[.735,.768,.010]],'amber',{o:.016,rib:.022,frame:'black'})
 // A square beam of a bumper, its ends turned back to the arches under caps of their own.
 const e=s.FU+s.FX-(s.F+.47),B=[[-.02,.592],[.080,.592],[.112,.584],[.120,.570],[.122,.432],[.112,.414],[.080,.406],[-.02,.406]];K.sweep(k,N,e,B,bumper,{y:.55});if(!f){const c=s.FX+.02;for(const q of [1,-1])K.sweep(k,N,q>0?e+.002:-c,B.map(([o,y])=>[o+.004,y+(y>.5?.004:-.004)]),'trim',{y:.55,s0:q>0?c:-e-.002});const W=K.wall(N,.55);for(const x of [-.60,-.20,.20,.60]){const p=K.raised(W,.121)(x,.500),n=K.raised(W,.131)(x,.500);k.on('steel').at(p,[Q,0,0],()=>k.lathe([[.013,-.004],[.012,.004],[.007,.007],[0,.007]],10))}}
 if(plate)K.plate(k,s,[0,.500,s.nose+.128],0,0,.42,.095);return M}
export function t3back(k,s,M,word,U=0){const T=M.tail,u=L=>L.map(([o,y])=>[o,y+U]);K.lid(k,s,{y0:.90+U,y1:1.80+U,win:{y0:1.24+U,y1:1.70+U,m:.09,r:.08}});k.bone('gate',()=>{});K.lid(k,s,{y0:.605+U,y1:.885+U,bone:'gate',hinge:'top',swing:1.0});K.rearlamp(k,M,.70,.875,[[.86+U,.945+U,'amber'],[.735+U,.855+U,'red'],[.655+U,.73+U,'clear']],{rib:.03,frame:'black'});K.sweep(k,T,1.08,u([[0,.575],[.075,.572],[.105,.555],[.108,.44],[.08,.42],[0,.42]]),'clad',{y:.62+U});K.sweep(k,T,1.06,u([[.104,.515],[.114,.512],[.114,.482],[.102,.478]]),'rubber',{y:.62+U});K.plate(k,s,[0,.755+U,s.dish(0,.755+U)-.010],Math.PI)
 k.bone('hatch',()=>{K.emblem(k,s,0,1.10+U,.05);K.script(k,s,word,U?.545:.60,1.04+U,.034,'silver');k.on('black').box(.14,.035,.02,[0,.965+U,s.dish(0,.965+U)-.008],.006)})}
/** A pull let into a square hollow of the door, the lock's knob under it. */
export function cupped(k,s,z,y,q=1){const p=s.skin(...s.at(z,y)),a=s.skin(...s.at(z,y+.04)),lean=Math.atan2(p[0]-a[0],.04);k.at(p,[0,Q,0],()=>k.at([0,0,0],[-lean,0,0],()=>{const R=rect(-.086,-.080,.086,.080,.034,5);k.on('paint',0xb7a47c).panel(R,[],(u,v)=>[u,v,.0016],{r:0,deep:0});k.on('paint').bead(R,(u,v)=>[u,v,0],[[-.006,.0012],[-.003,.0045],[.003,.0050],[.008,.0005]],{});k.on('black');k.box(.158,.024,.014,[0,.004,.012],.005);k.box(.026,.036,.012,[.066*q,.004,.005],.004);k.on('silver').at([.030*q,-.165,.001],[Q,0,0],()=>k.lathe([[.017,0],[.016,.006],[.011,.009],[0,.009]],14))}))}
/** Slats behind the last window, the sliding door and its rail. */
export function t3side(k,s,{rail=1.075,rz=[-.36,-1.72],slat=[-1.985,-1.845],hy=1.06,cup}={}){
 if(!k.far)k.both(()=>{const R=round([[slat[0]+.03,1.465,.02],[slat[1],1.465,.02],[slat[1]-.02,1.745,.02],[slat[0]+.045,1.745,.02]],0,3),c=(slat[0]+slat[1])/2+.012,wd=slat[1]-slat[0]-.062,m=(z,y)=>s.skin(...s.at(z,y));k.on('black').panel(R,[],(z,y)=>{const p=m(z,y);return [p[0]+.002,p[1],p[2]]},{flip:true,r:.002,deep:.004});k.on('grille');for(let i=0;i<8;i++){const y=1.492+i*.0325,p=m(c,y);k.at([p[0]+.006,y,c+(i-4)*-.0012],[0,0,-.35],()=>k.box(.014,.018,wd,[0,0,0],.003))}})
 K.slide(k,s,...rz,rail);if(!k.far)k.other(()=>{k.on('black');for(const z of [.80,-.36])k.tube(Array.from({length:8},(_,i)=>{const y=lerp(.50,1.80,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]}),.003,4);if(cup)cupped(k,s,.62,hy);else k.at(s.skin(...s.at(.62,hy)),[0,Q,0],()=>{k.box(.15,.044,.006,[0,0,0],.002);k.box(.10,.03,.014,[0,0,.006],.004)})})
 if(!cup)k.other(()=>{const p=s.skin(...s.at(.72,.80));k.at(p,[0,Q,0],()=>k.on('black').panel(rect(-.05,-.06,.05,.06,.03,3),[],(u,v)=>[u,v,.004],{r:.003,deep:.006}))})
}
export const t3windows=[[[.69,1.295,.05],[.68,1.745,.05],[-.28,1.745,.05],[-.29,1.295,.05]],[[-.44,1.305,.05],[-.43,1.742,.05],[-1.49,1.732,.05],[-1.52,1.305,.05]]]
// Cream above; below the waist the paint goes down to orange in broad steps with soft edges.
const CREAM=0xdccb9a,ORANGE=0xb8742a,STEPS=[[1.235,0xd9c488],[.870,0xd8b465],[.705,0xc98a36],[.560,0xb8742a]],shade=y=>STEPS.reduce((c,[e,h])=>mix(c,h,K.smooth(e+.030,e-.030,y)),CREAM),fade=Array.from({length:42},(_,i)=>[.42+i*.02,.42+(i+1)*.02])
export default {fifth:[0,.36,1.62],...t3,filler:{y:.93,hex:0xe0a860},id:'25',name:'Camp-T3',R:.345,colours:{paint:CREAM,cloth:0xb79a6a,soft:0x2f2d2b,hard:0x353331,liner:0xb59c70,clad:0x3a3b3c,carpet:0x5a3a24,rim:0x7d8081,inpaint:0xc4ac74,pan:0x7a6844},
 tone:fade.map(([a,b])=>[a,b,'paint',shade((a+b)/2)]),lines:[[1.235,.006,.03],[.700,.008,.03]],side:t3windows,
 wheel:{tread:'at',rim:'holes',holes:10,hr:.070,hc:.752,stuff:'alloy',hex:0x6f7273,hub:'cap',capStuff:'black',dish:.30},under:t3under,
 in:t3in(),within(k,s,r){berth(k,s,r)},
 body(k,s){
  const f=k.far,M=t3face(k,s);t3back(k,s,M,'CAMP-T3');t3side(k,s,{rail:1.235,rz:[-.40,-1.44],slat:[-1.90,-1.60],hy:1.115});s.sideBars=[[.20,1.295,1.745]]
  K.flares(k,s,{stuff:'paint',hex:ORANGE,prof:[[0,-.03],[-.002,.026],[.006,.032],[.034,.028],[.046,.010],[.050,-.004]]});K.strip(k,s,1.84,-2.02,[[0,1.052],[.005,1.050],[.005,1.040],[0,1.038]],'plate',0xefe8d2);K.flaps(k,s,[1],{y0:.24,y1:.46})
  K.fit(k,s,{panes:{chrome:'alloy'},wipers:{x:[.58,-.10],len:.52},mirror:{kind:'square',w:.14,h:.21,out:.17,y:1.32},handles:{kind:'flap'}})
  // The tray over the cab, the roof on its canvas, the sail with its two poles, the ladder.
  const WHITE=0xdfd8c4,Y=s.roof(0,.9)[1]+.010,tray=(q,g,e=0)=>round([[.72-g,1.49-g*1.5+e],[-.72+g,1.49-g*1.5+e],[-.72+g,.70+g],[.72-g,.70+g]],.09,f?1:5).map(([x,z])=>[x,Y+q-.018*(x/.7)**2*(q<.1?1:0),z]);k.on('black').loft([tray(-.058,-.030),tray(-.040,-.034)],{closed:true,flip:true});k.on('plate',WHITE).loft([tray(-.045,-.030),tray(-.020,-.028),tray(.010,-.010),tray(.150,.055),tray(.164,.066),tray(.166,.080),tray(.156,.092),tray(.045,.105)],{closed:true,flip:true});k.panel(tray(0,.10).map(p=>[p[0],p[2]]),[],(x,z)=>[x,Y+.046,z],{flip:true,r:0,deep:0});if(!f)for(const x of [-.4,-.2,0,.2,.4])k.box(.03,.012,.46,[x,Y+.050,1.03],.004)
  K.poptop(k,s,{zf:.60,zb:-1.86,w:.655,h:.84,y:Y+.03,hex:WHITE,cloth:0xc4ab80})
  K.canopy(k,s,{x:.835,y:1.900,z0:.62,z1:-1.80,out:1.30,drop:.17,hex:0xb99b6c,boxHex:WHITE,frill:0,bar:.030,dip:.012})
  k.other(()=>{const P=y=>s.skin(...s.at(-.80,Math.min(y,1.83)))[0]+.05;K.ladder(k,[[P(.80)+.05,.80,-.98],[P(1.3)+.02,1.30,-.98],[P(1.8)+.01,1.80,-.98],[P(1.8)-.055,1.865,-.98]],.34,[0,0,1],{r:.012});if(!f){k.on('trim');for(const y of [.95,1.70])for(const z of [-.98,-.64])k.rod([P(y)-.055,y,z],[P(y)+.02,y,z],.009,7)}})
 }}
