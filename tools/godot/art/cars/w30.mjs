import * as K from './kin.mjs'
import {t3,t3under,t3in,berth,t3face,t3back,t3side,cupped} from './w25.mjs'
const {rect,round,lerp,bend,smooth}=K,Q=Math.PI/2
/** The camper's tall lid: a square foot with its brown band, a long slope ahead, and behind it a broader box that carries the window. */
function lid(k,s,{zf,zb,hex,band}){
 const f=k.far,lo=s.RR,hi=s.RF,at=z=>Math.max(lo,Math.min(hi,z)),Y=z=>s.rail(at(z))-.014,R=z=>smooth(.50,.26,z),F=.138
 const H=z=>{const a=Math.max(0,zf-z),b=Math.max(0,z-zb),up=a<.006?0:a<.012?.030:a<.022?.124:a<.034?F:F+.232*(1-(1-smooth(0,1,Math.min(1,(a-.034)/.52)))**1.25),dn=b<.006?0:b<.012?.030:b<.022?.124:b<.034?F:F+.300*(1-(1-Math.min(1,(b-.034)/.24))**2);return Math.min(up+.052*R(z),dn)}
 const W=z=>s.roofX(at(z))+.016-.055*Math.max(0,(z-(zf-.11))/.11)**2.2-.03*Math.max(0,(zb+.08-z)/.08)**2,lean=z=>lerp(.185,.080,R(z))
 const half=z=>{const w=W(z),h=H(z),L=[[w,0],[w+.007,.006],[w+.007,.022],[w-.003,.030],[w-.007,.124],[w-.022,F]];if(h>F+.004){const g=Math.min(.062,(h-F)*.5),xt=w-.022-lean(z)*Math.min(1,(h-F)/.25),dx=(w-.022-xt)*(1-g/(h-F+1e-6));for(const t of [.5,1])L.push([w-.022-dx*t,lerp(F,h-g,t)]);for(const a of f?[.5,1]:[.33,.66,1])L.push([xt-g*1.1*(1-Math.cos(a*Q)),h-g*(1-Math.sin(a*Q))]);const e=L.at(-1)[0];for(const t of [.75,.45,.18])L.push([e*t,h+.024*(1-t*t)])}else{const e=w-.03;for(let i=0;i<(f?4:5);i++)L.push([lerp(w-.022,e,(i+1)/(f?4:5)),F]);for(const t of [.75,.45,.18])L.push([e*t,F+.004])}return L.map(([x,y])=>[x,Y(z)+(h>F+.004?y:Math.min(y,h))])}
 const sec=z=>{const L=half(z);return [...L,...L.map(([x,y])=>[-x,y]).reverse()].map(([x,y])=>[x,y,z])}
 const zs=f?[zf,zf-.02,zf-.03,zf-.3,zf-.56,.5,.26,zb+.3,zb+.12,zb+.03,zb+.02,zb]:[zf,zf-.008,zf-.018,zf-.030,zf-.05,zf-.09,zf-.13,zf-.19,zf-.25,zf-.31,zf-.37,zf-.43,zf-.49,zf-.56,zf-.66,.62,.52,.46,.41,.36,.30,.24,.05,-.4,-.9,-1.35,zb+.30,zb+.24,zb+.19,zb+.14,zb+.10,zb+.07,zb+.045,zb+.030,zb+.018,zb+.008,zb]
 const n=k.t.length;k.on('plate',hex).loft(zs.map(sec),{closed:false,flip:true});const was=k.m,b=k.on('paint',band)&&k.m;for(const q of k.t.slice(n)){const m=q.p.reduce((o,p)=>o+p[1]-Y(p[2]),0)/3;if(m>.034&&m<.1235)q.m=b}k.m=was
 if(!f)k.on('black').loft([[.004,-.004],[.012,.004],[.012,.012],[.006,.016]].map(([o,h])=>{const A=zs.filter(z=>z<=zf-.018&&z>=zb+.018),P=A.map(z=>[W(z)+o,Y(z)+h,z]);return [...P,...P.map(([x,y,z])=>[-x,y,z]).reverse()]}),{closed:false,flip:true})
 return {top:z=>Y(z)+H(z)+.024,x:(z,y)=>{const L=half(z),h=y-Y(z);for(let i=1;i<L.length;i++)if(L[i][1]-Y(z)>=h)return lerp(L[i-1][0],L[i][0],(y-L[i-1][1])/(L[i][1]-L[i-1][1]||1));return 0},Y}
}
/** The same box with a tall lid of its own, driven by its rear wheels. */
export default {fifth:[0,.36,1.62],...t3,id:'30',name:'T3 High-Top',R:.325,colours:{paint:0xd2d0bc,cloth:0xa8906a,soft:0x34322f,hard:0x3b3937,liner:0xc4b48c,clad:0x44464a,carpet:0x46301f,rim:0x8d8a80,inpaint:0xc3bea1,pan:0x7c6f50},
 fit:.05,lines:[[1.118,.008,.03],[.662,.008,.03],[1.352,.004,.03]],tone:[[0,.662,'paint',0x94846d,-9,1.712],[.662,1.118,'paint',0xbaac8a,-9,1.712]],side:[[[.690,1.365,.065],[.690,1.762,.065],[-.262,1.762,.065],[-.262,1.365,.065]]],
 doors:[{a:1.720,a1:1.712,b:.845,b1:.845,b2:.845,sill:.45,hy:1.198,r:.05,win:[[[1.620,1.345,.03],[.930,1.345,.05],[.925,1.752,.06],[1.432,1.752,.05]]],bars:[[1.425,1.405]]}],filler:{z:.56,y:.93,w:.13,h:.13,r:.02},
 wheel:{tread:'road',rim:'holes',holes:10,hr:.076,hc:.752,stuff:'rim',hub:'cap',capStuff:'alloy',dish:.30},
 under:{...t3under,awd:0,front:{kind:'sla',ix:.30,sub:1,drive:0},engine:{...t3under.engine,type:'I',n:4,diesel:1,cover:'black',air:'box',at:[0,.47,-1.52]}},
 in:t3in({cardHex:0x7e6340,door:{stuff:'vinyl',hex:0x8a6c44},floor:'carpet',seat:{stuff:'cloth',hex:0xa98f68,side:'vinyl',sideHex:0x93794f,seam:0xcbb58c,fold:0x7a6240,pipes:1,w:.54,back:.68},
  dash:{h:.28,topHex:0x3a3836,stuff:'hard',hex:0x3d3b38,cluster:{w:.44,h:.150,hood:.03,out:.04,kind:'mod',max:160,rev:6,r:.054},vents:[[-.72,.02,.06,.05],[.64,.045,.10,.036]],list:[{t:'radio',x:.0,y:-.040,w:.19,h:.050},{t:'switches',x:.18,y:-.040,w:.12,h:.030,n:3},{t:'heater',x:.0,y:-.105,w:.20,h:.045}],shelf:1}}),
 within(k,s,r){berth(k,s,r,{wood:0x9a7a50,cloth:0xa98f68,top:0xd8cfb8});if(k.far)return
  // The well in the dash with its pens and a rule.
  const y=r.dy+.012,z=r.dz+.10;k.on('inblack').panel(rect(-.34,z-.055,-.10,z+.075,.012,3),[],(x,q)=>[x,y+.010,q],{flip:true,r:.002,deep:.004});for(const [i,h] of [0x3f6ea8,0xc87a2c,0xd8d2c0].entries())k.on('plate',h).rod([-.31+i*.03,y+.018,z-.03+i*.03],[-.16+i*.02,y+.018,z+.01+i*.022],.006,7);k.on('hard',0x53504c).bead(rect(-.34,z-.055,-.10,z+.075,.012,3),(x,q)=>[x,y+.008,q],[[-.002,0],[0,.012],[.010,.012],[.014,0]],{flip:true})},
 body(k,s){
  const f=k.far,M=t3face(k,s,{bumper:'steel',ring:'black',plate:1});t3back(k,s,M,'T3 HIGH-TOP');t3side(k,s,{rail:1.092,rz:[-.375,-1.93],hy:1.205,cup:1});s.sideBars=[[.214,1.365,1.762]]
  const WHITE=0xe3dcc8,H=lid(k,s,{zf:1.505,zb:-1.985,hex:WHITE,band:0xae8f5f}),m=(z,y,o=0)=>[H.x(z,y)+o,y,z]
  // The long low window in the box, in its bright frame.
  k.both(()=>{const L=round([[.225,2.010,.055],[.205,2.158,.055],[-.485,2.158,.055],[-.500,2.010,.055]],0,f?1:6);k.on('dial',0x1d2427).panel(L,[],(z,y)=>m(z,y,.003),{flip:true,r:0,deep:0});if(f)return;k.on('seal').bead(L,(z,y)=>m(z,y),[[-.020,-.002],[-.018,.009],[-.010,.011]],{flip:true});k.on('silver').bead(L,(z,y)=>m(z,y),[[-.011,.006],[-.009,.013],[.001,.013],[.005,.003]],{flip:true});const p=m(-.145,2.012,.004),q=m(-.145,2.156,.004);k.rod(p,q,.0065,6)})
  // On top: the vent's white shell, the dark hatch, the bright rail over the tail.
  {const Y=z=>H.top(z),z0=-.42,z1=-.98,n=f?4:12,w=.265;k.on('black').box(.50,.030,.52,[0,Y(-.7)-.002,-.70],.006);k.on('plate',0xe9e8e2).loft(Array.from({length:n+1},(_,i)=>{const t=i/n,z=lerp(z0,z1,t),h=.022+.108*Math.sin(Math.PI*Math.min(1,t*.86+.06))**.75*(t>.97?.86:1),b=Y(-.7)+.006;return [[w,b],[w,b+h*.45],[w-.022,b+h*.82],[w-.07,b+h*.97],[w*.4,b+h],[-w*.4,b+h],[-w+.07,b+h*.97],[-w+.022,b+h*.82],[-w,b+h*.45],[-w,b]].map(([x,y])=>[x,y,z])}),{caps:true,flip:true})
   const zh=.62;k.on('trim').box(.50,.030,.44,[0,Y(zh)-.004,zh],.008,[.02,0,0]);k.on('grille').box(.46,.026,.40,[0,Y(zh)+.020,zh],.012,[.02,0,0]);if(!f){k.on('trim').box(.40,.008,.34,[0,Y(zh)+.036,zh],.004,[.02,0,0])}
   const X=.60,h=Y(-1.2)+.085,R=(y,r)=>k.tube(round([[X,-.80],[X,-1.80],[-X,-1.80],[-X,-.80]],.08,f?1:5).slice(0).map(([x,z])=>[x,y,z]),r,f?5:9,{closed:false});k.on('alloy');const L=bend([[X,h,-.80],[X,h,-1.80],[-X,h,-1.80],[-X,h,-.80]],.07);k.tube(L,.0125,f?5:9);for(const x of [-X,X])for(const z of f?[-1.75]:[-.82,-1.30,-1.74])k.rod([x,H.top(z)-.05,z],[x,h,z],.0095,f?5:7);if(!f)for(const x of [-.24,.24])k.rod([x,H.top(-1.78)-.06,-1.80],[x,h,-1.80],.0095,7)}
  // The ladder leans on the flank and hooks over the box.
  k.other(()=>{const P=y=>s.skin(...s.at(-1.40,Math.min(y,1.80)))[0]+.062,za=-1.575,zw=.32;K.ladder(k,[[P(1.02)+.02,1.00,za],[P(1.4)+.006,1.40,za],[P(1.78)+.010,1.84,za],[H.x(-1.4,1.99)+.070,2.04,za],[H.x(-1.4,2.10)+.040,2.150,za],[H.x(-1.4,2.12)-.025,2.165,za]],zw,[0,0,1],{r:.0165,stuff:'iron'});if(!f){k.on('iron');for(const y of [1.10,1.70])for(const z of [za,za+zw])k.rod([P(y)-.066,y,z],[P(y)+.012,y,z],.010,7)}})
  // Arches with a pressed rim, side lamps, big pale mirrors on short dark arms, pulls in hollows.
  K.flares(k,s,{stuff:'paint',hex:0xab9b7d,prof:[[0,-.03],[-.002,.014],[.006,.021],[.040,.021],[.054,.012],[.062,-.004]]});K.side(k,s,1.845,.940,()=>{k.on('black').box(.100,.056,.006,[0,0,.000],.006);k.on('amber').box(.088,.044,.013,[0,0,.003],.006)});if(!f)k.both(()=>{const c=()=>cupped(k,s,.985,1.198);k.bone('doorL',c)})
  k.both(()=>{const p=s.skin(...s.at(1.43,1.27));k.bone('doorL',()=>{k.on('black').box(.024,.100,.062,[p[0]+.008,1.245,1.43],.008);if(!f)k.tube(bend([[p[0]+.012,1.262,1.43],[p[0]+.085,1.268,1.435],[p[0]+.118,1.330,1.440],[p[0]+.120,1.400,1.440]],.04),.0095,8);k.on('silver').box(.165,.215,.062,[p[0]+.128,1.420,1.442],.026,[0,-.10,0]);k.on('mirror').box(.140,.188,.004,[p[0]+.131,1.420,1.410],.001,[0,-.10,0])})})
  if(!f){const W=K.wall(M.nose,.55);k.on('rust');for(const [x,y,w] of [[-.42,.424,.22],[.36,.590,.16],[.08,.430,.12],[-.66,.586,.10]]){const p=K.raised(W,.1215)(x,y);k.box(w,.006,.003,[p[0],y,p[2]],.001)}K.sheet(k,M.nose,[[-.22,.612],[.24,.612],[.24,.632],[-.22,.632]],'rust',{o:.003,deep:.002})}
  K.flaps(k,s,[0,1],{y0:.18,y1:.46});K.fit(k,s,{panes:{chrome:'alloy'},wipers:{x:[.62,-.08],len:.54},mirror:null,handles:null})
 }}
