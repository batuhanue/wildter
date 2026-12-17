import {generate,type Job} from './tiles.ts'
self.onmessage=({data}:MessageEvent<Job>)=>{
 const start=performance.now()
 const payload=generate(data.tile)
 self.postMessage({...data,...payload,ms:performance.now()-start},{transfer:[payload.position.buffer,payload.color.buffer]})
}
