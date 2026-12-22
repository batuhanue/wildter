// How much lighter than its own texture each plant is drawn, linear, measured against the design
// pictures. Used by the web scenery, the far-forest cards and the phone build's bake.
const NEEDLE=[1.75,1.62,1.25],LEAF=[1.12,1.24,1.02]
const GAIN:Record<string,number[]>={spruce:NEEDLE,fir:NEEDLE,scots_pine:NEEDLE,larch:LEAF,birch:LEAF,birch_bent:LEAF,oak:LEAF,fern_plant:[1.3,1.3,1],camp_tent:[1.22,1.22,1.45],tall_grass:[1.2,1.2,.95]}
export function tone<C extends {r:number,g:number,b:number}>(id:string,c:C){const k=GAIN[id];if(k){c.r*=k[0];c.g*=k[1];c.b*=k[2]}return c}
