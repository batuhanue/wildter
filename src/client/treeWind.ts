import * as T from 'three'

// What the wind needs to know of a tree, worked out once from its model: which points belong to one bough,
// so that a bough rides up and down as one piece instead of the crown wobbling like jelly. Four small numbers
// a point (attribute aBough, `_WT_WIND` in the notes): how far out it is, when its bough moves, how loose its
// leaves are, and one spare. The phone build bakes the same numbers (tools/godot/page.ts).

/** When a bough at this side and height of the crown moves, 0..1 round the clock. Neighbours answer one another,
 *  and the same bough of the near and the far model gets the same answer. */
export const turnOf=(x:number,y:number,z:number)=>{const a=Math.atan2(z,x),p=a/(2*Math.PI)+y*1.7+.11*Math.sin(3*a+y*9);return p-Math.floor(p)}

/** g: a tree in its unit box (x and z -0.5..0.5, y 0..1). */
export function boughs(g:T.BufferGeometry){
 const p=g.getAttribute('position'),n=p.count,ix=g.index,m=ix?ix.count:n,at=(i:number)=>ix?ix.getX(i):i
 // Points at the same place are one, whatever their normals and paint.
 const seen=new Map<string,number>(),own=new Int32Array(n),up:number[]=[]
 for(let i=0;i<n;i++){
  const k=Math.round(p.getX(i)*2000)+'/'+Math.round(p.getY(i)*4000)+'/'+Math.round(p.getZ(i)*2000);let q=seen.get(k)
  if(q===undefined){q=up.length;seen.set(k,q);up.push(q)}own[i]=q
 }
 const root=(q:number)=>{while(up[q]!==q)q=up[q]=up[up[q]];return q}
 for(let i=0;i+2<m;i+=3){const a=root(own[at(i)]);up[root(own[at(i+1)])]=a;up[root(own[at(i+2)])]=a}
 type Piece={x:number,y:number,z:number,n:number,lo:number,hi:number,near:number,far:number}
 const pieces=new Map<number,Piece>()
 for(let i=0;i<n;i++){
  const r=root(own[i]),x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x,z);let q=pieces.get(r)
  if(!q)pieces.set(r,q={x:0,y:0,z:0,n:0,lo:1,hi:0,near:1,far:0})
  q.x+=x;q.y+=y;q.z+=z;q.n++;q.lo=Math.min(q.lo,y);q.hi=Math.max(q.hi,y);q.near=Math.min(q.near,d);q.far=Math.max(q.far,d)
 }
 const out=new Uint8Array(n*4),byte=(v:number)=>Math.max(0,Math.min(255,Math.round(v*255)))
 for(let i=0;i<n;i++){
  const q=pieces.get(root(own[i]))!,x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x,z)
  const cx=q.x/q.n,cy=q.y/q.n,cz=q.z/q.n
  // A bough hangs out to one side. The stem, a whole crown in one piece and a skirt of needles round the stem
  // have no side of their own: there each point answers for its place, in one flowing wave.
  const bough=q.hi-q.lo<.45&&Math.hypot(cx,cz)>.3*q.far&&q.far>.08
  const reach=Math.max(0,Math.min(1,(d-.035)/.465)),turn=bough?turnOf(cx,cy,cz):turnOf(x,y,z)
  out[i*4]=byte(reach);out[i*4+1]=byte(turn)
  // Leaves are loose where the bough ends and along its sides.
  const c=Math.hypot(cx,cz)||1,aside=bough?Math.abs(x*cz-z*cx)/c:0
  out[i*4+2]=byte(reach*Math.min(1,.35+(bough?aside*7:.5)+.5*Math.max(0,reach-.5)))
 }
 g.setAttribute('aBough',new T.BufferAttribute(out,4,true))
 return g
}
