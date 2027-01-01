// Everything made by one hand (atelier.ts), by the name the game knows it under.
import * as camp from './made_camp.ts'
import * as kitchen from './made_kitchen.ts'
import * as village from './made_village.ts'
import * as farm from './made_farm.ts'
import * as road from './made_road.ts'
import * as tools from './made_tools.ts'
import * as work from './made_work.ts'
const rename:Record<string,string>={axe_:'axe'},skip=new Set(['lantern','axe','churn','crate','shingles','hung','wheel'])
const take=(m:Record<string,unknown>)=>Object.fromEntries(Object.entries(m).filter(([k,v])=>typeof v==='function'&&!skip.has(k)).map(([k,v])=>[rename[k]??k,v]))
export const HAND:Record<string,(()=>import('three').BufferGeometry[][])&{dims?:[number,number,number]}>={...take(camp),...take(kitchen),...take(village),...take(farm),...take(road),...take(tools),...take(work)} as never
