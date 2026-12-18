import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {assets,root} from './audio-check.mjs'
const clips=assets.filter(a=>a.kind!=='reference')
export async function serve(port=5188){
 const origin='http://127.0.0.1:'+port
 const server=await createServer({server:{host:'127.0.0.1',port,strictPort:true,cors:false,fs:{strict:true}},plugins:[{
  name:'local-i6',
  configureServer(v){
   v.middlewares.use('/__i6',(req,res)=>{
    if(req.headers.host!=='127.0.0.1:'+port||req.headers['sec-fetch-site']!=='same-origin'||req.method!=='GET'){
     res.writeHead(403).end();return
    }
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    if(req.url==='/index'){
     res.setHeader('Content-Type','application/json');res.end(JSON.stringify(clips));return
    }
    const clip=clips.find(a=>'/'+a.path===req.url)
    if(!clip){res.writeHead(404).end();return}
    res.setHeader('Content-Type',clip.kind==='loop'?'audio/wav':'audio/mp4')
    res.end(readFileSync(resolve(root,clip.path)))
   })
  }
 }]})
 await server.listen()
 console.log(origin+'/?audio=local')
 return server
}
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href)await serve()
