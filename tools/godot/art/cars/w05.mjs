import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** The big short-nosed van; 40 and 45 stand on it too. */
export const van={brand:'Braddock',wb:3.17,hw:.985,R:.365,tw:.225,rr:.205,track:.83,
 nose:2.249,rear:[[.4,-2.62],[1.447,-2.62],[2.065,-2.56]],sill:.42,lowF:.50,lowB:.44,
 edge:[[2.216,1.109],[1.82,1.25],[1.369,1.344],[.747,1.352],[-2.6,1.338]],rail:[[1.097,1.995],[.434,2.04],[-1.2,2.05],[-2.5,2.03]],
 sec:[[.42,.05],[.60,.015],[.85,0],[1.02,.006],[1.18,.022]],roll:[.06,.05,.010,.014],
 A:[[1.53,1.302],[1.165,1.988]],C:null,cr:.12,tr:.09,bow:.05,sb:.10,lip:.06,lipY:.05,tf:.06,tb:.02,tum:.135,post:.06,postU:.06,ledge:.004,
 archF:[.45,.27,.85,.26],archB:[.45,.27,.85,.26],zf:1.4,
 doors:[{a:1.425,a1:1.465,b:.41,sill:.46,hy:1.24}],drip:'paint',cowl:9,lines:[[1.145,.009,.07],[.665,.006,.045,1]],bulge:[{w:.13,h:.020,flat:.35},{w:.13,h:.020,flat:.35}],hl:[[.66,.012,.10],[.28,.006,.06,{ridge:1}]]}
