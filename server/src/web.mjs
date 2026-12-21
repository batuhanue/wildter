// Serves the built game (vite dist) from the same server as the API, so the game opens on
// the server's own address too: one origin, no separate static host needed. Used where the
// usual web host cannot be reached. WEB_ROOT unset: nothing is served (API only).
import fs from 'node:fs'
import path from 'node:path'

const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
 '.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.ico':'image/x-icon',
 '.ktx2':'image/ktx2','.wav':'audio/wav','.m4a':'audio/mp4','.mp3':'audio/mpeg','.ogg':'audio/ogg','.txt':'text/plain; charset=utf-8',
 '.webmanifest':'application/manifest+json','.woff2':'font/woff2'}

export function web(root){
 if(!root)return null
 const base=path.resolve(root)
 if(!fs.existsSync(path.join(base,'index.html'))){console.warn('WEB_ROOT has no index.html:',base);return null}
 // Returns true when it answered the request.
 return function serve(req,res,pathname){
  if(req.method!=='GET'&&req.method!=='HEAD')return false
  let rel
  try{rel=decodeURIComponent(pathname)}catch{return false}
  if(rel.endsWith('/'))rel+='index.html'
  const file=path.join(base,rel)
  if(file!==base&&!file.startsWith(base+path.sep))return false
  let stat
  try{stat=fs.statSync(file)}catch{return false}
  if(!stat.isFile())return false
  const ext=path.extname(file).toLowerCase()
  // Hashed build output never changes; everything else is checked on each visit.
  const immutable=rel.startsWith('/assets/')&&ext!=='.html'
  res.writeHead(200,{'Content-Type':TYPES[ext]??'application/octet-stream','Content-Length':stat.size,
   'Cache-Control':immutable?'public, max-age=31536000, immutable':'no-cache',
   'X-Content-Type-Options':'nosniff'})
  if(req.method==='HEAD'){res.end();return true}
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  return true
 }
}
