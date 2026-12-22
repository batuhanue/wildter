// A boulder's collision shape for its width, height and depth, foot at y 0: a wheel climbs its
// shoulder instead of meeting the wall of a box. godot/scripts/ground.gd builds the same one.
const RINGS=[[.47,.22],[.37,.62],[.16,.93]]
export function rockHull(w:number,h:number,d:number){
 const p=new Float32Array(RINGS.length*8*3)
 let n=0
 for(const [r,y] of RINGS)for(let i=0;i<8;i++){const a=i*Math.PI/4;p[n++]=Math.cos(a)*r*w;p[n++]=y*h;p[n++]=Math.sin(a)*r*d}
 return p
}
