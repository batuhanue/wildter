import * as T from 'three'
import {Facets} from './campModels.ts'

// The walker's own forearms in fingerless gloves, in the camera's frame (metres, -Z ahead).
// Flat facets like the rest of the world: tapered six-sided limbs along the bones.
type P=[number,number,number]
const SLEEVE=0x5d6138,FOLD=0x4c5030,GLOVE=0x33322f,STRAP=0x45433d,SKIN=0xb98058
interface Ring{at:T.Vector3,side:T.Vector3,up:T.Vector3,w:number,h:number}
function limb(f:Facets,rings:Ring[],colours:number[],flip:number,sides=7){
 const pt=(r:Ring,i:number):P=>{const a=i/sides*Math.PI*2,c=Math.cos(a)*r.w,s=Math.sin(a)*r.h;return [flip*(r.at.x+r.side.x*c+r.up.x*s),r.at.y+r.side.y*c+r.up.y*s,r.at.z+r.side.z*c+r.up.z*s]}
 const face=(a:P,b:P,c:P,hex:number)=>flip>0?f.tri(a,b,c,hex,.06):f.tri(a,c,b,hex,.06)
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<sides;i++){
  const a=pt(rings[k],i),b=pt(rings[k],i+1),c=pt(rings[k+1],i+1),d=pt(rings[k+1],i)
  face(a,c,b,colours[k]);face(a,d,c,colours[k])
 }
 const e=rings.at(-1)!,o:P=[flip*e.at.x,e.at.y,e.at.z];for(let i=0;i<sides;i++)face(o,pt(e,i+1),pt(e,i),colours.at(-1)!)
}
/** One arm; the right is the left mirrored with its own bend, so the pair never looks stamped. */
function arm(f:Facets,flip:number,elbow:T.Vector3,wrist:T.Vector3,ahead:T.Vector3,back:T.Vector3,curl:number){
 const d=ahead.clone().normalize(),n=back.clone().addScaledVector(d,-back.dot(d)).normalize(),s=d.clone().cross(n)
 const l=wrist.clone().sub(elbow).normalize(),lu=n.clone().addScaledVector(l,-n.dot(l)).normalize(),ls=l.clone().cross(lu),L=wrist.distanceTo(elbow)
 const ring=(at:T.Vector3,side:T.Vector3,up:T.Vector3,w:number,h:number):Ring=>({at,side,up,w,h}),on=(k:number)=>elbow.clone().addScaledVector(l,L*k)
 limb(f,[ring(on(-.3),ls,lu,.068,.062),ring(on(.2),ls,lu,.062,.056),ring(on(.45),ls,lu,.056,.052),ring(on(.66),ls,lu,.05,.046),ring(on(.71),ls,lu,.055,.05),ring(on(.8),ls,lu,.05,.045)],[SLEEVE,SLEEVE,FOLD,SLEEVE,FOLD],flip,8)
 const at=(a:number,b:number,c:number)=>wrist.clone().addScaledVector(d,a).addScaledVector(s,b).addScaledVector(n,c)
 // Glove: cuff, wrist strap, then the back of the hand widening to a ridge of knuckles.
 limb(f,[ring(on(.72),ls,lu,.036,.032),ring(at(-.012,0,0),s,n,.034,.028),ring(at(.012,0,.001),s,n,.037,.029),ring(at(.05,.002,.004),s,n,.047,.031),ring(at(.082,0,.004),s,n,.048,.027),ring(at(.1,0,-.004),s,n,.044,.018)],[GLOVE,STRAP,GLOVE,GLOVE,GLOVE],flip,9)
 // A finger bends towards the palm: about the hand's own cross axis.
 const finger=(base:T.Vector3,dir:T.Vector3,axis:T.Vector3,len:number[],bend:number[],r:number,cloth:number)=>{
  const rings:Ring[]=[],col:number[]=[],p=base.clone(),v=dir.clone()
  const add=(k:number)=>rings.push(ring(p.clone(),axis,axis.clone().cross(v).normalize(),r*k,r*k))
  add(1);len.forEach((q,i)=>{v.applyAxisAngle(axis,-bend[i]);p.addScaledVector(v,q);add([1.02,.94,.82][i]);col.push(i<cloth?GLOVE:SKIN)})
  p.addScaledVector(v,r*.55);add(.5);col.push(SKIN);limb(f,rings,col,flip,7)
 }
 const long=[.98,1.06,1,.8]
 for(let i=0;i<4;i++){
  const k=long[i],dir=d.clone().addScaledVector(s,(1.5-i)*.05).normalize()
  finger(at(.086,.0345-.0232*i,.003-(i===3?.004:0)),dir,s,[.036*k,.03*k,.023*k],[curl*(.75+.12*i),curl*(1.25+.1*i),curl*.9],.0134*(i===3?.88:1),1)
 }
 // The thumb leaves the side of the palm and closes towards the first finger.
 const td=d.clone().multiplyScalar(.72).addScaledVector(s,.62).addScaledVector(n,-.32).normalize(),ta=n.clone().addScaledVector(td,-n.dot(td)).normalize().cross(td).negate()
 finger(at(.012,.026,-.008),td,ta,[.046,.034,.026],[0,.18,.25],.0165,1)
}
export function hands(){
 const f=new Facets(515)
 arm(f,1,new T.Vector3(-.4,-.47,-.3),new T.Vector3(-.225,-.262,-.5),new T.Vector3(.78,.42,-.46),new T.Vector3(-.45,.75,.48),.52)
 arm(f,-1,new T.Vector3(-.42,-.5,-.3),new T.Vector3(-.25,-.285,-.5),new T.Vector3(.72,.46,-.5),new T.Vector3(-.5,.72,.46),.46)
 return f.done()
}
