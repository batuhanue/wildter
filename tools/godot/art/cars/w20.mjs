import * as K from './kin.mjs'
import {goods} from './w10.mjs'
const {rect,round,lerp,bend}=K
/** The cab-over lorry van with the short nose. */
export default {
 id:'20',brand:'Volkner',name:'Kraft LT',wb:2.95,hw:1.005,R:.352,tw:.215,rr:.200,track:.845,colours:{paint:0xd3d1c8,paint2:0x7d7f80,cloth:0x56585e,soft:0x3a3b3f,hard:0x3c3d41,liner:0x8f8c85,rim:0x7d6a52,clad:0x4b4d4f,inpaint:0xbab8b0},
 nose:2.30,rear:[[.4,-2.62],[1.3,-2.62],[2.0,-2.58]],sill:.46,lowF:.46,lowB:.50,tone:[[0,.80,'paint2']],
 edge:[[2.26,1.13],[2.0,1.235],[1.2,1.26],[-2.55,1.26]],rail:[[1.52,2.02],[.8,2.05],[-1,2.05],[-2.52,2.03]],
 sec:[[.46,.05],[.64,.014],[.86,0],[1.10,.006],[1.26,.022]],roll:[.07,.06,.010,.014],
 A:[[2.06,1.225],[1.56,2.01]],C:null,cr:.15,tr:.09,bow:.07,sb:.12,lip:.08,lipY:.09,tf:.06,tb:.02,tum:.13,post:.06,postU:.06,ledge:.004,rake:[[.46,-.02],[.8,0],[1.1,-.03]],
 archF:[.44,.26,.80,.26],archB:[.44,.26,.80,.26],doors:[{a:1.90,a1:1.92,b:.90,sill:.54,hy:1.12}],cowl:7,mouth:[rect(-.79,.845,.79,1.035,.014,1)],side:[],drip:'paint',
 wheel:{tread:'at',rim:'steel',stuff:'rim',hub:'cap',capStuff:'rim',dish:.30},
 under:{kind:'ladder',rail:.44,rh:.12,mid:.50,over:[.60,.64],pan:'frame',bay:0,airbox:0,engine:{n:6,cover:'alloy',air:'box',diesel:1,at:[0,.50,1.34]},box:{auto:0,L:.62},front:{kind:'sla',drive:0,ix:.32,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.72},pipe:{x:.26,cat:.45,muffler:-.55,tail:[.52,.46,-2.45]},tank:{at:[-.30,.48,.05],size:[.26,.20,.70]},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.50,-2.16],[0,-1,0]);if(!k.far){k.on('frame');for(const z of [.55,-.35,-1.0])k.box(1.72,.05,.06,[0,g.mid+.02,z],.006)}}},
 in:{dog:[.23,.40,.91,2.05],sz:1.10,back:-2.48,fl:.57,deckZ:.55,deckY:.74,tunnel:[.30,.12],card:'hard',cardHex:0x3c3e42,pillar:'inpaint',floor:'hard',door:{stuff:'vinyl',hex:0x46484d},seat:{stuff:'cloth',hex:0x5f6167,side:'cloth',sideHex:0x4e5056,pipes:1,fold:0x3f4046,w:.55},
  dash:{h:.30,stuff:'hard',topHex:0x3e3f43,hex:0x3b3c40,cluster:{w:.42,h:.15,hood:.03,out:.03,kind:'twin',max:160},vents:[[-.78,.02,.05,.04],[.78,.03,.06,.04]],stack:{w:.28,x:.02,panel:'hard',hex:0x37383c,list:[{t:'radio',h:.055},{t:'heater',h:.045},{t:'switches',h:.032,n:5,lit:[1]},{t:'cubby',h:.07}]}},
  wheel:{kind:'two',hub:'pad',r:.222,t:.0135},mid:{box:0,gear:{ribs:5,h:.20,x:.10,z:.30},transfer:null,brake:{x:.02,z:1.02}}},
 within(k,s,r){goods(k,s,r,.45,-2.45,{shelf:1});k.on('hard',0x3a3b3f).box(.46,.40,1.12,[0,r.fl+.20,1.47],.05);k.on('hard2',0x4a4b4f).box(.36,.025,.34,[0,r.fl+.405,1.40],.010);k.on('black').box(.30,.02,.28,[0,r.fl+.412,1.40],.008);k.on('inpaint').panel(rect(-.80,r.fl+.05,.80,1.92,.05,3),[rect(-.30,1.45,.30,1.75,.05,3)],(x,y)=>[x,y,.70],{r:.004,deep:.02});k.at([-.12,s.edge(2)+.03,1.76],[.10,-.25,0],()=>{k.on('inwood',0x6b4a30).box(.225,.006,.305,[0,0,0],.004);k.on('plate',0xe6e2d4).box(.20,.0025,.265,[0,.0042,-.012],.001);k.on('steel').box(.085,.010,.022,[0,.008,.132],.003);k.on('black',0x4a4d52);for(let i=0;i<9;i++)k.box(i?(i%3===2?.09:.155):.10,.0006,i?.0035:.007,[i?(i%3===2?.0325:0):.025,.0057,.092-i*.024],.0002)})},
 body(k,s){
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.545,x1:.545,y0:.855,y1:1.025,n:6,t:.010,d:.024,stuff:'grille',badge:.066,bo:.018});K.lamp(k,M,{kind:'round',x:.675,y:.940,r:.082,o:-.006,ring:'black'});K.grille(k,s,{nose:K.raised(M.nose,.010)},{x0:-.33,x1:.33,y0:.745,y1:.815,n:3,nv:1,t:.012,d:.006,stuff:'grille'})
  K.lens(k,M.nose,[[.66,.755],[.83,.755],[.83,.812],[.66,.812]],'amber',{o:.010,rib:.03,frame:'black'});K.lens(k,M.nose,[[.72,1.055],[.86,1.055],[.86,1.095],[.72,1.095]],'amber',{o:.010,frame:'black'})
  K.sweep(k,M.nose,1.14,[[0,.70],[.08,.70],[.115,.685],[.12,.62],[.115,.555],[.08,.54],[0,.54]],'clad',{y:.72});if(!k.far){k.on('rust');for(const [x,y,w,h] of [[.30,.66,.10,.012],[-.42,.60,.07,.018],[.62,.585,.05,.014]])k.box(w,h,.003,[x,y,M.nose(x,.72)[2]+.121],.001)}K.plate(k,s,[0,.62,s.nose+.128])
  K.barn(k,s,{y0:.62,y1:1.98,win:{y0:1.36,y1:1.82}});K.rearlamp(k,M,.89,.975,[[1.02,1.16,'amber'],[.88,1.015,'red'],[.79,.875,'clear']],{rib:.03,frame:'black'});K.sweep(k,T,1.10,K.lip(.44,.58,.11),'clad',{y:.70});K.plate(k,s,[-.42,.72,s.dish(-.4,.72)-.008],Math.PI);k.bone('hatch',()=>{K.script(k,s,'KRAFT LT',.62,.98,.036,'black');K.emblem(k,s,.30,1.12,.05)})
  // Sliding door, pressed fields, the ladder at the back of the side.
  K.slide(k,s,.80,-1.75,1.06);k.other(()=>{k.on('black');for(const z of [.84,-.36])k.tube(Array.from({length:8},(_,i)=>{const y=lerp(.54,1.96,i/7),p=s.skin(...s.at(z,y));return [p[0]+.0005,y,z]}),.003,4)});k.other(()=>{const p=s.skin(...s.at(-.24,1.12));k.on('black').box(.03,.15,.04,[p[0]+.012,1.12,-.24],.008)})
  k.both(()=>{for(const [a,b] of [[.70,-.24],[-.50,-1.42],[-1.55,-2.40]]){const R=rect(b,1.34,a,1.90,.10,k.far?1:5);k.faint(()=>k.on('paint').bead(R,(z,y)=>s.skin(...s.at(z,y)),[[-.012,.0],[-.004,.007],[.004,.007],[.012,.0]],{flip:true,du:K.range(b,a,.3)}))}})
  k.other(()=>{const P=y=>{const p=s.skin(...s.at(-2.2,Math.min(y,2.0)));return p[0]+.06};K.ladder(k,[[P(.86),.86,-2.36],[P(1.3),1.30,-2.36],[P(1.95),1.95,-2.36],[P(2)-.10,2.42,-2.36],[P(2)-.28,2.50,-2.36]],.34,[0,0,1],{r:.013});k.on('trim');for(const y of [.95,1.85])for(const z of [-2.36,-2.02])k.rod([P(y)-.07,y,z],[P(y),y,z],.010,k.far?4:7)})
  K.fit(k,s,{wipers:{x:[.62,-.10],len:.56},mirror:{kind:'west',w:.16,h:.23,out:.17,stuff:'trim',arm:'trim'},handles:{kind:'flap'}});K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.018],[.006,.024],[.040,.022],[.056,.008],[.062,-.004]]});K.flaps(k,s,[0,1],{y0:.24,y1:.56})
  const H=K.hightop(k,s,{zf:1.56,zb:-2.52,h:.40,front:.55,back:.14,tum:.10,stuff:'plate',hex:0xe4e2da});if(!k.far){k.on('plate',0xe4e2da);for(let i=-3;i<=3;i++)k.tube([.55,-.6,-1.6,-2.2].map(z=>[i*.18,H.top(z)-.03*(i*.18/.8)**2+.001,z]),.010,5)}
 }}
