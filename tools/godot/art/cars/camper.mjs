// What stands in a camper behind the seats, by the same hand as the camp's gear (../atelier.ts): cupboards of frame and
// panel on a dark plinth, with round knobs; a worktop with its bowl, tap and two rings; cushions with a welt; a made bed.
// Every piece fills the box it is given, so a car keeps the room that room.mjs measures in it.
import {pillow} from '../wildter/inside.mjs'
import {bend,lerp} from '../wildter/kit.mjs'
const {PI,round,min}=Math,Q=PI/2
/** Two colours, t of the way from a to b. */
export const blend=(a,b,t)=>{let o=0;for(const s of [16,8,0])o|=round(lerp(a>>s&255,b>>s&255,t))<<s;return o}
// The camp's own enamel, linen and wool (../atelier.ts E and C).
export const ENAMEL=0x3f5a4a,CREAM=0xe3d5b4,MADDER=0xa8432f,INDIGO=0x3b4f6b,WOOL=0xe9e3d3,BRASS=0xb08d4a
const knob=(k,p)=>k.on('inchrome',BRASS).lathe([[0,0],[.006,0],[.006,.008],[.012,.012],[.013,.018],[.008,.023],[0,.024]],10,p,[Q,0,0])
/** A door or a drawer's face at z = zf: four rails round a field set back. */
function front(k,x0,x1,y0,y1,zf,wood,field){const w=x1-x0,h=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2,s=min(.042,w*.16,h*.3)
 k.on('inwood',field).box(w-s*1.2,h-s*1.2,.008,[cx,cy,zf+.003],.002);k.on('inwood',wood);for(const q of [-1,1]){k.box(s,h,.016,[cx+q*(w-s)/2,cy,zf+.008],.005);k.box(w-s*2+.004,s,.016,[cx,cy+q*(h-s)/2,zf+.008],.005)}}
/** A kettle of enamel, its foot at p. */
export function kettle(k,p,hex=ENAMEL,yaw=.5){k.at(p,[0,yaw,0],()=>{k.on('plate',hex).lathe([[0,0],[.058,0],[.066,.006],[.070,.030],[.064,.075],[.046,.098],[.030,.104],[.030,.108],[0,.108]],16);k.on('inblack').lathe([[0,.108],[.012,.108],[.014,.118],[.008,.126],[0,.127]],8)
 k.on('plate',hex).tube([[.058,.040,0],[.085,.070,0],[.102,.098,0]],.011,7);k.on('inblack').tube(bend([[-.050,.090,0],[-.060,.160,0],[.040,.165,0],[.045,.100,0]],.03),.006,6)})}
/** A mug of enamel with a dark rim. */
export function mug(k,p,hex=CREAM,yaw=0){k.at(p,[0,yaw,0],()=>{k.on('plate',hex).lathe([[0,0],[.034,0],[.037,.004],[.038,.074],[.034,.074],[.033,.010],[0,.010]],12);k.on('inblack').lathe([[.0385,.071],[.0385,.076],[.034,.076]],12);k.on('plate',hex).tube(bend([[.036,.060,0],[.066,.058,0],[.066,.020,0],[.036,.018,0]],.016),.005,6)})}
/** A cupboard: w along its doors, h high with its top, d deep; the middle of its foot at c; its doors look along +z turned by yaw.
 *  sink, hob, pot: where along it (from its middle) the bowl, the two rings and a kettle stand. */
export function cupboard(k,c,[w,h,d],{yaw=0,wood=0xa07a4c,top=0xcfc6b0,doors=3,drawers=1,sink,hob,pot,mugs,kick=.065}={}){
 const f=k.far,zf=d/2,dark=blend(wood,0x2a1c12,.55),field=blend(wood,0xdcc096,.16),H=h-.035
 k.at(c,[0,yaw,0],()=>{
  k.on('inwood',dark).box(w-.03,kick,d-.05,[0,kick/2,-.015],.004);k.on('inwood',wood).box(w,H-kick,d,[0,kick+(H-kick)/2,0],.010);k.on('hard2',top).box(w+.016,.035,d+.022,[0,H+.0175,.008],.012)
  if(f)return
  k.box(w,.05,.014,[0,h+.025,-d/2+.007],.005) // the upstand against the wall
  const dw=w/doors,y0=kick+.012,y1=H-.012,yd=drawers?y1-.105:y1
  for(let i=0;i<doors;i++){const x0=-w/2+i*dw+.008,x1=x0+dw-.016;front(k,x0,x1,y0,yd-(drawers?.012:0),zf,wood,field);knob(k,[i%2?x0+.05:x1-.05,yd-.075,zf+.016]);if(drawers){front(k,x0,x1,yd,y1,zf,wood,field);knob(k,[(x0+x1)/2,(yd+y1)/2,zf+.016])}}
  if(sink!=null){k.on('steel').lathe([[0,.0015],[.022,.0015],[.024,.004],[.100,.004],[.118,.013],[.134,.015],[.140,.011],[.140,0]],20,[sink,h,0]);k.on('inblack').lathe([[0,.0022],[.020,.0022]],10,[sink,h,0])
   const z=-d/2+.055;k.on('inchrome').tube(bend([[sink,h,z],[sink,h+.17,z],[sink,h+.17,z+.105],[sink,h+.135,z+.110]],.03),.009,8);k.lathe([[.016,0],[.016,.012],[.010,.018],[0,.018]],10,[sink,h,z]);k.box(.012,.010,.05,[sink+.035,h+.030,z+.005],.004)}
  if(hob!=null){k.on('steel').box(.44,.008,d-.14,[hob,h+.004,0],.004);for(const q of [-1,1]){const x=hob+q*.105;k.on('inblack').lathe([[0,.018],[.030,.018],[.034,.013],[.034,.008],[.058,.008],[.060,.012],[.064,.012],[.066,.008]],14,[x,h,0]);for(let a=0;a<4;a++)k.at([x,h+.022,0],[0,a*Q+Q/2,0],()=>k.box(.052,.006,.008,[.052,0,0],.002));k.lathe([[0,0],[.012,0],[.012,.012],[0,.014]],8,[x,h+.008,d/2-.105])}}
  if(pot!=null)kettle(k,[pot,h+(hob!=null?.025:0),0])
  for(const [i,x] of (mugs??[]).entries())mug(k,[x,h,-d/2+.075],i%2?ENAMEL:CREAM,.9+i)
 })}
