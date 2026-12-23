// Trees for the map seen from far up: some forty facets each and none underneath, in the unit box the real models use, so
// they stand on the same matrices. Shape and colours follow the full models; the map changes to those when
// the eye comes down (overview.ts).
import * as T from 'three'

type Ring=[y:number,r:number,shade:number]
/** A body of rings round the trunk, closed at the top; every other corner a little further out. */
function body(out:number[],col:number[],hex:number,rings:Ring[],sides:number,turn=0,rough=.12){
 const c=new T.Color(hex),at=([y,r]:Ring,i:number)=>{const a=(i%sides)/sides*Math.PI*2+turn,q=r*(1+((i%sides)%2?-rough:rough));return [Math.cos(a)*q,y,Math.sin(a)*q]}
 const tri=(p:number[],q:number[],r:number[],s:number)=>{out.push(...p,...q,...r);for(let k=0;k<3;k++)col.push(c.r*s,c.g*s,c.b*s)}
 for(let k=1;k<rings.length;k++)for(let i=0;i<sides;i++){
  const a=at(rings[k-1],i),b=at(rings[k-1],i+1),d=at(rings[k],i),e=at(rings[k],i+1),s=rings[k][2]*(.94+.12*((i*7+k*3)%5)/4)
  tri(a,d,b,s)
  if(rings[k][1]>0)tri(b,d,e,s)
 }
}
const GREEN:Record<string,number>={spruce:0x4d5a2a,fir:0x47572f,scots_pine:0x55642f,larch:0x8b8a38,birch:0x7f8f42,birch_bent:0x7f8f42,oak:0x4f6129}
const BARK:Record<string,number>={spruce:0x4a3a28,fir:0x4a3a28,scots_pine:0x7d5136,larch:0x5a4530,birch:0xb9b4a2,birch_bent:0xb9b4a2,oak:0x54432f}
export function mapTree(id:string){
 const p:number[]=[],c:number[]=[],g=GREEN[id],b=BARK[id]
 if(id==='spruce'||id==='fir'||id==='larch'){
  const w=id==='larch'?.4:.46
  body(p,c,g,[[.1,w,.62],[.48,w*.38,.9]],6)
  body(p,c,g,[[.37,w*.74,.74],[.71,w*.25,1.05]],6,.5)
  body(p,c,g,[[.63,w*.48,.86],[1,0,1.2]],6,1)
  body(p,c,b,[[0,.045,.8],[.14,.04,.8]],3,0,0)
 }else if(id==='scots_pine'){
  body(p,c,b,[[0,.05,.75],[.72,.032,1.05]],4,0,0)
  body(p,c,g,[[.6,.3,.66],[.72,.27,.92],[.78,0,1.05]],6,.4,.22)
  body(p,c,g,[[.75,.44,.72],[.88,.36,1],[.99,0,1.2]],7,0,.2)
 }else{
  const low=id==='oak'?.26:.3
  body(p,c,b,[[0,.05,.9],[low+.12,.036,1]],3,0,0)
  body(p,c,g,[[low+.08,.34,.7],[low+.38,.46,.95],[low+.6,.26,1.12],[.99,0,1.2]],7,0,.16)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.computeVertexNormals()
 return geo
}
