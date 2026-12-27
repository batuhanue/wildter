import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The family's saloon of the seventies, orange inside and out, driven from behind. */
export default {
 id:'33',brand:'Solis',name:'Berline 79',wb:2.518,hw:.835,R:.302,tw:.180,rr:.170,track:.690,colours:{paint:0xb06a34,cloth:0xb07434,soft:0x2a2928,hard:0x333130,liner:0x8a4a24,carpet:0x5a2f1a,rim:0x45474a,inpaint:0xa65c26,clad:0x3b3c3e},
 nose:1.935,rear:[[.33,-2.23],[.8,-2.245],[.95,-2.215]],sill:.31,lowF:.33,lowB:.34,deck:'boot',
 edge:[[1.914,.77],[1.393,.862],[.641,.942],[.099,.965],[-1.25,.979],[-2.2,.967]],rail:[[.23,1.385],[-.271,1.414],[-.95,1.39]],
 sec:[[.31,.050],[.44,.016],[.60,0],[.76,.003],[.93,.026]],roll:[.045,.045,.014,.020],
 A:[[.64,.934],[.19,1.38]],C:[[-1.358,.99],[-.96,1.378]],cr:.095,tr:.080,bow:.040,sb:.06,cb:.04,lip:.05,lipY:.04,tf:.045,tb:.04,tum:.140,
 archF:[.365,.20,.630,.24],archB:[.365,.20,.615,.24],doors:[{a:.66,b:-.08,b2:-.04,sill:.37},{a:-.08,a2:-.04,b:-.95,b1:-.99,b2:-.81,sill:.37,bars:[]}],side:[],
 dome:.034,edgeH:.032,crown:.026,cm:.06,swell:(x,z)=>.014*K.smooth(.36,.30,Math.abs(x))*K.smooth(1.95,1.6,z)-.006*K.smooth(.03,.0,Math.abs(x))*K.smooth(1.9,1.6,z),drip:'chrome',mouth:[rect(-.72,.590,.72,.745,.014,1)],
 wheel:{tread:'road',rim:'cap',stuff:'rim',hub:'cap',capStuff:'iron',dish:.18,n:12},
 under:{kind:'uni',awd:0,engine:{n:4,cover:'cover',coverHex:0x8a2c22,air:'round',airR:.13},box:{auto:0,L:.50},front:{kind:'sla',drive:0,ix:.28,sub:1},rear:{kind:'solid',spring:'coil',drive:1},pipe:{x:-.20,cat:.62,muffler:-.22,L:.34,rear:-1.86,tail:[-.52,.27,-2.24],stuff:'steel'},tank:[{at:[.24,.34,-.86],size:[.36,.16,.34]},{at:[-.24,.34,-.86],size:[.36,.16,.34]}],well:[.06,-1.86,.27]},
 in:{lip:0.585,sz:-0.245,rear:[{z:-.92,heads:0}],card:'vinyl',cardHex:0x9c5c2c,tunnel:[.13,.15],pillar:'inpaint',liner:'liner',visorHex:0x74492c,door:{stuff:'leather',hex:0xa9682f,arm:'vinyl',armHex:0x2f2d2c},mats:1,
  seat:{stuff:'leather',hex:0xb8753a,side:'leather',sideHex:0xa5662f,pipes:3,seam:0xd8a468,fold:0x7d4a20,w:.53,back:.62,bolster:.08},
  dash:{h:.30,topHex:0x2d2c2b,stuff:'hard',hex:0x363433,cluster:{w:.44,h:.150,hood:.040,out:.050,kind:'twin',max:200,r:.056},vents:[[-.68,-.02,.09,.065]],glove:[.26,-.115,.70,.010],
   list:[{t:'deck',x:.055,y:.090,w:.20,h:.050},{t:'deck',x:.055,y:.036,w:.20,h:.046},{t:'vents',x:.055,y:-.022,w:.22,h:.052},{t:'cubby',x:.50,y:.085,w:.44,h:.042},{t:'plate',x:.50,y:.045,w:.46,h:.012,stuff:'insilver'}]},
  wheel:{kind:'pad',hub:'pad',r:.200,t:.0135,badge:.018},mid:{w:.115,h:.18,hex:0x2f2d2c,gear:{ribs:5,s:1.05,h:.24,x:.0,z:.20,bootStuff:'inblack'},transfer:null,brake:{x:.05},cups:0}},
 within(k,s,r){if(k.far)return
  // Heater and wireless low on the console; a pair of woollen dice under the mirror.
  const z=r.dz-.030,y=r.dy-.30;k.on('hard',0x2f2d2c).box(.24,.20,.14,[-.0,y-.06,z+.07],.012);for(const [dy,kind] of [[-.005,0],[-.070,1]]){k.on('inblack').box(.205,.050,.010,[0,y+dy,z-.003],.003);if(kind){k.on('screenlit',0xc9862f).box(.080,.018,.002,[0,y+dy+.007,z-.0085],.001);k.on('hard2');for(let i=0;i<6;i++)k.box(.012,.008,.004,[-.04+i*.016,y+dy-.013,z-.009],.001)}else{k.on('mark').box(.10,.0016,.001,[0,y+dy+.010,z-.0085],.0003);k.box(.10,.0016,.001,[0,y+dy-.008,z-.0085],.0003);k.on('hard2');k.box(.010,.014,.012,[-.02,y+dy+.010,z-.012],.002);k.box(.010,.014,.012,[.03,y+dy-.008,z-.012],.002)}k.on('inblack');for(const q of [-.085,.085])k.at([q,y+dy,z-.008],[-Q,0,0],()=>k.lathe([[.014,0],[.012,.012],[0,.013]],14))}
  const m=s.screen(0,s.screen.len-.10),P=[[-.075,-.115,-.10,.3],[-.120,-.155,-.12,-.5]];for(const [x,dy,dz,a] of P){k.on('rope',0xe8e2d2).tube([[-.03,m[1]-.02,m[2]-.10],[x,m[1]+dy+.03,m[2]+dz]],.0014,4);k.at([x,m[1]+dy,m[2]+dz],[.35,a,.25],()=>{k.on('plate',0xe9e3d3).box(.056,.056,.056,[0,0,0],.012);k.on('black');const dot=(p,q)=>k.at(p,q,()=>k.lathe([[.0055,0],[0,.0006]],8));for(const [u,v] of [[-.014,-.014],[.014,.014],[0,0],[-.014,.014],[.014,-.014]])dot([u,v,-.0283],[-Q,0,0]);for(const [u,v] of [[-.014,-.014],[.014,.014],[0,0]])dot([.0283,u,v],[0,0,-Q]);for(const [u,v] of [[-.013,-.013],[.013,.013]])dot([-.0283,u,v],[0,0,Q])})}},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{x0:-.385,x1:.385,y0:.602,y1:.735,n:7,t:.007,d:.016,stuff:'grille',frame:'black',badge:.038,bo:.018});K.lamp(k,M,{kind:'box',x:.520,y:.668,w:.230,h:.132,o:-.010,ribs:9,ring:'chrome',yaw:.08});K.lens(k,M.nose,[[.645,.600],[.815,.602],[.815,.733],[.645,.735]],'amber',{o:.006,rib:.026,frame:'chrome'})
  // Two-storey bumper: bright above, dark below, with two horns.
  K.sweep(k,M.nose,1.04,[[0,.560],[.060,.560],[.092,.545],[.098,.520],[.094,.500],[0,.500]],'chrome',{y:.55});K.sweep(k,M.nose,1.04,[[0,.500],[.096,.500],[.100,.485],[.092,.450],[.060,.430],[0,.430]],'clad',{y:.55});for(const q of [1,-1]){const g=M.nose(.315*q,.49);k.on('rubber').box(.055,.160,.042,[g[0],.495,g[2]+.104],.012);k.on('chrome').box(.028,.150,.010,[g[0],.495,g[2]+.128],.004)}K.plate(k,s,[0,.482,s.nose+.108],0,0,.40,.092);K.skirt(k,s,M.nose,.90,.44,.33)
  if(!f)k.bone('hood',()=>{k.on('black');for(const q of [1,-1])for(let i=0;i<7;i++){const x=q*(.16+i*.036);k.box(.022,.005,.050,[x,s.hood(x,.88)[1]+.001,.88],.002)}})
  K.lid(k,s,{y0:.585,y1:s.edge(-2.2)-.022,bone:'gate',hinge:'top',swing:-1.1,x0:-.50,x1:.50});K.boot(k,s);K.rearlamp(k,M,.44,.755,[[.735,.845,'red'],[.668,.728,'amber'],[.605,.660,'clear']],{rib:.018,frame:'chrome'});K.sweep(k,T,1.08,[[0,.575],[.060,.575],[.092,.560],[.098,.535],[.094,.515],[0,.515]],'chrome',{y:.55});K.sweep(k,T,1.08,[[0,.515],[.096,.515],[.100,.500],[.092,.465],[.060,.445],[0,.445]],'clad',{y:.55});K.skirt(k,s,T,.86,.47,.34);k.bone('gate',()=>{K.plate(k,s,[0,.690,s.dish(0,.690)-.008],Math.PI);K.script(k,s,'BERLINE',.30,.850,.026,'chrome');K.emblem(k,s,0,.850,.026)})
  K.strip(k,s,1.86,-2.12,[[0,.590],[.012,.585],[.014,.566],[.011,.546],[0,.540]],'rubber');K.strip(k,s,1.86,-2.12,[[.009,.590],[.0145,.586],[.0145,.580],[.011,.577]],'chrome');K.sideword(k,s,'2.0 S',.92,.70,.022,'chrome')
  K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'mod',stuff:'trim',w:.165,h:.105,out:.12},handles:{kind:'bar'}});K.flaps(k,s,[1],{y0:.16,y1:.36,w:.18})
 }}
