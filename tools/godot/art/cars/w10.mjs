import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,{max}=Math
/** The slant-nosed panel van; 35 is its middle roof. */
export const van={brand:'Ironwood',wb:3.57,hw:.985,R:.345,tw:.215,rr:.195,track:.83,
 nose:2.56,rear:[[.4,-2.80],[1.3,-2.79],[2.0,-2.73]],sill:.40,lowF:.38,lowB:.44,
 edge:[[2.50,.985],[2.2,1.08],[1.86,1.17],[1.2,1.20],[-2.7,1.20]],rail:[[.95,1.93],[.4,1.965],[-1.4,1.97],[-2.65,1.95]],
 sec:[[.40,.05],[.58,.015],[.82,0],[1.02,.004],[1.20,.018]],roll:[.06,.05,.010,.014],
 A:[[1.82,1.165],[1.06,1.92]],C:null,cr:.14,tr:.08,bow:.06,sb:.10,lip:.10,lipY:.10,tf:.07,tb:.02,tum:.135,post:.06,postU:.06,ledge:.004,
 archF:[.42,.25,.79,.28],archB:[.42,.25,.79,.28],doors:[{a:1.60,a1:1.64,b:.62,sill:.46,hy:1.04}],cowl:9,mouth:[rect(-.76,.775,.76,.925,.012,1)]}
export const vanunder={kind:'ladder',rail:.42,rh:.11,mid:.45,over:[.58,.60],pan:'pan',engine:{n:4,cover:'cover',air:'box',diesel:1,y:.58},box:{auto:0,L:.60},front:{kind:'sla',drive:0,ix:.30,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.70},pipe:{x:-.24,cat:.90,muffler:-.40,tail:[-.60,.38,-2.55]},tank:{at:[.30,.42,.10],size:[.26,.20,.80]},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.44,-2.32],[0,-1,0])}}
export const vanin=(o={})=>({sz:.94,back:-2.66,fl:.525,hump:.18,deckZ:-.44,deckY:.70,tunnel:[.16,.09],card:'hard',cardHex:0x55575a,pillar:'inpaint',floor:'hard',door:{stuff:'cloth',hex:0x5a5c60},
 seat:{stuff:'cloth',hex:0x75767a,side:'cloth',sideHex:0x55575c,pipes:1,fold:0x4a4b4f,w:.54},
 dash:{h:.32,topHex:0x3c3e41,stuff:'hard',hex:0x3f4144,cluster:{w:.44,h:.155,hood:.03,out:.03,kind:'twin',max:180},vents:[[-.76,.02,.09,.07],[.72,.03,.12,.055]],stack:{w:.28,x:.03,panel:'hard',hex:0x393b3e,list:[{t:'vents',h:.058,hazard:1},{t:'heater',h:.045},{t:'radio',h:.055},{t:'cubby',h:.05}]}},
 wheel:{kind:'pad',hub:'pad',r:.208,t:.013},mid:{box:0,gear:{ribs:5,h:.25,x:.02,z:.22},transfer:null,brake:{x:.02,z:.86}},...o})
/** Bare ribs and boards of a goods van behind the seats. */
export function goods(k,s,r,z0,z1,{shelf=0}={}){if(k.far)return;k.on('inpaint');for(let z=z0;z>z1;z-=.52)k.both(()=>k.tube(Array.from({length:6},(_,i)=>{const y=lerp(max(r.deckY+.02,Math.abs(z+s.F)<.46?.86:0),s.rail(z)-.05,i/5),p=s.skin(...s.at(z,y));return [p[0]-.035,p[1],z]}),.020,6));for(let x=-.6;x<=.61;x+=.2)k.on('hard2').box(.10,.008,z0-z1,[x,r.deckY+.006,(z0+z1)/2],.003)
 if(shelf){k.on('wood');for(const y of [r.deckY+.10,r.deckY+.55,r.deckY+1.0])k.box(.36,.022,1.5,[.62,y,z1+1.1],.004);k.on('iron');for(const z of [z1+.37,z1+1.1,z1+1.83])k.box(.03,1.15,.03,[.45,r.deckY+.57,z],.004);K.box(k,[.62,r.deckY+.12,z1+.75],[.32,.24,.40],{hex:0x4a6b7c});K.box(k,[.62,r.deckY+.57,z1+1.3],[.30,.22,.44],{hex:0x8a4a32});K.crate(k,[.62,r.deckY+.12,z1+1.45],.32,.24,.44)}}
export function vanface(k,s,o={}){
 const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.40,x1:.40,y0:.783,y1:.917,n:4,t:.012,d:.026,stuff:'grille',badge:.045,bo:.016});K.lamp(k,M,{kind:'box',x:.545,y:.850,w:.26,h:.135,o:-.012,ribs:8,ring:'black',yaw:.10});K.lens(k,M.nose,[[.69,.785],[.86,.79],[.86,.915],[.69,.915]],'amber',{o:.003,rib:.03})
 K.sweep(k,M.nose,1.14,[[-.02,.71],[.07,.705],[.10,.67],[.105,.50],[.08,.42],[.03,.38],[-.03,.38]],'clad',{y:.65});K.grille(k,s,{nose:K.raised(M.nose,.095)},{x0:-.42,x1:.42,y0:.43,y1:.50,n:3,t:.010,d:.004,stuff:'black'});K.plate(k,s,[0,.60,s.nose+.112])
 return M}
