import * as K from './kin.mjs'
import {cab,cabunder,cabin} from './w12.mjs'
const {rect,round,lerp,bend}=K
/** The mid-size double cab with the big open mouth. */
export default {...cab,id:'24',brand:'Kuroda',name:'Canyon Crew',wb:3.236,hw:.925,R:.395,tw:.265,rr:.210,track:.795,colours:{paint:0x6d7276,cloth:0x4a4d51,soft:0x2d2f32,hard:0x34373a,liner:0x4a4c4f,clad:0x2f3134},
 nose:2.372,rear:[[.5,-2.74],[1.27,-2.74]],sill:.50,lowF:.48,lowB:.60,cab:[-1.12],
 edge:[[2.318,1.058],[1.883,1.156],[.829,1.252],[.088,1.272],[-1.179,1.303],[-2.7,1.321]],rail:[[.435,1.73],[-.275,1.793],[-1.04,1.79]],
 sec:[[.50,.045],[.68,.012],[.88,0],[1.04,.004],[1.23,.028]],roll:[.10,.075,.014,.018],
 A:[[.92,1.236],[.395,1.727]],C:[[-1.14,1.314],[-.93,1.778]],cr:.24,tr:.12,bow:.13,lip:.12,lipY:.09,rake:[[.48,-.10],[.68,-.02],[.84,0],[1.0,-.03],[1.06,-.06]],
 archF:[.52,.30,.965,.34],archB:[.52,.30,.955,.34],doors:[{a:.88,a1:.92,b:.11,b2:.14,sill:.56,hy:1.122},{a:.11,a2:.14,b:-.88,b1:-.9,b2:-.82,sill:.56,hy:1.147}],
 swell:(x,z)=>.020*K.smooth(.62,.36,Math.abs(x))*K.smooth(2.35,1.8,z),mouth:[round([[-.37,.735,.03],[.37,.735,.03],[.46,.835,.04],[.38,.985,.04],[-.38,.985,.04],[-.46,.835,.04]],0,3),rect(-.44,.565,.44,.655,.02,2)],
 wheel:{tread:'at',rim:'split',stuff:'black',hex:0x26282a,N:6,n:6,dish:.44,hub:'cap',capStuff:'black',sw:.32},
 under:{...cabunder,rail:.42,engine:{type:'V',n:6,cover:'cover',air:'cover'},box:{auto:0,L:.56},pipe:{x:-.27,cat:.55,muffler:-.70,tail:[-.80,.52,-2.42]},tank:{at:[.26,.42,-.62],size:[.28,.20,.80]},
  more(k,s,g){K.loose(k,{R:s.R-.02,tw:s.tw,rr:s.rr,tread:'at',rim:'steel',stuff:'steel'},[0,.62,-2.24],[0,-1,0]);K.shield(k,[-.36,2.14,.36,1.62],.53,{stuff:'frame',holes:2})}},
 in:cabin({auto:0,sz:-0.15,back:-1.04,rear:[{z:-.72,heads:[-.42,.42],w:1.38,tilt:.14}],card:'soft',cardHex:0x303235,door:{mod:1,trim:'hard2',stuff:'leather',hex:0x43464a},seat:{stuff:'leather',hex:0x595c60,side:'leather',sideHex:0x44474b,seam:0x86898d,fold:0x393b3e,pipes:1,w:.54,back:.65,bolster:.09},
  dash:{h:.34,bow:.05,topHex:0x35383b,stuff:'hard',hex:0x2f3235,cluster:{w:.38,h:.150,hood:.045,out:.045,kind:'mod',max:220,rev:7,ring:'inchrome',r:.052},vents:[[-.70,.03,.065,.065],[-.09,.055,.062,.062],[.76,.03,.065,.065]],trim:'insilver',trimHex:0x7d8184,trimY:-.03,trimH:.014,stack:{w:.29,x:.05,y:.150,panel:'hard',hex:0x26282a,list:[{t:'screen',h:.130,sw:.84},{t:'radio',h:.034},{t:'heater',h:.055,dials:1},{t:'switches',h:.032,n:6,lit:[2]}]}},
  wheel:{kind:'x4',hub:'pad',r:.195,trim:'insilver',grips:1,badge:.024},mid:{w:.145,h:.26,gear:{boot:'soft',h:.19,x:.03},transfer:null,cups:1,arm:'leather',armHex:0x44474b,brake:{x:.05}}}),
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  const L=round([[-.355,.745,.03],[.355,.745,.03],[.445,.835,.04],[.365,.970,.04],[-.365,.970,.04],[-.445,.835,.04]],0,5);K.grille(k,s,M,{line:L,x0:-.445,x1:.445,y0:.745,y1:.970,n:4,t:.022,d:.022,stuff:'grille',frame:'clad',fat:.030,badge:.062,bo:.030,by:.858});k.on('grille');K.grille(k,s,M,{line:L,x0:-.44,x1:.44,y0:.745,y1:.97,n:0,kind:'egg',nv:9,t:.008,d:.036,stuff:'black'});K.grille(k,s,M,{x0:-.43,x1:.43,y0:.572,y1:.648,n:3,t:.012,d:.026,stuff:'black'})
  K.cover(k,s,M,[[.52,.865,.03],[.80,.845,.05],[1.02,.930,.03],[1.10,1.015,.02],[.86,1.005,.05],[.50,.985,.03]],{ring:'black',back:'silver',bulge:.006,things:[{x:.64,y:.922,r:.046},{x:.80,y:.930,r:.036},{x:.95,y:.968,w:.08,h:.036,lens:'amber'}]})
  // The bumper in the body's colour, fogs in black pockets, the silver plate under it.
  K.sweep(k,M.nose,1.14,[[-.02,.730],[.045,.722],[.075,.690],[.080,.60],[.050,.505],[-.02,.49]],'paint',{y:.66});K.sweep(k,M.nose,.44,[[.06,.675],[.082,.670],[.085,.60],[.072,.580],[.05,.575]],'black',{y:.66});K.grille(k,s,{nose:K.raised(M.nose,.092)},{x0:-.42,x1:.42,y0:.595,y1:.662,n:3,t:.010,d:.004,stuff:'grille'});k.both(()=>K.sweep(k,M.nose,.90,[[.06,.690],[.081,.684],[.085,.60],[.072,.572],[.05,.57]],'black',{y:.66,s0:.60}));for(const q of [1,-1]){const p=M.nose(.70*q,.635);K.lamps(k,[[p[0],p[1],p[2]+.092]],{r:.040,ring:'black',cage:0})}K.sweep(k,M.nose,.58,[[.03,.545],[.082,.540],[.090,.505],[.060,.450],[.0,.445]],'silver',{y:.66});K.plate(k,s,[0,.628,s.nose+.100],0,0,.40,.09)
  K.cabback(k,s,{y0:.76});K.tub(k,s,{y:.76,lining:'cover',cap:'trim',gate:{y0:.74,y1:1.232}});k.bone('hatch',()=>{k.on('black').box(.20,.055,.02,[0,1.13,s.dish(0,1.13)-.006],.008);K.word(k,'KURODA',[0,.95,s.dish(0,.95)-.004],.085,'clad',{rot:[0,Math.PI,0],deep:.005});K.script(k,s,'CANYON CREW',.70,.80,.026,'silver')});K.rearlamp(k,M,.745,.865,[[1.05,1.20,'red'],[.98,1.045,'clear'],[.89,.975,'red']],{frame:'black'})
  K.sweep(k,T,1.02,[[0,.75],[.13,.74],[.155,.72],[.150,.63],[.11,.59],[0,.59]],'clad',{y:.74});K.plate(k,s,[0,.67,-2.905],Math.PI,0,.36,.09);K.hitch(k,-2.86,.54)
  // Sport bar and two mountain bikes standing in the bed.
  K.hoop(k,s,{z:-1.24,x:.76,y0:1.245,y1:1.80,back:.85,r:.034,stuff:'clad',lean:.06});const by=s.bedY+.37;K.bike(k,[.26,by,-1.96],{hex:0x5f7d78,yaw:.06});K.bike(k,[-.22,by,-1.90],{hex:0xa83328,yaw:Math.PI-.05});if(!f){k.on('strap',0xc27a2a);k.tube([[.80,1.24,-1.62],[.28,1.62,-1.80],[-.22,1.62,-1.80],[-.80,1.24,-1.62]],.006,4)}
  K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.004,.070],[.004,.082],[.022,.070],[.044,.036],[.050,.010],[.050,-.004]]});K.strip(k,s,.88,-1.04,[[0,.655],[.012,.65],[.012,.585],[-.01,.57]],'clad');K.strip(k,s,.88,-1.04,[[0,.575],[.03,.565],[.03,.505],[-.02,.49]],'paint');K.sideword(k,s,'4x4',-2.45,1.10,.045,'silver')
  K.fit(k,s,{wipers:{x:[.60,-.10],len:.56},mirror:{kind:'mod',stuff:'trim',w:.23,h:.16,out:.17},handles:{kind:'mod',stuff:'black'}});K.sunroof(k,s,.10,-.28,.36);K.flaps(k,s,[0,1],{y0:.32,y1:.58})
 }}
