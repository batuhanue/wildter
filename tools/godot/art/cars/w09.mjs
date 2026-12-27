import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K
export default {
 id:'09',brand:'Kuroda',name:'Summit Dual',wb:2.85,hw:.845,R:.385,tw:.250,rr:.195,track:.735,colours:{paint:0x474c55,cloth:0x6d6f74,soft:0x3e4044,hard:0x3a3c40,liner:0x9c9b97,rim:0x5c4c3c,paint2:0x3b3e43,hard2:0x4b4e50},
 nose:2.14,rear:[[.5,-2.5],[1.2,-2.5]],sill:.50,lowF:.62,lowB:.62,cab:[-.98],deck:'bed',
 edge:[[2.12,1.05],[1.5,1.139],[.684,1.228],[-.005,1.244],[-.921,1.257],[-2.45,1.269]],rail:[[.28,1.775],[-.241,1.796],[-.955,1.765]],
 sec:[[.50,.035],[.66,.008],[.88,0],[1.0,.004],[1.15,.022]],roll:[.05,.045,.010,.014],lines:[[1.175,.010,.07],[.815,-.007,.045]],bulge:[{w:.13,h:.034,flat:.30},{w:.13,h:.034,flat:.30}],hl:[[.52,.014,.10,{ridge:1}]],
 A:[[.72,1.216],[.23,1.77]],C:[[-.9,1.269],[-.845,1.758]],cr:.12,tr:.04,bow:.05,sb:.06,cb:.02,lip:.07,lipY:.05,tf:.04,tb:.0,tum:.115,
 archF:[.50,.27,.955,.30],archB:[.50,.27,.95,.30],
 doors:[{a:.905,a1:.83,b:-.105,b1:-.115,b2:-.155,sill:.565,hy:1.125,hz:.10},{a:-.105,a1:-.115,a2:-.155,b:-.80,b1:-.83,b2:-.775,sill:.565,hy:1.125,hz:.125}],side:[],
 dome:.028,edgeH:.028,rib:(x,v)=>-.006*[-.44,-.15,.15,.44].reduce((a,c)=>a+Math.exp(-(((x-c)/.018)**2)),0),ribs:[-.44,-.15,.15,.44].flatMap(c=>[c-.035,c-.018,c,c+.018,c+.035]),crown:.025,swell:(x,z)=>.012*K.smooth(.42,.36,Math.abs(x)),cm:.07,mouth:[rect(-.72,.80,.72,.985,.012,1)],
 wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.34},
 under:{kind:'ladder',transfer:1,rail:.40,engine:{n:4,cover:'alloy',air:'round'},front:{kind:'sla',drive:'4',spring:'coil',ix:.26},rear:{kind:'solid',spring:'leaf',leaf:.64},pipe:{x:.24,cat:.35,muffler:-.75,tail:[.52,.50,-2.36],two:1},tank:{at:[-.24,.40,-.55],size:[.26,.22,.85]},
  more(k,s,g){K.loose(k,{R:s.R-.03,tw:s.tw,rr:s.rr,...s.wheel},[0,.60,-2.02],[0,-1,0]);K.shield(k,[-.30,1.85,.30,1.45],.56,{stuff:'frame',holes:0})}},
 in:{sz:-0.14,back:-.90,rear:[{z:-.60,heads:[-.36,.36],w:1.25,tilt:.10,d:.44}],card:'hard',cardHex:0x404247,tunnel:[.15,.16],door:{stuff:'cloth',hex:0x5c5e63},
  seat:{stuff:'cloth',hex:0x707277,side:'leather',sideHex:0x55575c,pipes:3,seam:0x9a9ca0,fold:0x4b4d51,w:.54},
  dash:{h:.30,bow:.05,stuff:'hard',hex:0x393b3f,cluster:{w:.42,h:.15,hood:.035,out:.04,kind:'wide',max:180,r:.05},vents:[[-.68,.02,.09,.07],[.68,.04,.11,.055]],stack:{w:.25,x:.02,panel:'hard',hex:0x33353a,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.042},{t:'radio',h:.055},{t:'cubby',h:.045}]}},
  wheel:{kind:'t4',spokes:3,hub:'pad',r:.195,stuff:'soft'},mid:{w:.12,h:.17,gear:{boot:'soft',h:.21,x:.02},transfer:{x:-.055,h:.15},arm:'soft',armHex:0x4b4d53,brake:{kind:'dash'}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.42,x1:.42,y0:.808,y1:.977,n:4,t:.014,d:.024,stuff:'grille',frame:'silver',badge:.045,bo:.018});K.lamp(k,M,{kind:'box',x:.548,y:.900,w:.225,h:.135,o:-.014,ribs:7,ring:'black',yaw:.08});K.lens(k,M.nose,[[.675,.835],[.80,.845],[.80,.965],[.675,.965]],'amber',{o:.003,rib:.03});K.lens(k,M.nose,[[.44,.812],[.655,.812],[.655,.828],[.44,.828]],'black',{o:-.010,r:.002})
  K.sweep(k,M.nose,.98,[[0,.76],[.085,.76],[.11,.74],[.115,.66],[.105,.60],[.08,.56],[0,.56]],'steel',{y:.75});k.on('black').box(.70,.055,.03,[0,.625,s.nose+.102],.006);K.plate(k,s,[0,.70,s.nose+.118],0,0,.36,.09);for(const q of [1,-1]){const p=M.nose(.60*q,.69);k.on('amber').box(.16,.05,.014,[p[0],p[1],p[2]+.108],.005,[0,q*.12,0])}
  K.cabback(k,s,{y0:.75});const f=k.far,B=K.tub(k,s,{y:.72,lining:'hard2',cap:'trim',gate:{y0:.795,x0:-.662,x1:.662}}),{xi,y:by,zf,zb}=B
  // Ribbed liner along the walls, the tie rail on both sides.
  if(!f){k.on('hard2');for(let i=0;i<13;i++)k.box(.055,.50,.016,[lerp(-xi+.07,xi-.07,i/12),by+.27,zf-.006],.005);k.both(()=>{for(let i=0;i<14;i++){const z=lerp(zf-.09,zb+.09,i/13),lo=Math.abs(z+s.F)<.50?by+.34:by+.02;k.box(.014,s.edge(z)-.05-lo,.052,[xi-.006,(s.edge(z)-.05+lo)/2,z],.004)}
   k.on('black').tube([-1.10,-1.4,-1.75,-2.1,-2.40].map(z=>{const p=s.skin(...s.at(z,s.edge(z)-.030));return [p[0]+.016,s.edge(z)-.012,z]}),.0095,7);for(let i=0;i<7;i++){const z=-1.12-i*.213,p=s.skin(...s.at(z,s.edge(z)-.030));k.box(.022,.034,.020,[p[0]+.006,s.edge(z)-.020,z],.004)}})}
  // The gate: one pressed field, a rolled upper lip, the latch in its bowl.
  k.bone('hatch',()=>{const m=(x,y)=>[x,y,s.dish(x,y)-.004],R=(a,b,c,d,r,p)=>k.on('paint').bead(rect(a,b,c,d,r,f?1:3),m,p,{flip:true});R(-.585,.835,.585,1.115,.03,[[-.030,.001],[-.022,.007],[0,.009],[.010,-.002]]);if(!f){R(-.545,.880,.545,1.075,.02,[[-.006,-.003],[0,.003],[.006,-.003]]);k.on('paint').loft(Array.from({length:9},(_,i)=>{const x=lerp(-.655,.655,i/8),z=s.dish(x,1.26);return [[x,1.266,z-.002],[x,1.262,z-.014],[x,1.246,z-.016],[x,1.226,z-.003]]}),{closed:false,flip:true});
   K.sheet(k,M.tail,[[-.120,1.140],[.120,1.140],[.120,1.232],[-.120,1.232]],'black',{o:.004,r:.02});k.on('trim').box(.185,.040,.018,[0,1.196,s.dish(0,1.196)-.010],.007);k.on('hard2').box(.21,.012,.010,[0,1.150,s.dish(0,1.15)-.006],.003)}})
  k.on('paint').box(1.42,.235,.030,[0,.680,s.TAIL0-s.tr+.022],.006);k.on('black').box(1.30,.012,.014,[0,.789,s.TAIL0-s.tr+.012],.003)
  // Lamps round the corner: amber, clear, red, a small red one alone below.
  K.lens(k,T,[[.684,1.085],[.855,1.085],[.850,1.155,.03],[.684,1.165]],'amber',{o:.012,rib:.02,frame:'black'});K.lens(k,T,[[.684,1.022],[.858,1.022],[.856,1.080],[.684,1.080]],'clear',{o:.012,rib:.02,frame:'black'});K.lens(k,T,[[.684,.872],[.845,.880,.03],[.858,1.017],[.684,1.017]],'red',{o:.012,rib:.02,frame:'black'});K.lens(k,T,[[.690,.765],[.780,.770],[.780,.850],[.690,.850]],'red',{o:.010,rib:.03,frame:'black',r:.02})
  // Step bumper: high at both ends, dropped before the plate.
  const zr=s.TAIL0-s.tr,X=[-.90,-.885,-.84,-.76,-.40,-.36,-.29,-.25,0,.25,.29,.36,.40,.76,.84,.885,.90],hi=x=>lerp(.605,.735,K.smooth(.27,.385,Math.abs(x))),lo=x=>lerp(.518,.545,K.smooth(.27,.385,Math.abs(x))),out=x=>.175-.13*K.smooth(.76,.90,Math.abs(x))**1.6
  k.on('steel',0xa29d92).loft((f?X.filter((_,i)=>i%2===0):X).map(x=>{const o=zr-out(x),h=hi(x),l=lo(x);return [[x,h,zr+.03],[x,h,o+.012],[x,h-.010,o],[x,l+.045,o-.004],[x,l+.012,o+.016],[x,l,o+.045],[x,l,zr+.03]]}),{caps:true,flip:true})
  if(!f){k.both(()=>{k.on('black').box(.30,.006,.075,[.58,.7375,zr-.085],.002);for(let i=0;i<6;i++)k.on('trim').box(.28,.004,.004,[.58,.742,zr-.055-i*.012],.001);k.at([.64,.622,zr-.1785],[-Math.PI/2,0,0],()=>{k.on('black').lathe([[.030,-.002],[.029,.005],[.024,.007]],18);k.on('amber').lathe([[.024,.003],[.014,.009],[0,.010]],18)});k.on('iron').box(.05,.09,.22,[.52,.60,zr+.10],.008)});for(let i=0;i<4;i++)k.on('trim').box(.44,.004,.005,[0,.608,zr-.045-i*.028],.001)}
  k.on('black').box(.44,.13,.012,[0,.700,zr-.012],.004);K.plate(k,s,[0,.705,zr-.022],Math.PI,0,.37,.115)
  // Double jaws for a trailer.
  k.on('iron',0x6a665d).box(.09,.075,.14,[0,.485,zr-.05],.010);if(!f)k.both(()=>{k.box(.034,.105,.075,[.042,.485,zr-.150],.012);k.box(.030,.045,.060,[.075,.440,zr-.165],.010);k.on('steel').rod([.0,.485,zr-.155],[.070,.485,zr-.155],.011,9);k.on('iron',0x6a665d)})
  K.flares(k,s,{stuff:'paint2',prof:[[0,-.03],[-.002,.030],[.006,.046],[.040,.050],[.085,.034],[.108,.010],[.114,-.004]]});K.flaps(k,s,[0,1],{y0:.24,y1:.62,w:.30});K.strip(k,s,.86,-.86,[[0,.575],[.030,.570],[.036,.552],[.030,.532],[0,.528]],'trim')
  K.side(k,s,1.02,1.045,()=>{k.on('black').box(.062,.036,.008,[0,0,0],.005);k.on('amber').box(.052,.026,.014,[0,0,.004],.007)})
  // Guard over the back glass.
  k.on('iron',0x55585b);const g=(x,t)=>K.add(s.rearpane(x,t*s.rearpane.len),[0,0,-.05]);k.tube([g(-.655,.03),g(-.625,.50),g(-.585,.93),g(-.50,1.0),g(.50,1.0),g(.585,.93),g(.625,.50),g(.655,.03)],.016,k.far?5:8);k.tube([g(-.655,.05),g(.655,.05)],.013,k.far?5:8);k.on('black');for(const x of [-.33,0,.33])k.rod(g(x,.05),g(x*.95,1.0),.012,k.far?4:7)
  K.fit(k,s,{mirror:{kind:'square',w:.18,h:.13,out:.15},handles:{kind:'flap'}});k.on('black').tube([[-.62,s.rail(.1)+.0,.25],[-.68,2.18,.02]],.004,5)
 }}
