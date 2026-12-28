// Signed dihedral angles, measured on the authored panels before UV splits.
// Only faces sharing an edge on the same moving part may exchange wear.
// Planar triangulation, free borders and non-manifold joins remain neutral.
export function paintCurvature(triangles){
 const seams=new Map(),out=new Map()
 for(const face of triangles){
  if(face.m.kind!==1||face.fine||face.w)continue
  const [a,b,c]=face.p
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const len=Math.hypot(...n)
  if(len<1e-10)continue
  const keys=face.p.map(p=>p.map(x=>Math.round(x*20000)).join(','))
  const f={n:n.map(x=>x/len),face,mask:[0,0,0]}
  out.set(face,f.mask)
  for(let i=0;i<3;i++){
   const j=(i+1)%3,x=keys[i],y=keys[j]
   if(x===y)continue
   const key=face.b+':'+(x<y?x+'/'+y:y+'/'+x)
   const edge=seams.get(key)
   if(!edge)seams.set(key,[[f,i,x<y]])
   else edge.push([f,i,x<y])
  }
 }
 for(const edge of seams.values()){
  if(edge.length!==2)continue
  const [[a,i,fw],[b,j,bw]]=edge
  if(fw===bw)continue
  const cosine=a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2]
  if(cosine>.996||cosine<-.65)continue
  const point=a.face.p[i],opposite=b.face.p[(j+2)%3]
  const side=a.n.reduce((s,x,k)=>s+x*(point[k]-opposite[k]),0)
  const strength=Math.sign(side)*Math.min(1,Math.sqrt((1-cosine)*1.35))
  for(const [f,k] of edge)for(const m of [k,(k+1)%3]){
   if(Math.abs(strength)>Math.abs(f.mask[m]))f.mask[m]=strength
  }
 }
 return out
}
