// Session tokens: the server's own signed ticket, issued after a Google sign-in, so the
// game never sends Google's token again. Format: v1.<payload>.<hmac>, base64url.
import crypto from 'node:crypto'
const DAY=86400e3

export function sessions(secret,lifetime=30*DAY){
 if(!secret||secret.length<32)throw Error('SESSION_SECRET must be at least 32 characters')
 const sign=data=>crypto.createHmac('sha256',secret).update(data).digest('base64url')
 return {
  issue(id,now=Date.now()){
   const body=Buffer.from(JSON.stringify({id,exp:now+lifetime})).toString('base64url')
   return 'v1.'+body+'.'+sign('v1.'+body)
  },
  // Returns the account id, or null for a forged, malformed or expired token.
  check(token,now=Date.now()){
   if(typeof token!=='string'||token.length>512)return null
   const [v,body,mac]=token.split('.')
   if(v!=='v1'||!body||!mac)return null
   const want=Buffer.from(sign('v1.'+body)),got=Buffer.from(mac)
   if(want.length!==got.length||!crypto.timingSafeEqual(want,got))return null
   try{
    const {id,exp}=JSON.parse(Buffer.from(body,'base64url').toString('utf8'))
    return typeof id==='string'&&exp>now?id:null
   }catch{return null}
  }
 }
}
