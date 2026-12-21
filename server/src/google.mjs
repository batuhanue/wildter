// Google Sign-In ID token check (RS256 JWT) with Google's published keys, no SDK.
// https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
import crypto from 'node:crypto'

const CERTS='https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS=new Set(['accounts.google.com','https://accounts.google.com'])
let cache={keys:new Map(),until:0}

export async function googleKeys(now=Date.now(),get=fetch){
 if(now<cache.until&&cache.keys.size)return cache.keys
 const r=await get(CERTS)
 if(!r.ok)throw Error('Google keys '+r.status)
 const {keys}=await r.json()
 const age=/max-age=(\d+)/.exec(r.headers.get('cache-control')??'')
 cache={keys:new Map(keys.map(k=>[k.kid,crypto.createPublicKey({key:k,format:'jwk'})])),until:now+(age?+age[1]:3600)*1000}
 return cache.keys
}

const part=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'))

// Returns the account fields we keep, or throws with a short reason.
export function verifyIdToken(token,keys,audiences,now=Date.now()){
 if(typeof token!=='string'||token.length>4096)throw Error('token')
 const [h,p,s]=token.split('.')
 if(!h||!p||!s)throw Error('token')
 const head=part(h),body=part(p)
 if(head.alg!=='RS256')throw Error('alg')
 const key=keys.get(head.kid)
 if(!key)throw Error('kid')
 if(!crypto.verify('RSA-SHA256',Buffer.from(h+'.'+p),key,Buffer.from(s,'base64url')))throw Error('signature')
 if(!ISSUERS.has(body.iss))throw Error('issuer')
 if(!audiences.includes(body.aud))throw Error('audience')
 const t=now/1000
 if(!(body.exp>t))throw Error('expired')
 if(body.iat>t+300)throw Error('issued in the future')
 if(typeof body.sub!=='string'||!body.sub)throw Error('subject')
 return {sub:body.sub,name:body.given_name||body.name||'',picture:typeof body.picture==='string'?body.picture:''}
}
