// One car put together: its measures and its own pieces come from its file (w01.mjs …).
import {shape} from './shape.mjs'
import {shell} from './shell.mjs'
import {inside} from './inside.mjs'
import {under} from './under.mjs'
import {wheels} from './wheel.mjs'
import {header} from './tail.mjs'
import {Kit,MATS} from '../wildter/kit.mjs'
const OWN={...MATS,badge:[0x1c3550,.25,.2,'paint'],paint2:[0xe9dfc6,.24,0,'paint'],inpaint2:[0xcfc6ae,.4,0,'plain',1],clad:[0x34373a,.68,0],cloth:[0x6f7f6a,.9,0,'canvas',1],cloth2:[0x55624f,.92,0,'canvas',1],vinyl:[0x6b4a30,.5,0,'leather',1],soft:[0x2b2c2e,.62,0,'leather',1],hard:[0x3a3b3d,.55,0,'plain',1],hard2:[0x55565a,.5,0,'plain',1],screenlit:[0x1d3d52,.2,0,'dial',1],carpet:[0x3b3835,.95,0,'canvas',1],silver:[0xa8abac,.32,.55],insilver:[0xa8abac,.34,.55,'plain',1],pan:[0x736c60,.62,.1],engine:[0x6d7172,.5,.5],cover:[0x1d1e20,.5,0],reflector:[0xd9dcdd,.12,1]}
/** Every car has its own colours: they are put in the list of stuffs before it is built. */
function colours(c){for(const n in OWN)MATS[n]=[...OWN[n]];const P=c.colours??{};for(const n in P){const v=P[n];MATS[n]=Array.isArray(v)?v:[v,...OWN[n].slice(1)]}if(P.paint&&!P.inpaint)MATS.inpaint[0]=dim(MATS.paint[0],.86)}
const dim=(h,t)=>[16,8,0].reduce((o,s)=>o|Math.round((h>>s&255)*t)<<s,0)
export function build(k,c,parts=['body','inside','under','wheels']){
 colours(c);const s=shape(c);s.far=k.far;const info={s}
 if(parts.includes('body')){shell(k,s);c.body?.(k,s,info);header(k,s)}
 if(parts.includes('inside')){if(!s.glassF)shell(new Kit(k.far),s);const r=inside(k,s);info.r=r;info.eye=r.eye;info.look=[r.eye[0]*.62,r.eye[1]-.32,r.eye[2]+1];c.within?.(k,s,r)}
 if(parts.includes('under'))under(k,s,c)
 if(parts.includes('wheels'))wheels(k,s,c)
 return info
}
