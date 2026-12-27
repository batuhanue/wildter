// Where things are on a car, for the hand and for the game: read off the finished model. In the car's own frame (hubs at y = -.43).
import {BONES} from '../wildter/kit.mjs'
const {min,max,abs}=Math,r3=v=>Math.round(v*1000)/1000
/** Where the driver's head is: back and down against the seat until the dials are no steeper than 36 degrees below the eye. */
function head([x,y,z],r){const g=[r.D[1]+r.dials.speed[1],r.D[2]+.03];for(let i=0;i<10&&Math.atan2(y-g[0],g[1]-z)>36*Math.PI/180;i++){z-=.01;y-=.006}return [x,y,z]}
export function spots(k,info,c){
 const s=info.s,r=info.r,D=.43+s.R,out=p=>[r3(p[0]),r3(p[1]-D),r3(p[2])],MOVE=/^(hub|spare|knuckle|link|axle|tent|poptop|awning|poles|cargo|cap|tie)/,B=k.t.filter(q=>!MOVE.test(BONES[q.b])&&q.m.name!=='glass')
 const top=(x0,x1,z0,z1)=>{let y=0;for(const q of B){const a=q.p;if(max(a[0][2],a[1][2],a[2][2])<z0||min(a[0][2],a[1][2],a[2][2])>z1||max(a[0][0],a[1][0],a[2][0])<x0||min(a[0][0],a[1][0],a[2][0])>x1)continue;y=max(y,a[0][1],a[1][1],a[2][1])}return y}
 const bottom=(x,z)=>{let y=9;for(const q of B)for(const p of q.p)if(abs(abs(p[0])-x)<.16&&abs(p[2]-z)<.14)y=min(y,p[1]);return y>2?s.sill-.1:y}
 let zf=-9,zb=9,wide=0,high=0;for(const q of B)for(const p of q.p){zf=max(zf,p[2]);zb=min(zb,p[2]);if(!/^door/.test(BONES[q.b]))wide=max(wide,abs(p[0]));high=max(high,p[1])}
 // The load lies in the bed, or on the roof: over the middle of it, on whatever stands highest there.
 const bed=c.tray??s.bedY,cab=s.C?.[0]?.[0]??-.9,lz=bed?(cab-.08+s.TAIL0)/2:max((s.A[1][0]+max(s.C?.[1]?.[0]??s.TAIL0,s.TAIL0+.1))/2,s.TAIL0+1.1),ly=bed?bed+.01:top(-.4,.4,lz-.55,lz+.55),jx=min(.56,s.hw*.62),jf=s.NOSE-.02,jb=s.TAIL0+.04
 const flank=abs(s.skin(...s.at(min(-.4,s.doors[0].b),.8))[0]),floor=bed??r.deckY,L=c.lift??0
 // The biggest glass of its kind on one side: where its glow hangs.
 const glow=(kind,on)=>{const m=new Map();for(const q of k.t)if(q.m.kind%16===kind&&q.p[0][0]>.05&&on(q.p[0][2])){const g=Math.floor(q.g),b=m.get(g)??m.set(g,[9,9,9,-9,-9,-9]).get(g);for(const p of q.p)for(let j=0;j<3;j++){b[j]=min(b[j],p[j]);b[j+3]=max(b[j+3],p[j])}}const b=[...m.values()].sort((a,b)=>(b[3]-b[0])*(b[4]-b[1])-(a[3]-a[0])*(a[4]-a[1]))[0];return b&&[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2]}
 return {head:out(glow(6,z=>z>0)??[.6,.75,zf-.1]),stop:out(glow(4,z=>z<s.TAIL0+.4)??[s.hw-.12,.8,s.TAIL0]),eye:out(head(info.eye,r)),fill:out(s.fill),shelf:out(bed?[-s.hw+.30,bed+.01,cab-.30]:[-.34,floor+.02,s.TAIL0+.16]),shown:!!bed,...(s.boot?{boot:true}:{}),boards:out(bed?[0,bed+.03,(cab+s.TAIL0)/2]:[.30,floor+.03,s.TAIL0+.5]),hook:out([0,c.winch??min(.80,(s.lowF??s.sill)+.10),zf+.02]),
  jack:[r3(jx),r3(bottom(jx,jf)-D),r3(jf),r3(bottom(jx,jb)-D),r3(-jb)],spare:out(k.spare?k.spare.at:[0,floor+.14,s.TAIL0+.45]),out:k.spare?.out??[0,1,0],carried:!!k.spare,load:out([0,ly,lz]),bed:!!bed,tip:out(s.tip??[-.45,.27,zb]),
  ends:[r3(zf),r3(zb)],wide:r3(wide),high:r3(high-D),flank:r3(flank),door:r3((s.doors[0].a+s.doors[0].b)/2),beam:out([0,s.beam??.75,zf-.02])}
}
