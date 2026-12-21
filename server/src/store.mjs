// Player accounts. A small JSON file is enough for the first online test; the store keeps
// only a hash of the Google account id, the first name, a truck colour and the saved game.
// No e-mail.
// Writes are atomic (temp file + rename) and debounced.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const COLORS=[0x506574,0x7a4b32,0x3f5b3a,0x8a7a4a,0x5a3d5c,0x2f4f6f,0x7d2f2f,0x4d4d4d]

export function store(file){
 let players={}
 if(file&&fs.existsSync(file))players=JSON.parse(fs.readFileSync(file,'utf8'))
 let timer
 const save=()=>{
  if(!file)return
  clearTimeout(timer)
  timer=setTimeout(()=>{
   fs.mkdirSync(path.dirname(file),{recursive:true})
   fs.writeFileSync(file+'.tmp',JSON.stringify(players))
   fs.renameSync(file+'.tmp',file)
  },500)
 }
 return {
  // provider + subject -> stable account id that does not expose the Google id.
  upsert(provider,sub,fields,now=Date.now()){
   const hash=crypto.createHash('sha256').update(provider+':'+sub).digest()
   const id=hash.toString('base64url').slice(0,16)
   const old=players[id]
   players[id]={id,name:fields.name||old?.name||'Sürücü',
    color:old?.color??COLORS[hash[20]%COLORS.length],created:old?.created??now,seen:now}
   save()
   return players[id]
  },
  get:id=>players[id],
  // Saved game per account: an opaque JSON document the client writes and reads back.
  // Kept beside the account so a deleted account takes its save with it.
  load:id=>players[id]?.save??null,
  store(id,doc,now=Date.now()){
   if(!players[id])return false
   players[id].save=doc;players[id].saved=now
   save()
   return true
  },
  touch(id,now=Date.now()){if(players[id]){players[id].seen=now;save()}},
  count:()=>Object.keys(players).length,
  flush(){clearTimeout(timer);if(file){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(players))}},
 }
}
