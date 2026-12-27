import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K
/** The long-legged expedition wagon with five doors: tent open on the roof, winch before the bar. */
export default {
 id:'41',brand:'Kuroda',name:'Troopy 70',wb:2.73,hw:.895,R:.415,tw:.275,rr:.212,track:.805,colours:{paint:0xb3a27c,cloth:0x9c8f76,soft:0x4a4640,hard:0x57524a,hard2:0x6a6358,liner:0x9a917e,carpet:0x3e3a34,inpaint:0xa89873,clad:0x2f3132},
 nose:2.003,rear:[[.5,-2.42],[1.225,-2.42],[1.971,-2.12]],sill:.60,lowF:.70,lowB:.70,
 edge:[[1.981,1.282],[1.491,1.31],[.685,1.329],[.086,1.305],[-2.4,1.225]],rail:[[.32,1.955],[-.375,1.977],[-1.375,1.968],[-2.102,1.945]],
 sec:[[.60,.030],[.76,.008],[.98,0],[1.14,.004],[1.27,.024]],roll:[.05,.045,.012,.018],
 A:[[.64,1.319],[.26,1.95]],C:null,cr:.12,tr:.06,bow:.04,sb:.05,lip:.05,lipY:.045,tf:.05,tb:.01,tum:.085,post:.055,postU:.05,drip:'paint',
 archF:[.53,.31,1.075,.34],archB:[.53,.31,1.060,.32],mouth:[rect(-.79,.905,.79,1.105,.012,1)],
 doors:[{a:.615,b:-.16,b2:-.13,sill:.66},{a:-.16,a2:-.13,b:-1.1,b2:-1.04,sill:.66,bars:[]}],side:[[[-1.174,1.312,.03],[-1.092,1.891,.04],[-2.009,1.874,.04],[-2.181,1.275,.03]]],
 dome:.03,edgeH:.03,crown:.020,swell:(x,z)=>.020*K.smooth(.58,.50,Math.abs(x))*K.smooth(2.12,1.8,z),cowl:8,
 wheel:{tread:'mud',rim:'steel',stuff:'black',hub:'lock',dish:.34,n:6,lugN:6,pcd:.070},spare:{at:[-.34,1.12,-2.60],out:[0,0,-1]},
 under:{kind:'ladder',transfer:1,rail:.43,engine:{n:6,cover:'cover',air:'round',airR:.12,diesel:1},box:{auto:0,L:.52},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'leaf',leaf:.72},pipe:{x:-.26,cat:.35,muffler:-.62,tail:[-.52,.56,-2.34],two:1},tank:[{at:[.27,.50,-.55],size:[.30,.20,.92],stuff:'frame'},{at:[0,.56,-1.94],size:[.66,.20,.40]}],
  more(k,s,g){K.shield(k,[-.44,.12,.44,-.16],g.mid-.10,{holes:4,stuff:'frame'});K.shield(k,[-.32,1.98,.32,1.62],.62,{stuff:'frame',holes:4});K.shield(k,[.12,-.06,.42,-1.04],.392,{stuff:'steel',holes:4})}},
 in:{sz:-0.19,rear:[{z:-.90,heads:[-.42,.42]}],card:'hard2',cardHex:0x857a63,cloth:'leather',tunnel:[.16,.15],pillar:'liner',door:{mod:1,trim:'hard2',stuff:'cloth',hex:0x8f836b,arm:'hard2',armHex:0x6e6554},
  seat:{stuff:'cloth',hex:0xa2957a,side:'leather',sideHex:0x94876d,seam:0xc8bb9d,fold:0x6c614c,pipes:1,w:.54,back:.65},
  dash:{h:.34,topHex:0x5a544a,stuff:'hard',hex:0x5f584d,cluster:{w:.40,h:.150,hood:.045,out:.05,kind:'mod',max:200,rev:5,ring:'inchrome',r:.054},vents:[[-.68,.035,.07,.07],[-.105,.070,.066,.066],[.72,.05,.07,.07]],grab:1,
   stack:{w:.29,x:.07,y:.150,panel:'hard',hex:0x36342f,gap:.007,list:[{t:'switches',h:.030,n:4,lit:[1]},{t:'screen',h:.125,sw:.80},{t:'heater',h:.052,dials:1},{t:'switches',h:.034,n:6,lit:[0,3]}]}},
  wheel:{kind:'x4',hub:'pad',r:.195,t:.0155,badge:.028,grips:1,trim:'inwood'},mid:{w:.16,h:.21,gear:{ribs:5,x:-.01,h:.24,s:1.2},transfer:{x:.065,h:.17},arm:'leather',armHex:0x4b4a47,cups:0,brake:{x:.065}}},
 within(k,s,r){const f=k.far,z=s.A[0][0]-.32,y=s.edge(z)+.012,X=.0
  k.on('black').lathe([[.044,0],[.044,.014],[.034,.020],[0,.022]],f?10:20,[X,y,z]);k.on('dial',0x1a2a3a).lathe([[.028,.018],[.040,.032],[.042,.050],[.032,.072],[.016,.082],[0,.084]],f?10:20,[X,y,z]);if(!f)k.on('plate').lathe([[.0425,.044],[.0432,.049],[.0425,.054]],24,[X,y,z]);if(f)return
  // A third lever, the box of switches for lockers and lamps, keys with a red tag.
  const gy=r.sticks?.gear?.[1]??r.fl+.35;k.on('soft');for(let i=0;i<4;i++)k.box(.085-i*.015,.018,.085-i*.015,[-.095,gy+.005+i*.015,r.dz-.24],.008);k.on('inchrome').rod([-.095,gy+.06,r.dz-.24],[-.095,gy+.135,r.dz-.25],.0065,7);k.on('black').lathe([[0,-.018],[.015,-.010],[.020,.006],[.014,.020],[0,.023]],12,[-.095,gy+.145,r.dz-.25])
  k.on('hard',0x38352f).box(.15,.028,.13,[-.01,gy+.012,r.sz+.10],.008);k.on('inblack');for(const [x,q] of [[-.05,0],[-.01,0],[.03,0],[-.03,.05],[.01,.05]])k.lathe([[.012,0],[.011,.016],[0,.018]],12,[x,gy+.026,r.sz+.075+q]);k.on('red').box(.012,.006,.012,[.045,gy+.030,r.sz+.13],.002)
  k.on('red').box(.018,.045,.006,[r.wc[0]-.155,r.wc[1]-.12,r.wc[2]+.085],.002,[0,0,.08])},
 body(k,s){const f=k.far
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.44,x1:.44,y0:.912,y1:1.098,n:4,t:.016,badge:.055,by:1.005,d:.026,stuff:'grille',frame:'black',bo:.020});K.lamp(k,M,{kind:'box',x:.590,y:1.006,w:.25,h:.165,o:-.014,ribs:7,ring:'black',yaw:.10});K.lens(k,M.nose,[[.725,.918],[.835,.918],[.835,1.092],[.725,1.092]],'amber',{o:.004,rib:.03})
  K.bull(k,s,{y0:.64,y1:.90,out:.17,w:.86,reach:1.0,hoop:1.20,hw:.38,tubes:2,back:.36,wing:1});K.winch(k,[0,.905,s.nose+.055]);K.lamps(k,[[-.23,1.055,s.nose+.150],[.23,1.055,s.nose+.150]],{r:.098,ring:'chrome'});K.plate(k,s,[0,.674,s.nose+.176]);k.both(()=>{const p=[.66,.80,s.nose+.10];k.on('black').box(.12,.07,.03,p,.008);k.on('lamp').box(.095,.045,.010,[p[0],p[1],p[2]+.018],.005)})
  k.bone('hood',()=>{const z=1.36;k.on('paint').loft([[.16,0],[.14,.034],[.05,.050],[-.12,.042],[-.24,0]].map(([dz,h])=>[-.32,-.28,0,.28,.32].map((x,i)=>[x*(h?1:1.02),s.hoodY(x,z+dz)+(i===0||i===4?-.004:h),z+dz])),{closed:false,flip:false});k.on('black').box(.50,.028,.02,[0,s.hoodY(0,z)+.028,z+.150],.004)})
  K.snorkel(k,s,{side:-1});K.side(k,s,1.10,1.02,()=>k.on('amber').box(.075,.035,.012,[0,0,.002],.004))
  // Two doors behind, the wheel on the wider one.
  K.barn(k,s,{y0:.72,y1:1.90,x:.10,win:{y0:1.36,y1:1.82}});K.rearlamp(k,M,.755,.865,[[1.02,1.16,'red'],[.945,1.012,'amber'],[.885,.938,'clear']],{rib:.03,frame:'black'});K.sweep(k,T,1.08,K.lip(.58,.72,.13,.015),'trim',{y:.82});K.hitch(k,-2.60,.56);k.on('iron').box(.12,.24,.12,[-.34,1.12,-2.47],.012);K.plate(k,s,[.40,.90,s.dish(.4,.9)-.008],Math.PI,0,.34);k.bone('hatch',()=>{K.script(k,s,'TROOPY 70',.62,1.18,.030,'black')});k.both(()=>{k.on('red',0xa02a20).tube(bend([[.55,.62,-2.52],[.55,.62,-2.61],[.55,.56,-2.61],[.55,.56,-2.52]],.02),.011,f?4:8)})
  K.flares(k,s,{prof:[[0,-.03],[-.004,.062],[.008,.082],[.046,.078],[.086,.038],[.094,-.004]],bolts:3,stuff:'clad'});K.steps(k,s,{y:.54,out:.08,r:.032});K.flaps(k,s,[0,1],{y0:.42,y1:.72});K.strip(k,s,.72,-.80,[[0,.94],[.014,.936],[.014,.900],[0,.896]],'clad',0x8f8262);K.sideword(k,s,'KURODA',.93,1.12,.030,'black')
  s.sideBars=[[-1.70,1.315,1.870]];K.fit(k,s,{mirror:{kind:'arm',stuff:'trim',w:.17,h:.23,out:.17,arm:'trim'},handles:{kind:'flap'}})
  // The platform of slats, the tent, the awning in its long roll, a lamp bar.
  const Y=K.rack(k,s,{a:.16,b:-2.24,w:.70,h:0,n:13,feet:4});k.on('trim');k.both(()=>k.box(.05,.055,2.42,[.70,Y+.005,-1.04],.010));for(const z of [.17,-2.25])k.box(1.45,.055,.05,[0,Y+.005,z],.010);K.awning(k,[.84,Y+.035,.10],[.84,Y+.035,-2.20],{r:.058,hex:0x4a4c4b,stuff:'cover'});K.rooftent(k,s,{y:Y+.030,z:-.98,w:.72,l:.66,h:.98})
 }}
