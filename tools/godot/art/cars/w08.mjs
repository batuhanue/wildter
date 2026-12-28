import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'08',brand:'Taro',name:'Piko',wb:2.175,hw:.70,R:.265,tw:.150,rr:.160,track:.605,colours:{paint:0x6b9395,clad:0x4d4d4b,cloth:0x69b8ae,soft:0x3a3b3d,hard:0x55575a,liner:0xb3b1a8},
 nose:1.549,rear:[[.3,-1.545],[.80,-1.53],[.955,-1.47],[1.47,-.95]],sill:.25,lowF:.27,lowB:.29,
 edge:[[1.534,.800],[1.197,.866],[1.018,.912],[.228,.926],[-1.5,.964]],rail:[[.69,1.405],[.377,1.434],[-.353,1.451],[-.979,1.444]],
 sec:[[.25,.035],[.38,.008],[.54,0],[.70,.004],[.88,.024]],roll:[.04,.04,.010,.016],
 A:[[1.07,.903],[.66,1.401]],C:null,cr:.10,tr:.07,bow:.03,sb:.05,lip:.05,lipY:.04,tf:.04,tb:.03,tum:.105,post:.045,postU:.035,
 archF:[.30,.16,.565,.24],archB:[.30,.16,.555,.24],
 lines:[[.905,.005,.05]],bulge:[{w:.10,h:.016,flat:.35},{w:.12,h:.018,flat:.35}],hl:[[.86,.006,.06,{ridge:1}]],
 doors:[{a:1.03,b:-.29,b1:-.24,b2:-.075,sill:.315,arch:.0,hy:.872,hz:.03}],side:[[[-.285,.995,.025],[-.125,1.392,.035],[-.690,1.392,.05],[-1.000,1.008,.04]]],
 dome:.03,edgeH:.03,crown:.018,swell:(x,z)=>.008*K.smooth(.30,.27,Math.abs(x)),cowl:6,mouth:[rect(.350,.632,.588,.786,.026,3),rect(-.588,.632,-.350,.786,.026,3),rect(-.300,.640,.300,.690,.008,2)],dv:[.45],
 wheel:{tread:'road',rim:'slots',stuff:'alloy',hex:0x8b8c88,hub:'cap',dish:.25,n:4,lugN:4,pcd:.05},
 under:{kind:'uni',way:'trans',awd:0,pan:'pan',engine:{n:3,cover:'cover',air:'round',airR:.11,y:.325},front:{kind:'strut',drive:1,ix:.24},rear:{kind:'solid',spring:'coil',drive:0,r:.026},pipe:{x:.06,muffler:-.05,rear:-1.38,tail:[.42,.24,-1.55]},tank:{at:[-.02,.28,-.62],size:[.68,.15,.30]}},
 in:{sz:0.183,dx:.31,rear:[{z:-.72,heads:0}],card:'vinyl',cardHex:0x55a89e,pillar:'inpaint',tunnel:[.09,.10],door:{stuff:'vinyl',hex:0x4b9a90},
  seat:{stuff:'vinyl',hex:0x67b5ab,side:'vinyl',sideHex:0x55a398,seam:0xa8dcd4,fold:0x3f867c,pipes:1,w:.45,back:.56,head:0},
  dash:{h:.24,topHex:0x5a5c5f,stuff:'hard',hex:0x606266,cluster:{w:.26,h:.135,hood:.035,out:.05,kind:'one',max:140},vents:[[-.52,.03,.06,.045]],list:[{t:'knobs',x:-.03,y:.0,w:.17,h:.035,n:3},{t:'radio',x:.02,y:-.06,w:.17,h:.045},{t:'plate',x:-.02,y:.075,w:.10,h:.04}],shelf:1,glove:0},
  wheel:{kind:'y3',hub:'round',hr:.042,r:.182,t:.0125,stuff:'soft'},mid:{box:0,gear:{ribs:4,h:.24,x:.0,z:.06},transfer:null,brake:{x:.0}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail,f=k.far
  // Square lamps deep in black wells, the slot with its painted louvres between them.
  for(const q of [1,-1]){const L=rect(.350,.632,.588,.786,.026,3).map(([a,b])=>[a*q,b]);K.sheet(k,M.nose,L,'black',{o:-.040});K.bezel(k,M.nose,L,'black',{w:.008,h:.010,deep:.045,r:null})}
  K.lamp(k,M,{kind:'box',x:.472,y:.708,w:.182,h:.134,o:-.016,cr:.030,ribs:7,ring:'silver',yaw:.05});K.sheet(k,M.nose,[[-.31,.63],[.31,.63],[.31,.70],[-.31,.70]],'black',{o:-.045})
  k.on('paint');for(const y of [.6545,.6725]){const n=f?2:8;k.loft(Array.from({length:n+1},(_,i)=>{const p=M.nose(lerp(-.300,.300,i/n),y);return [[p[0],y-.0035,p[2]-.004],[p[0],y+.0025,p[2]-.004],[p[0],y+.0005,p[2]-.022],[p[0],y-.0035,p[2]-.022]]}),{caps:true})}if(!f)k.box(.006,.050,.02,[0,.665,M.nose(0,.665)[2]-.018],.002)
  const e=M.nose(0,.752);K.badge(k,s.brand,[0,.756,e[2]-.002],.030);if(!f)k.on('ink',0x14110e).tube([-.33,-.2,-.1,0,.1,.2,.33].map(x=>{const p=M.nose(x,.718);return [p[0],.718,p[2]-.0006]}),.0028,4)
  // Grey plastic: a broad band, under it a lower lip set back with its two slots; both run on to the wheel.
  K.sweep(k,M.nose,.92,[[-.02,.612],[.030,.609],[.048,.598],[.056,.575],[.056,.492],[.046,.470],[.030,.462],[-.02,.462]],'clad',{y:.52});K.sweep(k,M.nose,.90,[[-.02,.466],[.022,.464],[.026,.440],[.016,.345],[.002,.318],[-.02,.316]],'clad',{y:.42});for(const q of [1,-1]){const m=K.raised(M.nose,.0285);k.on('black').panel(rect(Math.min(.215*q,.325*q),.388,Math.max(.215*q,.325*q),.420,.014,3),[],m,{r:.002,deep:.004,du:[.27*q]});K.sheet(k,M.nose,[[.425*q,.498],[.565*q,.498],[.565*q,.562],[.425*q,.562]].sort(()=>0),'black',{o:.0565,r:.008,deep:.004});K.sheet(k,M.nose,[[.434*q,.506],[.556*q,.506],[.556*q,.554],[.434*q,.554]],'amber',{o:.062,r:.006,deep:.008});if(!f){const p=M.nose(.495*q,.53);k.on('ink',0x5a2c08).box(.0025,.046,.004,[p[0],.53,p[2]+.0615],.001)}}K.plate(k,s,[0,.392,s.nose+.034],0,0,.41,.108)
  K.hoodslots(k,s,1.10,.06,.26,13,{len:.035,w:.007});
  // The hatch: glass over most of it, lamps on its edge, a ledge for the plate.
  K.lid(k,s,{y0:.535,y1:1.375,win:[[-.545,.985,.05],[.545,.985,.05],[.475,1.330,.06],[-.475,1.330,.06]],frame:'black'});K.rearlamp(k,M,.455,.640,[[.795,.875,'red'],[.735,.788,'amber'],[.690,.728,'clear']],{rib:.018,frame:'black'})
  K.sweep(k,T,.92,[[-.02,.590],[.030,.587],[.048,.576],[.056,.555],[.056,.480],[.046,.458],[.030,.450],[-.02,.450]],'clad',{y:.52});K.sweep(k,T,.88,[[-.02,.454],[.022,.452],[.026,.430],[.016,.345],[.002,.320],[-.02,.318]],'clad',{y:.42})
  k.bone('hatch',()=>{const L=[[-.235,.625,.02],[.235,.625,.02],[.255,.770,.02],[-.255,.770,.02]];K.bezel(k,T,L,'paint',{w:.006,h:.004,deep:.002});k.on('black').box(.30,.022,.030,[0,.768,s.dish(0,.768)-.010],.006);if(!f)k.both(()=>k.on('lamp').box(.040,.008,.018,[.085,.756,s.dish(0,.756)-.012],.002));K.emblem(k,s,0,.880,.026);K.script(k,s,'PIKO',.36,.915,.026);K.script(k,s,'5',-.40,.915,.026);if(!f){const P=(x,y,o)=>[x,y,s.dish(x,y)-o];k.on('black').at(P(.02,.955,.004),[Math.PI/2,0,0],()=>k.lathe([[0,-.026],[.012,-.024],[.016,-.014],[.017,.006]].reverse(),12));k.tube([P(.02,.955,.022),P(-.10,1.010,.026),P(-.20,1.045,.022)],.005,6);k.tube([P(.03,1.000,.012),P(-.17,1.030,.014),P(-.36,1.062,.012)],.005,6)}});K.plate(k,s,[0,.692,s.dish(0,.692)-.006],Math.PI,0,.42,.105)
  if(!f)k.both(()=>{for(const x of [.30])k.on('trim').box(.09,.018,.026,[x,1.392,s.dish(x,1.392)-.002],.005)})
  K.strip(k,s,.66,-.68,[[0,.318],[.006,.314],[.006,.300],[0,.296]],'black');K.side(k,s,1.36,.735,()=>{k.on('black').box(.066,.052,.008,[0,0,0],.006);k.on('amber').box(.054,.040,.016,[0,0,.004],.008)});K.dlo(k,s,{})
  // Round black cap for the tank, the vents behind the glass.
  k.other(()=>{const p=s.skin(...s.at(-1.06,.862));k.at(p,[0,Math.PI/2,0],()=>k.at([0,0,0],[Math.PI/2,0,0],()=>{k.on('black').lathe([[.040,-.004],[.040,.006],[.034,.012],[0,.012]],f?10:24);if(!f)k.box(.050,.012,.010,[0,.014,0],.003)}))})
  K.fit(k,s,{wipers:{x:[.42,-.06],len:.40},mirror:{kind:'square',w:.165,h:.110,out:.10},handles:{kind:'flap'}});K.bars(k,s,[.10,-.62],{r:.016})
 }}
