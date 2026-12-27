import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K
export default {
 id:'06',brand:'Highlander',name:'Sovereign',wb:2.54,hw:.89,R:.385,tw:.235,rr:.205,track:.755,colours:{paint:0x8fae8a,cloth:0x9a8f6e,soft:0x6f7a5c,hard:0x3b3d3c,liner:0xa9a78f,carpet:0x4c5a40,rim:0xb9ab8d},
 nose:2.02,rear:[[.5,-2.2],[1.326,-2.19],[1.997,-2.03]],sill:.52,lowF:.60,lowB:.64,
 edge:[[2,1.164],[1.5,1.219],[.57,1.3],[-.13,1.324],[-2.15,1.38]],rail:[[.21,1.91],[-.569,1.954],[-1.981,1.973]],
 sec:[[.52,.030],[.70,.006],[.90,0],[1.06,.004],[1.19,.024]],roll:[.045,.045,.014,.016],
 A:[[.48,1.295],[.17,1.905]],C:null,cr:.07,tr:.05,bow:.02,sb:.04,lip:.05,lipY:.035,tf:.03,tb:.02,tum:.105,post:.05,postU:.045,dv:[.80],lines:[[1.118,.007,.045],[.82,.006,.035]],bulge:[{w:.09,h:.016,flat:.3},{w:.09,h:.016,flat:.3}],hl:[[.60,.012,.09],[.30,.005,.10]],filler:{side:-1,z:-1.885,y:1.01,w:.155,h:.215,r:.03},
 archF:[.50,.28,1.00,.30],archB:[.50,.28,.98,.28],
 doors:[{a:.52,b:-.66,b2:-.65,sill:.57,hy:1.0,hz:.052,bars:[[.075,.0]]}],side:[[[-.72,1.385,.02],[-.735,1.905,.03],[-1.775,1.92,.04],[-1.895,1.415,.03]]],
 dome:.025,edgeH:.03,crown:.012,swell:(x,z)=>.016*K.smooth(.52,.56,Math.abs(x)),cowl:8,drip:'paint',mouth:[rect(-.74,.86,.74,1.075,.012,1)],
 wheel:{tread:'at',rim:'holes',holes:8,hr:.052,hc:.755,stuff:'rim',hub:'grease',dish:.34},spare:{at:[-.27,1.21,-2.375]},
 under:{kind:'ladder',transfer:1,rail:.42,engine:{type:'V',n:8,cover:'alloy',air:'box'},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:.25,cat:.30,muffler:-.55,tail:[.52,.50,-2.22],two:1},tank:{at:[0,.44,-1.78],size:[.60,.20,.36]}},
 in:{sz:-0.225,rear:[{z:-1.05,heads:0}],card:'vinyl',cardHex:0x9a8c66,floor:'carpet',carpetHex:0x4c5a40,tunnel:[.16,.17],pillar:'inpaint',
  seat:{stuff:'cloth',hex:0x9a8f6e,side:'leather',sideHex:0x748063,pipes:5,fold:0x7a7054,w:.56,head:0},
  dash:{h:.28,topHex:0x343635,stuff:'hard',hex:0x3a3c3b,cluster:{w:.44,h:.16,hood:.02,out:.05,kind:'wide',max:180},vents:[[-.70,.05,.05,.05],[-.12,.05,.045,.045],[-.12,-.02,.045,.045],[.62,.03,.12,.05]],
   stack:{w:.27,x:.02,panel:'hard',hex:0x3a3c3b,list:[{t:'vents',h:.058,hazard:1},{t:'heater',h:.045},{t:'radio',h:.055}]},glove:[.26,-.10,.66,.0]},
  wheel:{kind:'y3',hub:'round',hr:.045,r:.205,t:.012,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.13,h:.13,stuff:'inpaint',gear:{ribs:5,x:.02,h:.24,z:.12},transfer:{x:-.02,h:.13,z:-.10},box:{hex:0x6d7f61},arm:0,brake:{x:.11}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail,f=k.far;K.grille(k,s,M,{x0:-.45,x1:.45,y0:.868,y1:1.068,kind:'v',n:26,t:.009,d:.028,stuff:'grille',badge:.045,bo:.018});K.bezel(k,M.nose,[[-.735,.862],[.735,.862],[.735,1.073],[-.735,1.073]],'black',{w:.007,h:.006})
  k.on('grille');k.both(()=>k.panel(rect(.462,.868,.732,1.068,.01,2),[],K.raised(M.nose,-.018),{r:.002,deep:.01}));K.lamp(k,M,{kind:'round',x:.585,y:.968,r:.088,o:-.012});K.lens(k,M.nose,[[.690,.89],[.728,.89],[.728,1.045],[.690,1.045]],'amber',{o:-.008,rib:.02})
  // The steel beam before, its rubber and the fogs under it.
  K.beam(k,{z:s.nose-.02,hw:.90,prof:[[0,.800],[.120,.800],[.142,.785],[.146,.700],[.128,.665],[0,.660]],stuff:'steel',hex:0x6f6c65,turn:.16,back:.14});K.beam(k,{z:s.nose+.118,hw:.62,prof:[[0,.752],[.030,.749],[.034,.715],[0,.712]],stuff:'rubber',turn:.04,back:.02});K.lamps(k,[[-.52,.585,s.nose+.075],[.52,.585,s.nose+.075]],{r:.062,ring:'black',cage:0});k.on('black').box(1.36,.13,.02,[0,.60,s.nose+.02],.006);K.plate(k,s,[0,.592,s.nose+.045])
  // Behind: the glass above, the board below, the wheel hung on it.
  K.lid(k,s,{y0:1.436,y1:1.945,win:[[-.615,1.476,.03],[.615,1.476,.03],[.585,1.918,.04],[-.585,1.918,.04]],frame:'black'});K.lid(k,s,{y0:.80,y1:1.428,bone:'gate',hinge:'bottom',swing:1.5})
  K.rearlamp(k,M,.705,.955,[[1.082,1.162,'amber'],[1.004,1.074,'clear'],[.885,.996,'red']],{rib:.024,frame:'black'})
  const zr=y=>s.dish(0,y)-.004;K.beam(k,{z:s.rz(.72)+.02,dir:-1,hw:.67,prof:[[0,.800],[.130,.800],[.150,.782],[.140,.650],[.115,.622],[0,.620]],stuff:'iron',hex:0x6f665a,turn:.001,back:0,bow:.012})
  k.both(()=>{k.on('steel',0x8d887c).box(.235,.186,.30,[.785,.711,s.rz(.72)+.000],.022);if(!f)for(const y of [.67,.75])k.at([.785,y,s.rz(.72)-.150],[Math.PI/2,0,0],()=>k.on('iron').lathe([[.014,-.006],[.012,-.012],[0,-.012]].reverse(),8))});k.on('black').box(1.20,.17,.02,[0,.545,s.rz(.6)+.10],.005)
  // Jaw and ring for a trailer.
  k.on('iron',0x5d564c).box(.17,.13,.024,[.05,.665,s.rz(.72)-.150],.006);if(!f){k.box(.07,.05,.10,[.05,.63,s.rz(.72)-.20],.010);k.tube(Array.from({length:18},(_,i)=>{const a=i/18*2*Math.PI;return [.05+Math.cos(a)*.052,.585+Math.sin(a)*.060,s.rz(.72)-.235]}),.014,8,{closed:true});K.shackle(k,[.12,.62,s.rz(.72)-.17])}
  k.bone('gate',()=>{k.on('iron').box(.14,.14,.05,[-.27,1.20,zr(1.2)-.022],.01);k.on('black').box(.30,.050,.012,[.49,1.142,zr(1.142)-.001],.005);k.on('trim').box(.27,.022,.018,[.49,1.152,zr(1.142)-.007],.006);if(!f)k.on('ink',0x14110e).tube([-.70,-.35,0,.35,.70].map(x=>[x,1.183,s.dish(x,1.183)-.0005]),.0022,4);K.script(k,s,'SOVEREIGN',.60,1.235,.024,'black')});K.plate(k,s,[.43,1.012,zr(1.01)-.004],Math.PI,0,.36,.125)
  if(!f){k.bone('hatch',()=>{for(const x of [-.52,.52]){k.on('iron').box(.030,.045,.014,[x,1.452,zr(1.452)-.006],.004)}});k.both(()=>{for(const y of [1.86,1.62])k.on('iron').box(.016,.050,.016,[K.gape(s,y)+.010,y,s.dish(.7,y)-.004],.004)})}
  // Along the flank: the thin line under the shoulder, the wing's joint, the louvre in the last post.
  K.seam(k,s,Array.from({length:24},(_,i)=>{const z=lerp(s.nose-.06,-2.14,i/23);return [z,lerp(1.098,1.166,i/23)]}),{w:.0032});K.seam(k,s,[[.925,1.13],[.915,1.18],[.88,1.24]],{w:.004});k.both(()=>{const p=s.skin(...s.at(-2.015,1.492));k.at(p,[0,Math.PI/2,0],()=>{k.on('black').box(.155,.085,.006,[0,0,0],.004);if(!f)for(let i=0;i<5;i++)k.on('trim').box(.140,.006,.012,[0,-.028+i*.014,.004],.002)})})
  K.side(k,s,1.86,1.045,()=>{k.on('black').box(.115,.052,.008,[0,0,0],.004);k.on('amber').box(.098,.036,.014,[0,0,.004],.005)});K.sideword(k,s,'V8',-1.80,1.245,.030,'chrome')
  s.sideBars=[[-1.335,1.40,1.905]];K.fit(k,s,{mirror:{kind:'square',w:.20,h:.14,out:.13},handles:{kind:'tall'}});K.dlo(k,s,{});K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.001,.010],[.004,.016],[.030,.012],[.042,.002],[.046,-.006]]});K.flaps(k,s,[0,1],{y0:.30,y1:.62,w:.25})
  const Y=K.rack(k,s,{a:-.05,b:-1.95,w:.64,h:.13,n:9,feet:4,taper:.03,r:.014});K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[.22,Y+.13,-1.50],[0,1,0]);const H=0x8f7d55;for(const [x,z,w,h,d,c] of [[-.31,-1.42,.44,.27,.56,H],[-.30,-.80,.46,.27,.52,H],[.21,-.82,.42,.24,.46,0x3b3f42],[.02,-.32,.86,.23,.38,0x33373a]])K.box(k,[x,Y,z],[w,h,d],{hex:c,stuff:c===H?'canvas':'cover'})
 }}
