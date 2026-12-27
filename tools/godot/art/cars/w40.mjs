import * as K from './kin.mjs'
import {van,vanunder,vanin} from './w05.mjs'
import {goods} from './w10.mjs'
const {rect,lerp,bend}=K,Q=Math.PI/2
const mix=(a,b,t)=>[16,8,0].reduce((o,q)=>o|Math.round(lerp(a>>q&255,b>>q&255,t))<<q,0)
const WHITE=0xd9d7cf,RUST=0x7e4a2e,fade=Array.from({length:12},(_,i)=>{const t=i/11;return [lerp(.90,.47,t),lerp(.90,.47,(i+1)/11),t]})
/** The windowless workhorse, white above and rust from the sills up. */
export default {...van,id:'40',name:'Panel 200',colours:{paint:WHITE,cloth:0x6d6e70,soft:0x343536,hard:0x4a4c4d,liner:0x8f8d86,carpet:0x2c2b2a,rim:0x8a5038,inpaint:0xb9b7af,pan:0x6b5b4d},
 tone:fade.map(([a,b,t])=>[b,a,'paint',mix(WHITE,RUST,.85*K.smooth(.10,1,t))]),side:[],mouth:[rect(-.76,.80,.76,1.00,.012,1)],wheel:{tread:'at',rim:'steel',stuff:'rim',hub:'cap',capStuff:'rim',dish:.30,hr:.02},
 under:{...vanunder,pan:'pan',pipe:{...vanunder.pipe,muffler:-.75},tank:[{at:[-.20,.44,-.55],size:[.28,.20,.90]}],more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.46,-2.18],[0,-1,0])}},
 in:{...vanin,dog:[.22,.465,.67,1.54],sz:0.463,back:-2.45,fl:.52,hump:.14,deckZ:.13,deckY:.69,tunnel:[.19,.10],card:'vinyl',cardHex:0x6a6b6c,liner:'liner',pillar:'inpaint',floor:'hard',door:{stuff:'vinyl',hex:0x5d5e60},
  seat:{stuff:'leather',hex:0x77787a,side:'leather',sideHex:0x606163,pipes:5,seam:0x9a9b9c,fold:0x4a4b4d,w:.56,back:.68},
  dash:{h:.36,topHex:0x444648,stuff:'hard',hex:0x4c4e50,cluster:{w:.48,h:.17,hood:.014,out:.0,kind:'twin',max:160,r:.062},vents:[[-.70,.05,.06,.12],[.74,.05,.12,.055]],list:[{t:'plate',x:.02,y:.0,w:.24,h:.30,stuff:'hard2',hex:0x55575a},{t:'switches',x:-.14,y:.02,w:.10,h:.04,n:2},{t:'knobs',x:-.14,y:-.055,w:.10,h:.035,n:2}],glove:[.22,-.14,.80,.0]},
  wheel:{kind:'two',hub:'pad',r:.208,t:.0135},mid:{box:0,gear:{kind:'column'},transfer:null,brake:{x:.13,z:.40}}},
 within(k,s,r){const f=k.far
  // The engine's cover with a small lever on it, a tray of papers, the clipboard on the board.
  k.on('hard',0x3f4143).box(.44,.44,.86,[0,r.fl+.24,1.10],.05);k.on('hard2',0x505254).box(.36,.03,.36,[0,r.fl+.462,.92],.014);k.on('black').box(.30,.02,.30,[0,r.fl+.474,.92],.01);if(!f){k.on('plate',0xa8a69c).box(.15,.004,.20,[-.03,r.fl+.487,.93],.001,[0,.25,0]);k.box(.12,.004,.16,[.05,r.fl+.490,.89],.001,[0,-.3,0]);k.on('soft');for(let i=0;i<4;i++)k.box(.115-i*.02,.016,.115-i*.02,[.10,r.fl+.468+i*.014,1.28],.008);k.on('steel').rod([.10,r.fl+.52,1.28],[.105,r.fl+.63,1.26],.007,8);k.on('black').lathe([[0,-.02],[.017,-.012],[.023,.006],[.016,.022],[0,.026]],14,[.105,r.fl+.645,1.26])}
  k.at([r.D[0]+.02,r.D[1]-.005,r.D[2]-.035],[-.10,Math.PI,0],()=>{k.on('wood',0x8a6238).box(.23,.31,.008,[0,0,0],.004);if(f)return;k.on('plate',0xe4e2d8).box(.205,.27,.004,[0,-.012,.006],.001);k.on('black');for(let i=0;i<9;i++)k.box(i%3?.15:.09,.003,.001,[i%3?0:-.03,.085-i*.024,.0085],0);k.on('steel').box(.09,.035,.014,[0,.140,.008],.004);k.on('black').box(.05,.02,.02,[0,.158,.012],.004)})
  goods(k,s,r,.10,-2.45,{shelf:1});k.on('inpaint').panel(rect(-.80,r.fl+.05,.80,1.84,.05,3),[rect(-.34,1.36,.34,1.66,.05,3)],(x,y)=>[x,y,.16],{r:.004,deep:.02})},
 body(k,s){const f=k.far
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.47,x1:.47,y0:.808,y1:.992,n:7,t:.011,d:.03,stuff:'silver',frame:'silver',badge:.05,bo:.016});K.lamp(k,M,{kind:'box',x:.615,y:.915,w:.22,h:.145,o:-.014,ribs:6,ring:'chrome'});K.lamp(k,M,{kind:'box',x:.615,y:.822,w:.22,h:.034,o:-.012,ring:'black',lens:'amber'})
  K.sweep(k,M.nose,1.10,[[0,.68],[.08,.68],[.125,.665],[.135,.61],[.125,.555],[.08,.535],[0,.535]],'chrome',{y:.70});K.plate(k,s,[0,.61,s.nose+.143],0,0,.36,.09);K.side(k,s,1.96,.80,()=>k.on('amber').box(.09,.04,.012,[0,0,.002],.004));if(!f){k.on('rust');for(const [x,y,w,h] of [[.36,.655,.16,.012],[-.52,.570,.12,.016],[-.10,.560,.08,.01]])k.box(w,h,.003,[x,y,M.nose(x,.70)[2]+.128],.001)}
  // Two leaves with their windows, hinges, the ladder on the left one.
  K.barn(k,s,{y0:.62,y1:1.90,win:{y0:1.36,y1:1.76}});K.rearlamp(k,M,.80,.925,[[.92,1.08,'red'],[.85,.915,'red']],{rib:.03,frame:'black'});K.sweep(k,T,1.12,[[0,.60],[.10,.60],[.145,.585],[.150,.53],[.140,.47],[.10,.45],[0,.45]],'chrome',{y:.62});k.both(()=>k.on('trim').box(.09,.10,.10,[.93,.53,-2.70],.02));K.plate(k,s,[.0,.52,-2.785],Math.PI);K.hitch(k,-2.74,.40);k.bone('hatch',()=>{K.script(k,s,'PANEL 200',-.50,.95,.030,'black');K.emblem(k,s,-.30,1.16,.045)})
  K.ladder(k,[[.30,.72,-2.73],[.30,1.86,-2.71],[.30,2.05,-2.58]],.30,[1,0,0],{bone:'hatch',r:.014,stuff:'iron'})
  // The side: pressed fields where windows would be, a rail, rust running from the seams.
  k.both(()=>{const R=rect(-2.44,1.26,.24,1.82,.09,f?1:5);k.faint(()=>k.on('paint').bead(R,(z,y)=>s.skin(...s.at(z,y)),[[-.012,.0],[-.004,.006],[.004,.006],[.012,.0]],{flip:true,du:K.range(-2.44,.24,.3)}))});K.slide(k,s,.40,-1.0,1.215);k.other(()=>{k.on('black');for(const z of [.40,-.95])k.tube(Array.from({length:8},(_,i)=>{const y=lerp(.47,1.88,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]}),.003,4);k.at(s.skin(...s.at(.28,1.03)),[0,Q,0],()=>{k.on('black').box(.15,.044,.006,[0,0,0],.002);k.box(.10,.03,.014,[0,0,.006],.004)})})
  K.strip(k,s,1.10,-1.14,[[0,.845],[.008,.842],[.008,.822],[0,.818]],'trim');K.fit(k,s,{mirror:{kind:'west',w:.16,h:.24,out:.20,stuff:'trim',arm:'trim'},handles:{kind:'bar'}});K.flaps(k,s,[1],{y0:.20,y1:.44,w:.24})
  K.rack(k,s,{a:.70,b:-2.36,w:.76,h:.17,n:12,feet:5,taper:.02,r:.014})
 }}
