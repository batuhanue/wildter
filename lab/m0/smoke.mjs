import {smoke} from './harness.mjs'
for(const mode of ['ws','colyseus'])await smoke(mode)
