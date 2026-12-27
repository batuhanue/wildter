import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {filler:{p:[.95,.74,-.92]},
 id:'02',calm:1,brand:'Ironwood',name:'Workhorse 85',wb:2.90,hw:.845,R:.385,tw:.235,rr:.205,track:.735,colours:{paint:0xd07a1e,cloth:0x8a5630,soft:0x4a3324,hard:0x553c2b,liner:0xa8683a,carpet:0x3a2a20,rim:0x4a4744},
 nose:2.20,rear:[[.5,-2.40],[1.2,-2.40]],sill:.52,lowF:.70,lowB:.60,cab:[-.70],deck:'bed',noquarter:1,
 edge:[[2.18,1.10],[1.5,1.135],[.8,1.165],[0,1.17],[-.7,1.18],[-2.4,1.18]],rail:[[.3,1.70],[-.1,1.715],[-.7,1.70]],
 sec:[[.52,.035],[.66,.010],[.88,0],[.98,.0],[1.01,.014],[1.17,.025]],roll:[.03,.03,.010,.018],
 A:[[.68,1.165],[.20,1.69]],C:[[-.70,1.19],[-.60,1.68]],cr:.07,tr:.05,bow:.03,sb:.05,cb:.02,lip:.04,lipY:.03,tf:.03,tb:.0,tum:.095,dv:[.93],
 archF:[.50,.30,.975,.30,],archB:[.52,.32,.99,.30],nowell:[0,1],
 mouth:[rect(-.745,.80,.745,1.045,.012,1)],
 doors:[{a:.66,b:-.56,b2:-.54,sill:.57}],side:[],
 dome:.025,edgeH:.03,crown:.02,swell:(x,z)=>.02*K.smooth(.46,.40,Math.abs(x))*K.smooth(2.16,2.0,z),drip:'paint',cm:.09,
 wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.34,pcd:.062},
 under:{kind:'ladder',transfer:1,rail:.40,bedpan:0,engine:{type:'V',n:6,cover:'black',air:'round',airR:.135},front:{kind:'ttb',drive:'4',ix:.24,big:.10,off:-.14,sub:0},rear:{kind:'solid',spring:'leaf',leaf:.62},pipe:{x:-.24,cat:.30,muffler:-.55,tail:[-.55,.50,-2.18]},tank:{at:[.20,.42,-.35],size:[.26,.22,.70]},
  more(k,s,g){k.on('frame').box(.10,.09,1.0,[0,.02+g.over(0)-.14,1.45],.01)}},
 in:{sz:-.16,back:-.64,card:'vinyl',cardHex:0xa8602a,tunnel:[.17,.17],floor:'carpet',carpetHex:0x4a3526,pillar:'inpaint',liner:'liner',mats:1,door:{stuff:'vinyl',hex:0x9a5424},
  seat:{stuff:'leather',hex:0x8a5630,side:'leather',sideHex:0x74452a,pipes:5,seam:0xc08a56,w:.56,head:0,back:.66},
  dash:{h:.33,topHex:0x5a3b28,stuff:'inpaint',hex:0xa35c1e,under:'inblack',cluster:{w:.44,h:.16,hood:.02,kind:'twin',out:.02,stuff:'inwood',hex:0x3a2a20,rimHex:0x2f231b,max:160},vents:[[-.62,.06,.075,.05],[-.06,.075,.09,.055],[.62,.06,.10,.05]],
   list:[{t:'plate',x:.06,y:-.0,w:.34,h:.27,stuff:'hard',hex:0x4a3324},{t:'vents',x:-.055,y:.085,w:.10,h:.06,z:.008},{t:'radio',x:.06,y:-.075,w:.20,h:.055,z:.008},{t:'knobs',x:-.055,y:-.005,w:.08,h:.03,n:2,z:.008}]},
  wheel:{kind:'two',hub:'pad',r:.200,t:.013,stuff:'soft',rim:'soft'},mid:{box:0,gear:{x:.02,s:1.5,h:.36,lean:.03,z:.10,bootStuff:'inblack',knob:'inblack'},transfer:{x:-.12,h:.24,z:.08},brake:{kind:'dash'}}},
 body(k,s){
  const M=K.front(k,s)
  // One chromed frame holds the grille and both lamps, amber under them.
  K.grille(k,s,M,{x0:-.455,x1:.455,y0:.808,y1:1.037,kind:'egg',n:5,nv:12,t:.009,d:.03,stuff:'silver',frame:'chrome',badge:.048,bo:.012})
  K.lamp(k,M,{kind:'box',x:.60,y:.962,w:.215,h:.135,o:-.012,ribs:6,ring:'chrome'});K.lamp(k,M,{kind:'box',x:.60,y:.842,w:.215,h:.06,o:-.010,ribs:0,ring:'chrome',lens:'amber'})
  K.sweep(k,M.nose,.98,[[.0,.76],[.085,.76],[.125,.735],[.125,.70],[.112,.69],[.112,.655],[.125,.645],[.125,.615],[.09,.595],[.0,.595]],'bumper',{y:.80});K.plate(k,s,[0,.68,s.nose+.133],0,0,.36,.09)
  k.both(()=>{k.on('rust').box(.10,.05,.004,[.52,.655,s.nose+.104],.001)})
  // Cab's back, the platform behind it with its gear.
  K.cabback(k,s,{y0:.60});K.tray(k,s,{zf:-.80,zb:-2.45,w:.90,y:.86,h:.34,stuff:'iron',hex:0x55595a,ribs:3,posts:4,rack:1.78,rackBars:3})
  const y=.885;k.on('steel',0x6f7678).box(1.25,.36,.42,[-.05,y+.18,-1.06],.012);if(!k.far){k.on('black').box(.10,.03,.012,[-.05,y+.26,-1.275],.003);k.on('steel',0x7c8486).box(1.27,.018,.44,[-.05,y+.33,-1.06],.006)}K.jerry(k,[-.42,y,-1.52],{yaw:.3,hex:0xa3201c});K.jerry(k,[-.63,y,-1.56],{yaw:.1,hex:0x8e1d18})
  K.chain(k,[[.05,y+.03,-1.45],[.18,y+.16,-1.50],[.32,y+.05,-1.62],[.46,y+.02,-1.5],[.30,y+.03,-1.38]],{hex:0x8a5a2c,r:.022});K.coil(k,[.55,y,-1.85],{r:.17})
  // Lamps under the platform, bumper bar, hitch.
  k.both(()=>{for(const [x,c] of [[.62,'red'],[.75,'amber'],[.50,'clear']]){k.on('black').box(.115,.085,.03,[x,.765,-2.44],.005);k.on(c).box(.10,.07,.012,[x,.765,-2.458],.004)}});k.on('frame').box(1.5,.10,.06,[0,.62,-2.42],.01);K.plate(k,s,[0,.755,-2.468],Math.PI);K.hitch(k,-2.46,.62)
  K.strip(k,s,1.12,.72,[[0,.99],[.006,.985],[.006,.955],[0,.95]],'chrome');K.sideword(k,s,'WORKHORSE',.93,.90,.026,'chrome');K.flaps(k,s,[1],{y0:.34,y1:.72,w:.26})
  K.fit(k,s,{mirror:{kind:'arm',stuff:'chrome',w:.17,h:.125,out:.19,arm:'chrome'},handles:{kind:'bar'},panes:{trim:'seal'}})
 }
}