export default {...van,id:'10',name:'Alpine-H',colours:{paint:0xd8d3c4,paint2:0x5b5d60,cloth:0x75767a,soft:0x3c3e41,hard:0x46484b,liner:0xb9b5a8,rim:0x77726a,clad:0x4a4c4f},
 tone:[[0,.80,'paint2']],side:[[[.46,1.27,.05],[.46,1.79,.05],[-.42,1.79,.05],[-.42,1.27,.05]]],wheel:{tread:'road',rim:'steel',stuff:'rim',hub:'cap',capStuff:'rim',dish:.25},under:vanunder,in:vanin(),
 within(k,s,r){k.on('cloth',0x6a6b70);for(const z of [.10]){k.box(1.35,.14,.46,[0,r.fl+.40,z],.05);k.box(1.35,.55,.13,[0,r.fl+.72,z-.24],.05);k.on('iron');k.both(()=>k.box(.04,.34,.40,[.55,r.fl+.17,z],.008))}goods(k,s,r,-.5,-2.6);k.at([-.12,s.edge(1.8)+.03,1.52],[.10,.2,0],()=>{k.on('wood').box(.20,.006,.27,[0,0,0],.002);k.on('plate',0xe6e2d4).box(.18,.003,.24,[0,.005,-.005],.001);k.on('chrome').box(.06,.012,.02,[0,.009,.12],.003)})},
 body(k,s){
  const M=vanface(k,s),T=M.tail;K.barn(k,s,{y0:.58,y1:1.90,win:{y0:1.30,y1:1.78}});K.rearlamp(k,M,.875,.965,[[.86,.98,'red'],[.795,.855,'amber'],[.735,.79,'clear']],{rib:.03,frame:'black'});K.sweep(k,T,1.12,K.lip(.40,.57,.13),'clad',{y:.62});k.both(()=>k.on('red').lathe([[.028,0],[.026,.006],[0,.008]],14,[.80,.49,-2.945]));K.plate(k,s,[-.40,.66,s.dish(-.4,.66)-.008],Math.PI)
  k.bone('hatch',()=>{K.script(k,s,'ALPINE-H',.60,.90,.030,'black')});K.ladder(k,[[.24,.62,-2.98],[.24,1.92,-2.95],[.24,2.50,-2.84]],.36,[1,0,0],{bone:'hatch',r:.014})
  K.slide(k,s,.55,-1.75,1.02);k.other(()=>{k.on('black');for(const z of [.55,-.55]){const L=Array.from({length:8},(_,i)=>{const y=lerp(.46,1.86,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]});k.tube(L,.003,4)}});k.both(()=>{for(const [a,b] of [[-.62,-2.55]]){const R=rect(b,1.28,a,1.80,.06,k.far?1:4);k.faint(()=>k.on('paint').bead(R,(z,y)=>s.skin(...s.at(z,y)),[[-.010,.0],[-.004,.006],[.004,.006],[.010,.0]],{flip:true,du:K.range(b,a,.3)}))}})
  s.sideBars=[[.02,1.27,1.79]];K.fit(k,s,{mirror:{kind:'west',w:.17,h:.25,out:.19,stuff:'trim',arm:'trim'},handles:{kind:'flap'}});K.strip(k,s,1.58,-1.30,[[0,.80],[.012,.795],[.012,.75],[0,.745]],'clad');K.strip(k,s,-2.24,-2.68,[[0,.80],[.012,.795],[.012,.75],[0,.745]],'clad')
  const H=K.hightop(k,s,{zf:1.10,zb:-2.70,h:.50,front:.85,back:.10,tum:.13}),Y=H.top(-1)+.09;k.on('trim');const ring=(y,g)=>k.tube(round([[.70+g,.10+g],[-.70-g,.10+g],[-.70-g,-2.45-g],[.70+g,-2.45-g]],.08,k.far?1:4).map(([x,z])=>[x,y,z]),.013,k.far?4:8,{closed:true});ring(Y,0);ring(Y+.12,.02);for(let i=1;i<12;i++)k.rod([-.70,Y,.10-i*.2125],[.70,Y,.10-i*.2125],.010,k.far?4:6);for(let i=0;i<9;i++)k.both(()=>k.rod([.70,Y,.02-i*.30],[.72,Y+.12,.02-i*.30],.009,k.far?4:6));for(const q of [-.35,0,.35])k.rod([q,Y-.01,.1],[q,Y-.01,-2.45],.009,k.far?4:6);k.both(()=>{for(const z of [-.05,-.85,-1.6,-2.35])k.tube(bend([[.70,Y,z],[.80,Y-.02,z],[H.x(z,2.0)+.012,2.02,z]],.05),.016,k.far?5:8)})
 }}
