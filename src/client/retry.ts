// Asset downloads on a flaky connection (a phone on mobile data, a cold CDN edge) fail now
// and then; one failed request used to leave a model or texture missing for the whole run.
export async function retry<V>(load:()=>Promise<V>,tries=4,wait=700):Promise<V>{
 for(let i=1;;i++){
  try{return await load()}
  catch(error){
   if(i>=tries)throw error
   console.warn('Retrying asset load',i,error)
   await new Promise(r=>setTimeout(r,wait*i))
  }
 }
}