export const vanunder={kind:'ladder',rail:.43,rh:.12,mid:.47,over:[.60,.60],engine:{type:'V',n:8,air:'round',cover:'orange',coverHex:0xb0501c,y:.60},box:{auto:1,L:.56},front:{kind:'sla',drive:0,ix:.30,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.66},pipe:{x:.24,cat:.75,muffler:-.35,tail:[.62,.42,-2.52],two:0},pan:'inpaint'}
export const vanin={sz:0.608,auto:1,back:.05,tunnel:[.20,.06],mid0:1}
export default {...van,id:'05',name:'Nomad 250',colours:{paint:0xd9cda6,paint2:0x8b6039,cloth:0xb59c74,soft:0x4a3c30,hard:0x5b4636,liner:0xcdbd98,carpet:0x4f4034,rim:0x8c7446},
 tone:[[0,.965,'paint2',undefined,-9,1.93]],bands:1,
 side:[[[.173,1.427,.04],[.186,1.888,.05],[-.861,1.888,.05],[-.865,1.424,.04]]],
 mouth:[rect(-.80,.925,.80,1.105,.03,3)],tonedNose:1,
 wheel:{tread:'at',rim:'holes',holes:10,hr:.046,stuff:'rim',hub:'lock',dish:.34},spare:{at:[-.46,1.13,-2.83]},
 under:{...vanunder,engine:{...vanunder.engine},pipe:{...vanunder.pipe,two:0},tank:[{at:[-.20,.44,-.45],size:[.30,.20,.85],stuff:'steel',hex:0x8d9aa2},{at:[.20,.44,-.62],size:[.26,.18,.60],stuff:'rust',hex:0x7d5a44}],more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.46,-2.18],[0,-1,0])}},
 in:{dog:[.22,.465,.67,1.54],sz:.62,auto:1,back:-2.45,fl:.52,hump:.14,deckZ:.13,deckY:.69,tunnel:[.19,.10],card:'vinyl',cardHex:0x9a7a54,liner:'liner',pillar:'liner',door:{stuff:'cloth',hex:0xb59c74},curtain:1,
  seat:{stuff:'cloth',hex:0xb09870,side:'leather',sideHex:0x9a7248,pipes:1,fold:0x7f6a4a,w:.56,back:.68},
  dash:{h:.36,topHex:0x5a4333,stuff:'inwood',hex:0x5d4230,cluster:{w:.46,h:.17,hood:.012,out:.0,kind:'twin',stuff:'inblack',rim:'inwood',rimHex:0x6b4c36,max:160},vents:[[-.72,.04,.08,.07],[-.14,.03,.055,.13],[.74,.05,.12,.055]],list:[{t:'switches',x:-.075,y:.09,w:.07,h:.03,n:2},{t:'radio',x:.055,y:.075,w:.19,h:.06},{t:'deck',x:.055,y:.005,w:.19,h:.055},{t:'heater',x:.055,y:-.065,w:.19,h:.055},{t:'switches',x:-.06,y:-.07,w:.10,h:.03,n:3}],glove:[.22,-.14,.80,.0]},
  wheel:{kind:'pad',hub:'pad',r:.205,t:.013},mid:{box:0,gear:{kind:'column'},transfer:null,brake:0}},
 within(k,s,r){ // the engine's cover between the seats, a map on it, curtains, the bed and cupboards behind
  k.on('hard',0x6b5038).box(.44,.44,.86,[0,r.fl+.24,1.10],.05);k.box(.40,.05,.50,[0,r.fl+.475,1.05],.02);k.at([.03,r.fl+.503,1.06],[0,.35,0],()=>K.chart(k,.30,.30))
  k.both(()=>{k.on('canvas',0xb59c74).loft(Array.from({length:9},(_,i)=>{const z=1.40+.018*(i%2),x=.79-.0*i;return [[x-.02*(i%2)-.035,1.905,1.045+i*.012],[x-.02*(i%2)-.02,1.80,1.16+i*.012],[x-.02*(i%2)+.02,1.45,1.34+i*.010],[x-.02*(i%2)+.04,1.22,1.44+i*.012]]}),{closed:false,flip:false})});k.on('inchrome').rod([-.79,1.908,1.09],[.79,1.908,1.09],.006,8)
  k.on('inwood',0x9a7347).box(.46,.80,1.15,[-.62,r.deckY+.40,-.45],.012);k.on('hard2',0xc7bfae).box(.48,.035,1.17,[-.62,r.deckY+.82,-.45],.008);k.on('steel');k.lathe([[.12,.002],[.13,.006],[.13,0]],20,[-.62,r.deckY+.838,-.70]);k.on('inblack');for(const z of [-.12,-.36])k.lathe([[.07,0],[.07,.012],[.05,.014],[0,.014]],16,[-.62,r.deckY+.838,z]);for(const z of [-.85,-.45,-.08])k.box(.006,.60,.34,[-.387,r.deckY+.38,z],.004)
  k.on('inwood',0x8a6540).box(1.12,.40,1.0,[0,r.deckY+.20,-1.90],.012);k.on('cloth',0x8d7650).box(1.62,.14,1.02,[0,r.deckY+.49,-1.90],.045);k.on('cloth',0xcab78e).box(1.50,.05,.60,[0,r.deckY+.57,-1.75],.02);k.on('liner',0xe6dcc2).box(.55,.12,.34,[-.36,r.deckY+.60,-2.22],.05);k.box(.55,.12,.34,[.36,r.deckY+.60,-2.22],.05)},
 body(k,s){
  const M=K.front(k,s);K.sheet(k,M.nose,[[-.795,.928,.03],[.795,.928,.03],[.795,1.10,.03],[-.795,1.10,.03]],'trim',{o:-.020});K.grille(k,s,M,{x0:-.50,x1:.50,y0:.935,y1:1.095,n:6,t:.013,d:.010,stuff:'grille',badge:.055,bo:.026});K.bezel(k,M.nose,[[-.80,.924,.035],[.80,.924,.035],[.80,1.106,.035],[-.80,1.106,.035]],'black',{w:.010,h:.010});K.lamp(k,M,{kind:'box',x:.645,y:1.015,w:.190,h:.140,o:-.002,ring:'chrome',bez:.014,cr:.02});K.lens(k,M.nose,[[.555,.838],[.735,.838],[.735,.902],[.555,.902]],'amber',{o:.006,rib:.02,frame:'black'})
  for(const [x0,x1] of [[-.40,-.03],[.03,.40]])for(const y of [.842,.892])K.sheet(k,M.nose,[[x0,y-.014],[x1,y-.014],[x1,y+.014],[x0,y+.014]],'black',{o:.0015,r:.005})
  K.sweep(k,M.nose,1.0,[[0,.758],[.085,.758],[.108,.742],[.114,.700],[.100,.685],[.098,.615],[.108,.600],[.102,.560],[.075,.545],[0,.545]],'trim',{y:.80});K.side(k,s,2.0,1.085,()=>{k.on('black').box(.150,.078,.006,[0,0,0],.006);k.on('amber').box(.134,.062,.012,[0,0,.003],.005)});K.side(k,s,1.77,1.08,()=>{k.on('chrome').box(.215,.046,.006,[0,0,.002],.006);k.on('black').box(.196,.028,.004,[0,0,.005],.003)});K.hoodslots(k,s,1.60,.10,.40,9,{len:.05,w:.012})
  // Two leaves behind, a ladder on one, the spare on the other.
  K.barn(k,s,{y0:.62,y1:1.90,win:{y0:1.30,y1:1.80}});const T=M.tail;K.rearlamp(k,M,.865,.965,[[.98,1.14,'red'],[.90,.975,'amber'],[.83,.895,'clear']],{rib:.03});K.sweep(k,T,1.10,K.lip(.46,.60,.12),'trim',{y:.62});K.plate(k,s,[.0,.80,s.dish(0,.80)-.008],Math.PI)
  K.ladder(k,[[.50,.80,-2.78],[.50,1.98,-2.76],[.50,2.36,-2.60]],.34,[1,0,0],{bone:'hatch',r:.013});k.on('iron').box(.10,.30,.10,[-.46,1.13,-2.68],.01)
  {const X=y=>-s.skin(...s.at(-2.1,y))[0];K.ladder(k,[[X(1.30)-.01,1.30,-2.40],[X(1.40)-.07,1.40,-2.40],[X(1.95)-.07,1.98,-2.40],[X(1.95)-.05,2.22,-2.40],[X(1.95)+.10,2.30,-2.40]],.38,[0,0,1],{r:.013,rung:.22})}
  K.decal(k,s,[[-.10,.735],[-.74,1.165],[-2.50,1.165],[-2.50,.735]],'paint',{hex:0xa8774a});K.decal(k,s,[[-.90,.99],[-1.22,1.150],[-1.34,1.150],[-1.02,.99]],'paint',{hex:0xc49a68,o:.0024});for(const y of [.965,.715])K.seam(k,s,Array.from({length:12},(_,i)=>[lerp(1.02,-1.02,i/11),y]),{w:.003});K.slide(k,s,-.75,-1.80,1.25);k.other(()=>{k.on('black');for(const z of [.40,-.95]){const L=Array.from({length:8},(_,i)=>{const y=lerp(.47,1.88,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]});k.tube(L,.003,4)}k.at(s.skin(...s.at(.28,1.03)),[0,Q,0],()=>{k.on('black').box(.15,.044,.006,[0,0,0],.002);k.box(.10,.03,.014,[0,0,.006],.004)})})
  k.both(()=>{k.on('seal');});s.sideBars=[[-.34,1.27,1.80]];K.fit(k,s,{mirror:{kind:'square',w:.25,h:.20,out:.20,y:1.50,z:1.18},handles:{kind:'bar'}});K.flares(k,s,{stuff:'paint2',prof:[[0,-.02],[-.002,.012],[.006,.018],[.030,.016],[.045,.004],[.05,-.004]]})
  // The tall roof and all it carries.
  const H=K.hightop(k,s,{zf:1.12,zb:-2.52,h:.46,front:.80,band:'paint',bandHex:0x9a6a44,step:.10,tum:.12}),Y=z=>H.top(z)+.004
  k.both(()=>{k.on('trim').panel(rect(-.80,2.18,-.30,2.31,.05,4),[],(z,y)=>[H.x(z,y)+.004,y,z],{deep:.01,r:.004,flip:true});k.on('dial',0x1a2226).panel(rect(-.77,2.205,-.33,2.285,.04,4),[],(z,y)=>[H.x(z,y)+.0065,y,z],{deep:0,r:0,flip:true})})
  K.solar(k,[-.30,Y(-.35),-.35],.52,.86);K.solar(k,[.30,Y(-.35),-.35],.52,.86);K.vent(k,[0,Y(-1.45),-1.45],.42);K.vent(k,[.02,Y(-1.95)-.004,-1.98],.36,{stuff:'black',h:.05});k.on('trim');k.both(()=>k.tube(bend3([[.62,Y(-1.1)-.02,-1.10],[.62,Y(-1.1)+.05,-1.14],[.62,Y(-2.2)+.05,-2.30],[.62,Y(-2.3)-.02,-2.34]]),.011,7))
  K.awning(k,[-.965,2.215,.62],[-.965,2.215,-2.05],{r:.062,stuff:'plate',hex:0xe4ddc8})
 }}
const Q=Math.PI/2,bend3=p=>K.bend(p,.05)
