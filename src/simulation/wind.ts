/** The same gust on the processor, for sound and loose things. */
export function windAt(x:number,z:number,t:number){
 const a=x*.872+z*.49,c=z*.872-x*.49
 const g=Math.max(0,Math.min(1,(.46+.34*Math.sin(a*.082-t*.78+1.9*Math.sin(c*.034+t*.06))+.2*Math.sin(a*.19-t*1.4+c*.12))*(.74+.34*Math.sin(a*.012-t*.17+c*.009))))
 return g*g*(3-2*g)
}
