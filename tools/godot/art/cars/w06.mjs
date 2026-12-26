import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K
export default {
 id:'06',brand:'Highlander',name:'Sovereign',wb:2.54,hw:.89,R:.385,tw:.235,rr:.205,track:.755,colours:{paint:0x8fae8a,cloth:0x9a8f6e,soft:0x6f7a5c,hard:0x3b3d3c,liner:0xa9a78f,carpet:0x4c5a40,rim:0xb9ab8d},
 nose:2.02,rear:[[.5,-2.20],[1.15,-2.19],[1.80,-2.10]],sill:.52,lowF:.60,lowB:.64,
 edge:[[2.0,1.135],[1.5,1.16],[.7,1.185],[0,1.19],[-2.15,1.20]],rail:[[.2,1.78],[-.6,1.80],[-2.05,1.775]],
 sec:[[.52,.030],[.70,.006],[.90,0],[1.06,.004],[1.19,.024]],roll:[.045,.045,.014,.016],
 A:[[.62,1.185],[.16,1.77]],C:null,cr:.07,tr:.05,bow:.02,sb:.04,lip:.05,lipY:.035,tf:.03,tb:.02,tum:.105,post:.05,postU:.045,dv:[.80],
 archF:[.50,.28,1.00,.30],archB:[.50,.28,.98,.28],
 doors:[{a:.58,b:-.56,b2:-.54,sill:.57,hy:1.02}],side:[[[-.62,1.225,.02],[-.60,1.725,.03],[-1.93,1.715,.04],[-1.98,1.225,.03]]],
 dome:.025,edgeH:.03,crown:.012,swell:(x,z)=>.016*K.smooth(.52,.56,Math.abs(x)),cowl:8,drip:'paint',mouth:[rect(-.74,.86,.74,1.075,.012,1)],
 wheel:{tread:'at',rim:'holes',holes:8,hr:.018,stuff:'rim',hub:'grease',dish:.34},spare:{at:[.30,1.02,-2.345]},
 under:{kind:'ladder',transfer:1,rail:.42,engine:{type:'V',n:8,cover:'alloy',air:'box'},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:.25,cat:.30,muffler:-.55,tail:[.52,.50,-2.22],two:1},tank:{at:[0,.44,-1.78],size:[.60,.20,.36]}},
 in:{sz:-.12,rear:[{z:-1.05,heads:0}],card:'vinyl',cardHex:0x9a8c66,floor:'carpet',carpetHex:0x4c5a40,tunnel:[.16,.17],pillar:'inpaint',
  seat:{stuff:'cloth',hex:0x9a8f6e,side:'leather',sideHex:0x748063,pipes:5,fold:0x7a7054,w:.56,head:0},
  dash:{h:.28,topHex:0x343635,stuff:'hard',hex:0x3a3c3b,cluster:{w:.44,h:.16,hood:.02,out:.05,kind:'wide',max:180},vents:[[-.70,.05,.05,.05],[-.12,.05,.045,.045],[-.12,-.02,.045,.045],[.62,.03,.12,.05]],
   stack:{w:.27,x:.02,panel:'hard',hex:0x3a3c3b,list:[{t:'vents',h:.058,hazard:1},{t:'heater',h:.045},{t:'radio',h:.055}]},glove:[.26,-.10,.66,.0]},
  wheel:{kind:'y3',hub:'round',hr:.045,r:.205,t:.012,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.13,h:.13,stuff:'inpaint',gear:{ribs:5,x:.02,h:.24,z:.12},transfer:{x:-.02,h:.13,z:-.10},box:{hex:0x6d7f61},arm:0,brake:{x:.11}}},
 body(k,s){
  const M=K.front(k,s);K.grille(k,s,M,{x0:-.45,x1:.45,y0:.868,y1:1.068,kind:'v',n:26,t:.009,d:.028,stuff:'grille',badge:.045,bo:.018})
  k.on('grille');k.both(()=>k.panel(rect(.462,.868,.732,1.068,.01,2),[],K.raised(M.nose,-.018),{r:.002,deep:.01}));K.lamp(k,M,{kind:'round',x:.585,y:.968,r:.088,o:-.012});K.lens(k,M.nose,[[.685,.90],[.728,.90],[.728,1.035],[.685,1.035]],'amber',{o:-.008,rib:.02})
  K.sweep(k,M.nose,.97,K.lip(.63,.78,.13,.012),'bumper',{y:.80});K.plate(k,s,[0,.705,s.nose+.138]);
  // The brush guard of five bars on two posts.
  k.on('black');for(const y of [.84,.92,1.0,1.08,1.16])k.tube(bend([[-.82,y,s.nose+.02],[-.76,y,s.nose+.13],[.76,y,s.nose+.13],[.82,y,s.nose+.02]],.08),.013,k.far?5:9);k.both(()=>k.box(.030,.50,.05,[.33,.95,s.nose+.12],.008))
  // Behind: the glass above, the board below, the wheel hung on it.
  K.lid(k,s,{y0:1.205,y1:1.765,win:{y0:1.255,y1:1.71,m:.055,r:.04}});K.lid(k,s,{y0:.72,y1:1.198,bone:'gate',hinge:'bottom',swing:1.5});const T=M.tail
  K.rearlamp(k,M,.735,.865,[[.98,1.085,'red'],[.90,.975,'amber'],[.835,.895,'red']],{rib:.03,frame:'black'});K.sweep(k,T,.97,K.lip(.60,.72,.12,.012),'bumper',{y:.80});K.hitch(k,-2.36,.62)
  k.bone('gate',()=>{k.on('iron').box(.12,.12,.05,[.30,1.02,-2.205],.01);K.script(k,s,'SOVEREIGN',-.22,1.13,.026,'black');k.on('black').box(.12,.03,.02,[-.20,1.05,s.dish(-.2,1.05)-.008],.005)});K.plate(k,s,[-.40,.93,s.dish(-.4,.93)-.008],Math.PI,0,.34)
  K.side(k,s,1.80,.90,()=>k.on('amber').box(.06,.035,.012,[0,0,.002],.004));K.sideword(k,s,'HIGHLANDER',-1.62,1.10,.030,'black');k.both(()=>{k.at(s.skin(...s.at(-1.72,.96)),[0,Math.PI/2,0],()=>{k.on('black').box(.12,.14,.006,[0,0,0],.004);k.on('paint').box(.105,.125,.006,[0,0,.003],.004)})})
  s.sideBars=[[-1.20,1.225,1.725]];K.fit(k,s,{mirror:{kind:'square',w:.17,h:.12,out:.13},handles:{kind:'flap'}});K.flaps(k,s,[0,1],{y0:.30,y1:.62,w:.25})
  const Y=K.rack(k,s,{a:-.05,b:-1.95,w:.62,h:.16,n:9,feet:4,taper:.03});K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[.18,Y+.13,-1.45],[0,1,0]);K.box(k,[-.30,Y,-.95],[.52,.22,.38],{hex:0x7a6f45});K.box(k,[.24,Y,-.72],[.58,.26,.40],{hex:0x8a7a4a});K.box(k,[.05,Y,-.30],[.75,.20,.34],{hex:0x33373a,stuff:'cover'})
 }}
