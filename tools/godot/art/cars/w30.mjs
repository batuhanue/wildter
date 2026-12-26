import * as K from './kin.mjs'
import {t3,t3under,t3in,berth,t3face,t3back,t3side,t3windows} from './w25.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The same box with a tall lid of its own, driven by its rear wheels. */
export default {fifth:[0,.36,1.62],...t3,id:'30',name:'T3 High-Top',R:.325,colours:{paint:0xddd2ac,cloth:0xa8906a,soft:0x34322f,hard:0x3b3937,liner:0xc4b48c,clad:0x44464a,carpet:0x46301f,rim:0x8d8a80,inpaint:0xcbbd92,pan:0x7c6f50},
 tone:[[0,.78,'paint',0xb79a68],[.78,1.022,'paint',0xcdbb8c]],side:[t3windows[0],...[]],
 wheel:{tread:'road',rim:'steel',stuff:'rim',hub:'cap',capStuff:'alloy',dish:.30},
 under:{...t3under,awd:0,front:{kind:'sla',ix:.30,sub:1,drive:0},engine:{...t3under.engine,type:'I',n:4,diesel:1,cover:'black',air:'box',at:[0,.47,-1.52]}},
 in:t3in({cardHex:0x7e6340,door:{stuff:'vinyl',hex:0x8a6c44},floor:'carpet',seat:{stuff:'cloth',hex:0xa98f68,side:'vinyl',sideHex:0x93794f,seam:0xcbb58c,fold:0x7a6240,pipes:1,w:.54,back:.68},
  dash:{h:.28,topHex:0x3a3836,stuff:'hard',hex:0x3d3b38,cluster:{w:.44,h:.150,hood:.03,out:.04,kind:'mod',max:160,rev:6,r:.054},vents:[[-.72,.02,.06,.05],[.64,.045,.10,.036]],list:[{t:'radio',x:.0,y:-.040,w:.19,h:.050},{t:'switches',x:.18,y:-.040,w:.12,h:.030,n:3},{t:'heater',x:.0,y:-.105,w:.20,h:.045}],shelf:1}}),
 within(k,s,r){berth(k,s,r,{wood:0x9a7a50,cloth:0xa98f68,top:0xd8cfb8});if(k.far)return
  // The well in the dash with its pens and a rule.
  const y=r.dy+.012,z=r.dz+.10;k.on('inblack').panel(rect(-.34,z-.055,-.10,z+.075,.012,3),[],(x,q)=>[x,y+.010,q],{flip:true,r:.002,deep:.004});for(const [i,h] of [0x3f6ea8,0xc87a2c,0xd8d2c0].entries())k.on('plate',h).rod([-.31+i*.03,y+.018,z-.03+i*.03],[-.16+i*.02,y+.018,z+.01+i*.022],.006,7);k.on('hard',0x53504c).bead(rect(-.34,z-.055,-.10,z+.075,.012,3),(x,q)=>[x,y+.008,q],[[-.002,0],[0,.012],[.010,.012],[.014,0]],{flip:true})},
 body(k,s){
  const f=k.far,M=t3face(k,s,{bumper:'steel',ring:'black'});t3back(k,s,M,'T3 HIGH-TOP');t3side(k,s);s.sideBars=[[.20,1.255,1.735]]
  // The white lid with its own window, a dome, a hatch, the rail behind, and the brown line at its foot.
  const H=K.hightop(k,s,{zf:1.50,zb:-1.96,h:.44,front:.62,back:.14,tum:.13,stuff:'plate',hex:0xe9e2cf,band:'paint',bandHex:0xb79a68})
  if(!f)k.both(()=>{const m=(z,y)=>[H.x(z,y),y,z],L=round([[.35,2.055,.05],[.30,2.185,.05],[-.42,2.185,.05],[-.42,2.055,.05]],0,5);k.on('seal').bead(L,m,[[-.012,-.004],[-.010,.010],[.004,.010],[.010,-.002]],{flip:true});k.on('dial',0x20282c).panel(L,[],(z,y)=>{const p=m(z,y);return [p[0]+.004,y,z]},{flip:true,r:0,deep:0});k.on('seal').box(.010,.125,.018,[H.x(0,2.12)+.006,2.12,-.06],.003,[0,0,.28])})
  const Y=z=>H.top(z);K.vent(k,[0,Y(-.55)-.006,-.55],.50,{hex:0xe9e2cf,h:.13});k.on('black').box(.44,.035,.44,[0,Y(.45)+.004,.45],.010);k.on('dial',0x2a3236).box(.38,.010,.38,[0,Y(.45)+.024,.45],.004)
  k.on('alloy');const R=(h,r)=>k.tube(bend([[.52,h,-.85],[.52,h,-1.72],[-.52,h,-1.72],[-.52,h,-.85]],.06),r,f?5:9);R(Y(-1.2)+.10,.012);if(!f){for(const x of [-.52,.52])for(const z of [-.87,-1.28,-1.66])k.rod([x,Y(z)-.02,z],[x,Y(-1.2)+.10,z],.009,7);for(const x of [-.26,.0,.26])k.rod([x,Y(-1.68)-.02,-1.72],[x,Y(-1.2)+.10,-1.72],.009,7)}
  k.other(()=>{const P=y=>s.skin(...s.at(-1.50,Math.min(y,1.83)))[0]+.05;K.ladder(k,[[P(1.06)+.03,1.06,-1.72],[P(1.5)+.015,1.50,-1.72],[P(1.8)+.02,1.90,-1.72],[P(1.8)-.03,2.14,-1.72],[P(1.8)-.17,2.18,-1.72]],.30,[0,0,1],{r:.013,stuff:'iron'});if(!f){k.on('iron');for(const y of [1.12,1.72])for(const z of [-1.72,-1.42])k.rod([P(y)-.055,y,z],[P(y)+.02,y,z],.009,7)}})
  k.other(()=>{K.strip(k,s,-.44,-2.0,[[0,1.066],[.007,1.062],[.007,1.030],[0,1.026]],'rubber')});K.side(k,s,1.60,.94,()=>k.on('amber').box(.060,.030,.012,[0,0,.002],.004))
  if(!f)for(const q of [1,-1]){k.on('rust').box(.10,.010,.004,[q*.48,.450,s.nose+.112],.001);k.box(.05,.03,.004,[q*.70,.520,s.nose+.094],.001,[0,q*.2,0])}
  K.flaps(k,s,[1],{y0:.20,y1:.44});K.fit(k,s,{wipers:{x:[.58,-.10],len:.52},mirror:{kind:'arm',stuff:'chrome',w:.13,h:.18,out:.16,y:1.30,arm:'chrome'},handles:{kind:'flap'}})
 }}
