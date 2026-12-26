import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** The big short-nosed van; 40 and 45 stand on it too. */
export const van={brand:'Braddock',wb:3.17,hw:.985,R:.365,tw:.225,rr:.205,track:.83,
 nose:2.36,rear:[[.4,-2.62],[1.3,-2.62],[2.0,-2.56]],sill:.42,lowF:.50,lowB:.44,
 edge:[[2.32,1.08],[1.9,1.13],[1.5,1.17],[.8,1.18],[-2.6,1.18]],rail:[[1.0,1.93],[.4,1.975],[-1.2,1.985],[-2.5,1.965]],
 sec:[[.42,.05],[.60,.015],[.85,0],[1.02,.006],[1.18,.022]],roll:[.06,.05,.010,.014],
 A:[[1.68,1.15],[1.06,1.92]],C:null,cr:.12,tr:.09,bow:.05,sb:.10,lip:.06,lipY:.05,tf:.06,tb:.02,tum:.135,post:.06,postU:.06,ledge:.004,
 archF:[.45,.27,.85,.26],archB:[.45,.27,.85,.26],zf:1.4,
 doors:[{a:1.42,a1:1.46,b:.42,sill:.46,hy:1.03}],drip:'paint',cowl:9}
export const vanunder={kind:'ladder',rail:.43,rh:.12,mid:.47,over:[.60,.60],engine:{type:'V',n:8,air:'round',cover:'orange',coverHex:0xb0501c,y:.60},box:{auto:1,L:.56},front:{kind:'sla',drive:0,ix:.30,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.66},pipe:{x:.24,cat:.75,muffler:-.35,tail:[.62,.42,-2.52],two:0},pan:'inpaint'}
export const vanin={sz:.72,auto:1,back:.05,tunnel:[.20,.06],mid0:1}
export default {...van,id:'05',name:'Nomad 250',colours:{paint:0xd9cda6,paint2:0x8b6039,cloth:0xb59c74,soft:0x4a3c30,hard:0x5b4636,liner:0xcdbd98,carpet:0x4f4034,rim:0x8c7446},
 tone:[[0,.80,'paint2'],[.80,.815,'paint',0xb98d58]],bands:1,
 side:[[[.18,1.27,.04],[.18,1.80,.05],[-.86,1.80,.05],[-.86,1.27,.04]]],
 mouth:[rect(-.76,.80,.76,1.00,.012,1)],
 wheel:{tread:'at',rim:'steel',stuff:'rim',hub:'chrome',dish:.30},spare:{at:[.42,1.10,-2.83]},
 under:{...vanunder,engine:{...vanunder.engine},pipe:{...vanunder.pipe,two:0},tank:[{at:[-.20,.44,-.45],size:[.30,.20,.85],stuff:'steel',hex:0x8d9aa2},{at:[.20,.44,-.62],size:[.26,.18,.60],stuff:'rust',hex:0x7d5a44}],more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.46,-2.18],[0,-1,0])}},
 in:{dog:[.22,.465,.67,1.54],sz:.62,auto:1,back:-2.45,fl:.52,hump:.14,deckZ:.13,deckY:.69,tunnel:[.19,.10],card:'vinyl',cardHex:0x9a7a54,liner:'liner',pillar:'liner',door:{stuff:'cloth',hex:0xb59c74},curtain:1,
  seat:{stuff:'cloth',hex:0xb09870,side:'leather',sideHex:0x9a7248,pipes:1,fold:0x7f6a4a,w:.56,back:.68},
  dash:{h:.36,topHex:0x5a4333,stuff:'inwood',hex:0x5d4230,cluster:{w:.46,h:.17,hood:.012,out:.0,kind:'twin',stuff:'inblack',rim:'inwood',rimHex:0x6b4c36,max:160},vents:[[-.72,.04,.08,.07],[-.14,.03,.055,.13],[.74,.05,.12,.055]],list:[{t:'switches',x:-.075,y:.09,w:.07,h:.03,n:2},{t:'radio',x:.055,y:.075,w:.19,h:.06},{t:'deck',x:.055,y:.005,w:.19,h:.055},{t:'heater',x:.055,y:-.065,w:.19,h:.055},{t:'switches',x:-.06,y:-.07,w:.10,h:.03,n:3}],glove:[.22,-.14,.80,.0]},
  wheel:{kind:'pad',hub:'pad',r:.205,t:.013},mid:{box:0,gear:{kind:'column'},transfer:null,brake:0}},
 within(k,s,r){ // the engine's cover between the seats, a map on it, curtains, the bed and cupboards behind
  k.on('hard',0x6b5038).box(.44,.44,.86,[0,r.fl+.24,1.10],.05);k.box(.40,.05,.50,[0,r.fl+.475,1.05],.02);k.on('plate',0xd8d4b4).at([.02,r.fl+.505,1.08],[0,.3,0],()=>{for(let i=0;i<4;i++)k.box(.075,.002,.26,[-.11+i*.074,.006,0],.0008,[0,0,i%2?.22:-.22]);k.on('screenlit',0x6f9a62);for(let i=0;i<4;i++)k.box(.05,.0022,.10,[-.11+i*.074,.0068,.03],.0005,[0,0,i%2?.22:-.22])})
  k.both(()=>{k.on('canvas',0xb59c74).loft(Array.from({length:9},(_,i)=>{const z=1.40+.018*(i%2),x=.79-.0*i;return [[x-.02*(i%2)-.02,1.80,1.16+i*.012],[x-.02*(i%2)+.02,1.45,1.34+i*.010],[x-.02*(i%2)+.04,1.22,1.44+i*.012]]}),{closed:false,flip:false})})
  k.on('inwood',0x9a7347).box(.46,.80,1.15,[-.62,r.deckY+.40,-.45],.012);k.on('hard2',0xc7bfae).box(.48,.035,1.17,[-.62,r.deckY+.82,-.45],.008);k.on('steel');k.lathe([[.12,.002],[.13,.006],[.13,0]],20,[-.62,r.deckY+.838,-.70]);k.on('inblack');for(const z of [-.12,-.36])k.lathe([[.07,0],[.07,.012],[.05,.014],[0,.014]],16,[-.62,r.deckY+.838,z]);for(const z of [-.85,-.45,-.08])k.box(.006,.60,.34,[-.387,r.deckY+.38,z],.004)
  k.on('inwood',0x8a6540).box(1.12,.40,1.0,[0,r.deckY+.20,-1.90],.012);k.on('cloth',0x8d7650).box(1.62,.14,1.02,[0,r.deckY+.49,-1.90],.045);k.on('cloth',0xcab78e).box(1.50,.05,.60,[0,r.deckY+.57,-1.75],.02);k.on('liner',0xe6dcc2).box(.55,.12,.34,[-.36,r.deckY+.60,-2.22],.05);k.box(.55,.12,.34,[.36,r.deckY+.60,-2.22],.05)},
 body(k,s){
  const M=K.front(k,s);K.grille(k,s,M,{x0:-.47,x1:.47,y0:.808,y1:.992,n:7,t:.011,d:.03,stuff:'grille',badge:.05,bo:.016});K.lamp(k,M,{kind:'box',x:.615,y:.915,w:.22,h:.145,o:-.014,ribs:6,ring:'black'});K.lamp(k,M,{kind:'box',x:.615,y:.822,w:.22,h:.034,o:-.012,ring:'black',lens:'amber'})
  for(const [x0,x1] of [[-.32,-.02],[.02,.32]])for(const y of [.735,.765])K.lens(k,M.nose,[[x0,y-.009],[x1,y-.009],[x1,y+.009],[x0,y+.009]],'black',{both:false,o:.002,r:.004})
  K.sweep(k,M.nose,1.10,[[0,.66],[.10,.66],[.13,.64],[.13,.545],[.10,.525],[0,.525]],'trim',{y:.70});K.plate(k,s,[0,.60,s.nose+.138],0,0,.36,.09);K.side(k,s,1.96,.80,()=>k.on('amber').box(.09,.04,.012,[0,0,.002],.004))
  // Two leaves behind, a ladder on one, the spare on the other.
  K.barn(k,s,{y0:.62,y1:1.90,win:{y0:1.30,y1:1.80}});const T=M.tail;K.rearlamp(k,M,.865,.965,[[.98,1.14,'red'],[.90,.975,'amber'],[.83,.895,'clear']],{rib:.03});K.sweep(k,T,1.10,K.lip(.46,.60,.12),'trim',{y:.62});K.plate(k,s,[.42,.80,s.dish(.42,.80)-.008],Math.PI)
  K.ladder(k,[[-.86,.80,-2.78],[-.86,1.98,-2.76],[-.86,2.36,-2.60]],.34,[1,0,0],{bone:'body',r:.013});k.both(()=>{});k.on('iron').box(.10,.30,.10,[.42,1.10,-2.68],.01)
  K.slide(k,s,.40,-1.0,1.215);k.other(()=>{k.on('black');for(const z of [.40,-.95]){const L=Array.from({length:8},(_,i)=>{const y=lerp(.47,1.88,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]});k.tube(L,.003,4)}k.at(s.skin(...s.at(.28,1.03)),[0,Q,0],()=>{k.on('black').box(.15,.044,.006,[0,0,0],.002);k.box(.10,.03,.014,[0,0,.006],.004)})})
  k.both(()=>{k.on('seal');});s.sideBars=[[-.34,1.27,1.80]];K.fit(k,s,{mirror:{kind:'west',w:.16,h:.24,out:.20,stuff:'trim',arm:'trim'},handles:{kind:'bar'}});K.flares(k,s,{stuff:'paint2',prof:[[0,-.02],[-.002,.012],[.006,.018],[.030,.016],[.045,.004],[.05,-.004]]})
  // The tall roof and all it carries.
  const H=K.hightop(k,s,{zf:1.12,zb:-2.52,h:.46,front:.80,band:'paint2',tum:.12}),Y=z=>H.top(z)+.004
  k.both(()=>{k.on('trim').panel(rect(-.80,2.18,-.30,2.31,.05,4),[],(z,y)=>[H.x(z,y)+.004,y,z],{deep:.01,r:.004,flip:true});k.on('dial',0x1a2226).panel(rect(-.77,2.205,-.33,2.285,.04,4),[],(z,y)=>[H.x(z,y)+.0065,y,z],{deep:0,r:0,flip:true})})
  K.solar(k,[-.30,Y(-.35),-.35],.52,.86);K.solar(k,[.30,Y(-.35),-.35],.52,.86);K.vent(k,[0,Y(-1.45),-1.45],.42);K.vent(k,[.02,Y(-1.95)-.004,-1.98],.36,{stuff:'black',h:.05});k.on('trim');k.both(()=>k.tube(bend3([[.62,Y(-1.1)-.02,-1.10],[.62,Y(-1.1)+.05,-1.14],[.62,Y(-2.2)+.05,-2.30],[.62,Y(-2.3)-.02,-2.34]]),.011,7))
  K.awning(k,[.955,2.10,.25],[.955,2.10,-2.35],{r:.055,stuff:'plate',hex:0xe9e2cc})
 }}
const Q=Math.PI/2,bend3=p=>K.bend(p,.05)
