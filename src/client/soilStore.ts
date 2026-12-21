import {RUT,Ruts} from '../simulation/ruts.ts'
import {config} from '../simulation/core.ts'

// One record per changed 32 m tile. A moving window bounds the resident set.
// GPU uploads never consume the save queue. Pending writes survive transaction errors.
export function soilStore(ruts:Ruts,signal:AbortSignal){
 let db:IDBDatabase|undefined,failed=false,writing=false
 const loaded=new Set<string>(),loading=new Set<string>()
 let wanted=new Set<string>(),last='',saved=0
 const error=()=>{
  if(!failed)console.warn('Zemin kaydı kullanılamıyor. İzler bu oturumda korunacak.')
  failed=true
 }
 try{
  const req=indexedDB.open('wildter.soil.valley.'+config.seed+'.v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('tiles')
  req.onsuccess=()=>{
   if(signal.aborted){req.result.close();return}
   db=req.result;last=''
   db.onversionchange=()=>{db?.close();error()}
  }
  req.onerror=error;req.onblocked=error
 }catch{error()}
 function read(){
  if(!db||failed)return
  const keys=[...wanted].filter(k=>!loaded.has(k)&&!loading.has(k))
  if(!keys.length)return
  try{
   const tx=db.transaction('tiles')
   tx.onabort=error
   for(const k of keys){
    loading.add(k)
    const req=tx.objectStore('tiles').get(k)
    req.onsuccess=()=>{
     loading.delete(k)
     if(signal.aborted||!wanted.has(k)&&!ruts.pending.has(k))return
     if(req.result!==undefined&&!ruts.restore(k,req.result)){error();return}
     loaded.add(k)
    }
   }
  }catch{error()}
 }
 function flush(){
  if(!db||failed||writing||!ruts.pending.size)return
  const keys=[...ruts.pending].filter(k=>loaded.has(k))
  if(!keys.length)return
  try{
   const tx=db.transaction('tiles','readwrite')
   writing=true
   tx.oncomplete=()=>{writing=false}
   tx.onabort=()=>{writing=false;for(const k of keys)ruts.pending.add(k);error()}
   for(const k of keys){
    const data=ruts.pack(k),store=tx.objectStore('tiles')
    if(data.length)store.put(data,k)
    else store.delete(k)
    ruts.pending.delete(k)
   }
  }catch{for(const k of keys)ruts.pending.add(k);error()}
 }
 window.addEventListener('pagehide',flush,{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()},{signal})
 signal.addEventListener('abort',()=>{flush();db?.close()},{once:true})
 return (x:number,z:number,now:number)=>{
  if(!db||failed)return
  const i=Math.floor(x/RUT.tile),j=Math.floor(z/RUT.tile),key=Ruts.key(i,j)
  if(last!==key||now-saved>1500){
   last=key;wanted=new Set<string>()
   for(let a=i-3;a<=i+3;a++)for(let b=j-3;b<=j+3;b++)wanted.add(Ruts.key(a,b))
   for(const k of ruts.pending)wanted.add(k)
   read()
   flush();saved=now
   if(!writing)for(const k of loaded)if(!wanted.has(k)){ruts.evict(k);loaded.delete(k)}
  }
 }
}
