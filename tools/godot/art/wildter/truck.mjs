// The truck put together. Everything of the game that needs its measures asks here (apply.mjs writes them out).
import {outside,glass,BACK} from './body.mjs'
import {inside} from './inside.mjs'
import {under,wheels} from './under.mjs'
/** The middle of the fifth wheel. */
export const SPARE=[-.26,.33,BACK-.145]
export function build(k,parts){if(parts.includes('outside')){outside(k);glass(k)}if(parts.includes('inside'))inside(k);if(parts.includes('under'))under(k);if(parts.includes('wheels'))wheels(k,SPARE)}
