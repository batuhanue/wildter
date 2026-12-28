// A high-resolution periodic height field projected onto flat UV charts.
// Only the downsampled normal, tone and packed surface response ship.
const byte=x=>Math.round(255*Math.max(0,Math.min(1,x)))
const rough=[.88,.57,.79,.49]
export function relief(layer,n,h,tone,scale,normal,orm){
 const N=2*n,mask=N-1
 if((N&mask)||h.length!==N*N)throw Error('Expected a square power of two, twice the output size')
 const at=(x,y)=>h[(x&mask)+N*(y&mask)]
 // Sample the horizon at short and long baselines. No shadows painted into the diffuse colour.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const X=2*x,Y=2*y
  let nx=0,ny=0,nz=0,t=0
  for(let j=Y;j<Y+2;j++)for(let i=X;i<X+2;i++){
   const u=(at(i-1,j)-at(i+1,j))*scale,v=(at(i,j-1)-at(i,j+1))*scale
   const inv=1/Math.sqrt(1+u*u+v*v)
   nx+=u*inv;ny+=v*inv;nz+=inv;t+=tone(j*N+i)*.25
  }
  const l=Math.sqrt(nx*nx+ny*ny+nz*nz),p=layer*n*n+x+y*n
  normal[p*3]=byte(.5+.5*nx/l)
  normal[p*3+1]=byte(.5+.5*ny/l)
  normal[p*3+2]=byte(.5*t)
  const z=at(X,Y)
  let occ=0,curve=0
  for(let d=0;d<8;d++){
   const a=[1,1,0,-1,-1,-1,0,1][d],b=[0,1,1,1,0,-1,-1,-1][d]
   const short=z-at(X+a*2,Y+b*2),long=z-at(X+a*9,Y+b*9)
   const slope=Math.max(0,-short*.5,-long/9)*scale
   occ+=slope/Math.sqrt(1+slope*slope)
   curve+=(short+.45*long)*scale
  }
  const c=Math.tanh(curve*.31),cavity=occ/8
  orm[p*4]=byte(1-.68*cavity)
  orm[p*4+1]=byte(rough[layer]+.21*cavity-.095*c+(1-t)*.17)
  orm[p*4+2]=byte(layer===3?.65+.24*c-.5*cavity:0)
  orm[p*4+3]=byte(.5+.5*c)
 }
}
