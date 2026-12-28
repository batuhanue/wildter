// The truck put together. Everything of the game that needs its measures asks here (apply.mjs writes them out).
import {outside,glass,SPARE} from './body.mjs'
import {inside} from './inside.mjs'
import {under,wheels} from './under.mjs'
export {SPARE}
export function build(k,parts){if(parts.includes('outside')){outside(k);glass(k)}if(parts.includes('inside'))inside(k);if(parts.includes('under'))under(k);if(parts.includes('wheels'))wheels(k,SPARE)}