/** A bench with its cushions: w across, the wood h high, the seat d deep; the middle of its foot at c; it looks along +z turned by yaw.
 *  back: the height of the cushion one leans on; scatter: the colour of a small one in the corner. */
export function settee(k,c,[w,h,d],{yaw=0,wood=0xa07a4c,cloth=0xb79a6a,back=.58,tilt=.16,n=3,scatter=MADDER,thick=.14}={}){
 const f=k.far,dark=blend(wood,0x2a1c12,.55),field=blend(wood,0xdcc096,.16)
 k.at(c,[0,yaw,0],()=>{
  k.on('inwood',dark).box(w-.03,.06,d-.05,[0,.03,-.015],.004);k.on('inwood',wood).box(w,h-.06,d,[0,.06+(h-.06)/2,0],.010)
  if(!f){const dw=w/2;for(let i=0;i<2;i++){front(k,-w/2+i*dw+.010,-w/2+(i+1)*dw-.010,.075,h-.015,d/2,wood,field);knob(k,[-w/2+(i+.5)*dw,h-.075,d/2+.016])}}
  k.on('cloth',cloth).at([0,h,0],[0,0,0],()=>pillow(k,w+.02,thick,d+.02,n))
  if(back)k.at([0,h+.07,-d/2+.01],[Q-tilt,0,0],()=>k.on('cloth',cloth).at([0,-.03,-back/2],[0,0,0],()=>pillow(k,w+.02,.12,back,n)))
  if(!f&&scatter)k.at([w/2-.19,h+thick+.138,-d/2+.135],[Q-.22,-.18,0],()=>k.on('cloth',scatter).at([0,0,0],[0,0,0],()=>pillow(k,.30,.09,.30,1,{r:.04})))
 })}
/** A made bed: a mattress w across, h thick and d long, the middle of its foot at c, the head to -z; a blanket with two stripes
 *  turned down, the sheet's fold and the pillows. */
export function bed(k,c,[w,h,d],{cloth=0x8d7650,linen=0xe4d9bd,blanket=MADDER,stripe=CREAM,pillows=2,fold=1}={}){
 const f=k.far
 k.at(c,[0,0,0],()=>{
  k.on('cloth',cloth).at([0,0,0],[0,0,0],()=>pillow(k,w,h,d,f?1:4,{r:.045,pipe:.006}))
  if(f)return
  k.on('cloth',blanket).box(w-.06,.036,d*.50,[0,h+.010,d*.21],.016);for(const q of [.07,.13])k.on('cloth',stripe).box(w-.056,.038,.024,[0,h+.010,d*.46-q],.007)
  k.on('liner',linen).box(w-.05,.030,.13,[0,h+.014,-d*.045],.014)
  for(let i=0;i<pillows;i++){const x=(i-(pillows-1)/2)*(w/pillows*.94);k.at([x,h-.004,-d/2+.20],[.14,i?-.06:.05,0],()=>k.on('liner',linen).at([0,0,0],[0,0,0],()=>pillow(k,min(.56,w/pillows*.84),.12,.32,1,{r:.05})))}
  if(fold)k.at([w/2-.26,h+.046,d/2-.20],[0,.12,0],()=>{k.on('cloth',WOOL).box(.40,.05,.28,[0,.025,0],.022);k.on('cloth',INDIGO).box(.404,.052,.03,[0,.025,.07],.008)}) // a wool throw, folded at the foot
 })}
/** The wood under a bed: a box with two drawers that look along +z turned by yaw. */
export function base(k,c,[w,h,d],{yaw=0,wood=0x8a6540,board=0}={}){const dark=blend(wood,0x2a1c12,.55),field=blend(wood,0xdcc096,.16)
 // The boards the mattress lies on reach from wall to wall, their front edge rounded.
 if(board){k.at(c,[0,yaw,0],()=>k.on('inwood',blend(wood,0xdcc096,.08)).box(board,.034,d+.02,[0,h-.017,0],.012));h-=.034}
 k.at(c,[0,yaw,0],()=>{k.on('inwood',dark).box(w-.03,.06,d-.05,[0,.03,-.015],.004);k.on('inwood',wood).box(w,h-.06,d,[0,.06+(h-.06)/2,0],.010);if(k.far)return
  for(let i=0;i<2;i++){front(k,-w/2+i*w/2+.012,-w/2+(i+1)*w/2-.012,.078,h-.018,d/2,wood,field);knob(k,[-w/2+(i+.5)*w/2,h*.55,d/2+.016])}})}
