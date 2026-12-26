import * as K from './kin.mjs'
import {van,vanunder,vanin,goods,vanface} from './w10.mjs'
const {rect,round,lerp,bend}=K,D=.3675,z=v=>v>0?v-D:v+D,pt=l=>l.map(([a,b])=>[z(a),b])
/** The short wheelbase of the same van under a middle roof. */
export default {...van,id:'35',name:'Cargo-V',wb:2.835,nose:van.nose-D,rear:van.rear.map(([y,q])=>[y,q+D]),edge:pt(van.edge),rail:pt(van.rail),A:pt(van.A),
 colours:{paint:0xd9d7cf,paint2:0xd9d7cf,cloth:0x6c7078,soft:0x3a3c40,hard:0x44474b,liner:0x8d8d8a,rim:0x6d7072,clad:0x4b4e52,inpaint:0xc4c2ba,carpet:0x3c3e40},
 tone:[[0,.56,'clad']],doors:[{a:1.2325,a1:1.2725,b:.2525,sill:.58,hy:1.04}],side:[],wheel:{tread:'road',rim:'steel',stuff:'rim',hub:'cap',capStuff:'rim',dish:.25},
 under:{...vanunder,pipe:{x:-.24,cat:.66,muffler:-.36,L:.42,tail:[-.52,.38,-2.20]},tank:{at:[.30,.42,.0],size:[.26,.20,.62]},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,tread:'road',rim:'steel',stuff:'alloy',n:12},[0,.44,-1.93],[0,-1,0])}},
 in:vanin({sz:.5725,back:-2.29,deckZ:-.40,card:'hard',cardHex:0x4a4d52,mid:{box:0,gear:{ribs:6,s:1.35,h:.30,x:.02,z:.22},transfer:null,brake:{x:.06,z:.50}},seat:{stuff:'cloth',hex:0x6f737b,side:'cloth',sideHex:0x54575e,pipes:1,seam:0x8d9199,fold:0x44474d,w:.54,back:.66},
  dash:{h:.32,topHex:0x3b3d41,stuff:'hard',hex:0x45484d,cluster:{w:.42,h:.150,hood:.035,out:.045,kind:'mod',max:180,rev:6,r:.054},vents:[[-.78,.00,.080,.080],[.80,.050,.060,.080]],glove:[.34,-.130,.76,-.030],
   list:[{t:'vents',x:-.085,y:.060,w:.080,h:.080,n:1},{t:'radio',x:.080,y:.080,w:.19,h:.050},{t:'cubby',x:.080,y:.025,w:.19,h:.045},{t:'heater',x:.080,y:-.040,w:.20,h:.052,dials:1},{t:'cubby',x:.080,y:-.105,w:.18,h:.055},{t:'cubby',x:.48,y:.060,w:.44,h:.078}]}}),
 within(k,s,r){goods(k,s,r,-.45,-2.2,{shelf:0});if(k.far)return;k.on('inpaint').grid(1,1,(a,b)=>[lerp(-.80,.80,a),lerp(r.deckY,1.42,b),.02],{flip:false});k.grid(1,1,(a,b)=>[lerp(.80,-.80,a),lerp(r.deckY,1.42,b),.018],{flip:false});k.on('iron').tube(bend([[-.80,1.42,.02],[.80,1.42,.02]],.02),.016,7);K.crate(k,[.52,r.deckY+.01,-1.75],.40,.28,.52);K.crate(k,[.52,r.deckY+.29,-1.78],.40,.26,.48,1);K.box(k,[-.50,r.deckY+.01,-.55],[.46,.30,.42],{hex:0x9a7a50,kind:'case'})
  k.on('hard',0x3b3d41).box(.30,.03,.16,[0,s.screen(0,s.screen.len)[1]-.045,s.screen(0,s.screen.len)[2]-.16],.012)},
 body(k,s){
  const f=k.far,M=vanface(k,s),T=M.tail,Y0=1.90;K.barn(k,s,{y0:.58,y1:Y0,win:{y0:1.28,y1:1.78}});K.rearlamp(k,M,.865,.965,[[.86,.98,'red'],[.795,.855,'clear'],[.715,.79,'red']],{rib:.03,frame:'black'});K.sweep(k,T,1.12,K.lip(.38,.57,.13),'clad',{y:.62});k.both(()=>{k.on('red').box(.10,.055,.012,[.74,.475,s.rz(.5)-.128],.004);k.on('black').box(.08,.10,.012,[.52,.475,s.rz(.5)-.130],.004)})
  k.bone('gate',()=>{K.plate(k,s,[-.42,.68,s.dish(-.42,.68)-.008],Math.PI,0,.40,.095);K.script(k,s,'CARGO-V',-.62,.93,.030,'black');k.on('black').box(.12,.040,.022,[-.12,1.10,s.dish(-.12,1.10)-.010],.008)});if(!f)for(const [b,q] of [['hatch',1],['gate',-1]])k.bone(b,()=>{k.on('plate');for(const y of [.86,1.42]){const X=K.gape(s,y)*q;k.box(.09,.070,.024,[X-.045*q,y,s.dish(X-.05*q,y)-.010],.006)}})
  // The ladder on the left-hand door.
  K.ladder(k,[[.24,.64,s.rz(.64)-.055],[.24,1.30,s.rz(1.3)-.055],[.24,1.88,s.rz(1.88)-.055],[.24,2.10,s.rz(1.9)-.03]],.36,[1,0,0],{r:.013,rung:.21,bone:'hatch'});if(!f)k.bone('hatch',()=>{k.on('trim');for(const y of [.72,1.80])for(const x of [.24,.60])k.rod([x,y,s.rz(y)-.055],[x,y,s.rz(y)+.005],.009,7)})
  K.slide(k,s,.18,-1.38,1.04);k.other(()=>{k.on('black');for(const z of [.19,-.86]){const L=Array.from({length:8},(_,i)=>{const y=lerp(.58,1.86,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]});k.tube(L,.003,4)}k.on('black');const p=s.skin(...s.at(.10,1.04));k.box(.022,.040,.12,[p[0]+.008,1.04,.10],.008)})
  // Pressed fields in the flanks.
  k.faint(()=>k.both(()=>{for(const [a,b] of [[.13,-.80],[-.92,-2.16]]){const R=rect(b,1.24,a,1.78,.07,f?1:5);k.on('paint').bead(R,(z,y)=>s.skin(...s.at(z,y)),[[-.012,.0],[-.004,.0065],[.004,.0065],[.012,.0]],{flip:true,du:K.range(b,a,.3)})}}));K.strip(k,s,1.20,-.98,[[0,.80],[.012,.795],[.012,.745],[0,.740]],'clad');K.strip(k,s,-1.86,-2.32,[[0,.80],[.012,.795],[.012,.745],[0,.740]],'clad');K.side(k,s,1.38,.95,()=>k.on('amber').box(.050,.028,.012,[0,0,.002],.004))
  K.fit(k,s,{mirror:{kind:'west',w:.16,h:.22,out:.16,stuff:'trim',arm:'trim'},handles:{kind:'flap'}})
  const H=K.hightop(k,s,{zf:.78,zb:-2.33,h:.27,front:.60,back:.07,tum:.10,step:.03,round:.12});if(!f)for(let i=-3;i<=3;i++)k.on('plate',0xcfcdc5).box(.035,.010,1.9,[i*.17,H.top(-1.0)-.002-.05*(i/3.4)**2*.35,-1.05],.004)
 }}
