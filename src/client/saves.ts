// Keeps the player's progress: every 15 s and when the page hides or closes, the game is
// written to localStorage and, when signed in, to the account on the game server.
// Signing in loads the account's save if it is newer than what is on screen; an account
// with no save yet takes the current game (a guest's progress carries over on first sign-in).
import type {Game} from '../simulation/game.ts'
import {saveGame,loadGame,parseSave,settle,type SaveData} from '../simulation/save.ts'
import {saved,serverUrl,loadSave,storeSave,type Session} from '../net/auth.ts'

const GUEST='wildter.save',OLD='wildter.freight'
const key=(s?:Session|null)=>s?GUEST+'.'+s.profile.id:GUEST
const read=(k:string)=>{try{return parseSave(JSON.parse(localStorage.getItem(k)??'null'))}catch{return null}}
const write=(k:string,d:SaveData)=>{try{localStorage.setItem(k,JSON.stringify(d))}catch{/* private mode */}}

export function saves(g:Game,say:(text:string,seconds?:number)=>void){
 const server=serverUrl()
 let session:Session|undefined
 // Before the account answers, resume from the last signed-in player's copy on this device.
 const last=server?saved(server):null
 // Which copy is on screen: this device's copy for that account, else the guest copy.
 const mine=last?read(key(last)):null
 let origin=last&&mine?{account:last.profile.id,at:mine.at}:null
 const start=mine??read(GUEST)
 if(start)loadGame(g,start)
 else try{g.freight.load(JSON.parse(localStorage.getItem(OLD)??'null'))}catch{/* private mode */}
 // Whose copy local writes go to: the last player until the account answers.
 let owner:Session|undefined=last??undefined
 let timer=0,uploaded=0,busy=false
 const upload=(d:SaveData,keepalive=false)=>{
  if(!session||busy&&!keepalive)return
  const s=session;busy=true
  storeSave(s,d,keepalive).then(()=>{uploaded=d.at}).catch(e=>console.warn('save',e)).finally(()=>{busy=false})
 }
 function now(keepalive=false){
  const d=saveGame(g)
  write(key(owner),d)
  // At most one upload every ~15 s, plus the last one when the page hides or closes.
  if(session&&(keepalive||d.at-uploaded>=14e3))upload(d,keepalive)
  return d
 }
 return {
  // Called by the account whenever the signed-in player changes.
  async session(s:Session|undefined){
   // No uploads until the account's own save has been read.
   session=undefined;owner=s
   if(!s)return
   try{
    const remote=parseSave(await loadSave(s))
    if(owner!==s)return
    // The account's save wins unless the game on screen is this account's own newer copy
    // (its last upload did not get through). No save yet: the current game becomes it.
    const own=origin?.account===s.profile.id
    if(remote&&(!own||remote.at>origin!.at)){
     loadGame(g,remote);settle(g)
     origin={account:s.profile.id,at:remote.at}
     write(key(s),remote)
     session=s
     say(`Kaydın yüklendi · gün ${remote.time.day} · ${remote.freight.money} ₺`,4)
    }else{
     origin={account:s.profile.id,at:Date.now()}
     session=s
     upload(now())
    }
   }catch(e){console.warn('save',e)}
  },
  step(dt:number){
   timer+=dt
   if(timer<15)return
   timer=0
   now()
  },
  flush:()=>now(true)
 }
}
