import {createClient} from 'npm:@supabase/supabase-js@2'
import {z} from 'npm:zod@4'
const name=z.string().trim().min(1).max(80),count=z.number().int().min(0).max(99999)
const data=z.object({
 shifts:z.array(z.object({route:name,date:name,due:count,ready:count,hours:z.number().min(0).max(24)}).refine(s=>s.ready<=s.due)).max(3000),
 loans:z.array(z.object({id:name,route:name,depot:name,qty:count.positive(),back:count,when:name,deadline:name,stock:count,reserve:count,status:z.enum(['Pending','Approved','Cancelled','Returned']),events:z.array(z.object({at:name,n:count.positive()}))}).refine(l=>l.back<=l.qty&&l.qty<=l.stock-l.reserve&&l.events.reduce((n,r)=>n+r.n,0)===l.back)).max(3000)
})

const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db=createClient(Deno.env.get('SUPABASE_URL')!,service,{auth:{persistSession:false,autoRefreshToken:false}})
const headers={'Access-Control-Allow-Origin':'https://dhruvmx.github.io','Access-Control-Allow-Headers':'content-type,x-crate-key','Access-Control-Allow-Methods':'GET, PUT, DELETE, OPTIONS','Cache-Control':'no-store'}
const reply=(status:number,body:unknown={})=>Response.json(body,{status,headers})
async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 const secret=req.headers.get('x-crate-key')||''
 if(!/^[a-f0-9]{64}$/.test(secret))return reply(401)
 try{
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'
 const quota=await db.rpc('check_quota',{client_id:await hash(service+ip)})
 if(quota.error)return reply(503)
 if(!quota.data)return reply(429)
 const owner_hash=await hash(secret)
 const table=()=>db.from('notebooks')
 if(req.method==='GET'){
 const r=await table().select('revision,data').eq('owner_hash',owner_hash).maybeSingle()
 return r.error?reply(503):reply(200,r.data||{revision:0,data:null})
 }
 if(!['PUT','DELETE'].includes(req.method))return reply(405)
 if(Number(req.headers.get('content-length'))>1048576)return reply(413)
 const raw=await req.text()
 if(raw.length>1048576)return reply(413)
 const payload=JSON.parse(raw)
 const revision=payload.revision
 if(!Number.isSafeInteger(revision)||revision<0)return reply(400)
 if(req.method==='DELETE'){
 const r=await table().delete().eq('owner_hash',owner_hash).eq('revision',revision).select('revision')
 return r.error?reply(503):r.data.length?reply(200,{revision:0}):reply(409)
 }
 const parsed=data.safeParse(payload.data)
 if(!parsed.success)return reply(400)
 const row={data:parsed.data,revision:revision+1,saved_at:new Date().toISOString()}
 const result=await (revision?table().update(row).eq('owner_hash',owner_hash).eq('revision',revision):table().insert({...row,owner_hash})).select('revision')
 if(result.error)return reply(result.error.code==='23505'?409:503)
 return result.data.length?reply(200,result.data[0]):reply(409)
 }catch{return reply(400)}
})
