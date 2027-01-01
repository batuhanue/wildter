import {both} from './hall.ts'
import {turned} from '../../../src/client/craft.ts'

// What grows by itself and is found on foot (K7). A model is a small troop of mushrooms, as they come up: one big, the
// others at its foot. Built at life size and set out at twice that (forage.mjs); one body only, they are too small
// to need a far one.
type Cap={r:number,h:number,stem:number,tall:number,cap:number,rim:number,gill:number,leg:number,dish?:number,ring?:boolean,dots?:boolean}
function one(c:Cap,x:number,z:number,k:number,lean:number,turn:number){
 const R=c.r*k,H=c.h*k,S=c.stem*k,T=c.tall*k,g=[]
 g.push(turned([[S*1.25,0],[S,T*.45],[S*.9,T]],6,c.leg,{vary:.05}))
 if(c.ring)g.push(turned([[S*.95,T*.72],[S*2.1,T*.6],[S*.95,T*.64]],6,c.leg,{vary:.03}))
 // Gills underneath, then the cap: a dome, or a shallow funnel with the rim rolled down.
 g.push(turned([[S*.9,T*.96],[R*.97,T+H*.12]],8,c.gill,{vary:.05}))
 const d=c.dish??0
 g.push(turned(d?[[R*.97,T+H*.1],[R,T+H*.42],[R*.82,T+H],[R*.42,T+H*(1-d*.55)],[0,T+H*(1-d)]]:[[R*.97,T+H*.1],[R,T+H*.34],[R*.8,T+H*.74],[R*.42,T+H*.95],[0,T+H]],8,(ring:number)=>ring<1?c.rim:c.cap,{vary:.07,wobble:.08}))
 if(c.dots)for(let i=0;i<5;i++){const a=i*2.4+turn,q=R*(.28+.12*(i%3)),y=T+H*(.93-.28*(q/R));g.push(turned([[.012*k,y-.004],[.014*k,y+.006*k],[0,y+.011*k]],4,0xf3ecdc,{vary:.02}).translate(Math.cos(a)*q,0,Math.sin(a)*q))}
 return g.map(m=>m.rotateY(turn).rotateZ(lean).translate(x,0,z))
}
const troop=(c:Cap,at:[number,number,number,number][])=>()=>[both(()=>at.flatMap(([x,z,k,lean],i)=>one(c,x,z,k,lean,i*1.9)))()[0]]
/** Saffron milk caps under the conifers, orange funnels with a paler rolled rim. */
export const mushroom_pine=troop({r:.062,h:.03,stem:.014,tall:.05,cap:0xd0702c,rim:0xe59a54,gill:0xe2924a,leg:0xe4a66a,dish:.5},[[-.02,.01,1,.08],[.1,-.07,.72,-.16],[-.11,-.06,.58,.2],[.06,.09,.46,-.1]])
/** Field mushrooms in the grazed grass, white domes on short legs, pink-brown underneath. */
export const mushroom_field=troop({r:.05,h:.04,stem:.013,tall:.034,cap:0xf1eadb,rim:0xe6dcc8,gill:0x9c7464,leg:0xe9e0cf},[[0,0,1,.05],[.09,.06,.74,-.12],[-.09,.05,.62,.14],[-.03,-.09,.5,0]])
/** Fly agarics by the birches: a red cap with white warts, a white leg with its skirt. Not for the pan. */
export const mushroom_fly=troop({r:.06,h:.042,stem:.014,tall:.095,cap:0xc4321f,rim:0xd4472b,gill:0xf0e9da,leg:0xefe8d8,ring:true,dots:true},[[-.03,0,1,.04],[.09,.05,.66,-.14],[-.02,-.09,.42,.1]])
