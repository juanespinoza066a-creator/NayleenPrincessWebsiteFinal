import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const cookieName='__Host-nayleen-session';
export const hash=value=>createHash('sha256').update(value).digest('hex');
export const token=()=>randomBytes(32).toString('hex');
export function config() {
 const {SUPABASE_URL:url, SUPABASE_SECRET_KEY:key, CARNIVAL_LOGIN_CODE:code,
  CARNIVAL_TEST_CODE:testCode='', CARNIVAL_JUAN_CODE:juanCode=''}=process.env;
 if(!url||!key||!code)throw new Error('The Palace is getting ready. Please try again soon.');
 const codes=[code,testCode,juanCode].filter(Boolean);
 if(new Set(codes).size!==codes.length)throw new Error('Each Palace profile needs a different code.');
 return {url:url.replace(/\/$/,''),key,code,testCode,juanCode};
}
export async function db(path,{method='GET',body,prefer}={}) {const {url,key}=config();const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization=`Bearer ${key}`;if(prefer)headers.Prefer=prefer;const r=await fetch(`${url}/rest/v1/${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)});if(!r.ok){const problem=await r.json().catch(()=>null);throw Object.assign(new Error('Your progress couldn’t be reached just now. Please try again.'),{dbCode:problem?.code});}const responseText = await r.text(); return responseText.trim() ? JSON.parse(responseText) : null;}
export function reply(res,status,data) {res.statusCode=status;res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));}
export function sameOrigin(req) {const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).host===req.headers.host}catch{return false}}
export async function body(req) {if(req.body!==undefined){const value=typeof req.body==='string'?JSON.parse(req.body):req.body;if(Buffer.byteLength(JSON.stringify(value))>220000)throw new Error('Request too large.');return value;}let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>220000)throw new Error('Request too large.');}return JSON.parse(text||'{}');}
export async function session(req) {
 const match=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='));const raw=match?.slice(cookieName.length+1);
 if(!raw||!/^[a-f0-9]{64}$/.test(raw))return null;
 const rows=await db(`carnival_sessions?token_hash=eq.${hash(raw)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=token_hash,profile,expires_at&limit=1`),profile=rows?.[0]?.profile;
 const {testCode,juanCode}=config();
 if(!['nayleen','testing','juan'].includes(profile) ||
  (profile==='testing'&&!testCode) || (profile==='juan'&&!juanCode))return null;
 return {token:raw,profile,expiresAt:rows[0].expires_at};
}
export function profileForCode(candidate) {
 const {key,code,testCode,juanCode}=config(),digest=s=>createHmac('sha256',key).update(s).digest();
 if(typeof candidate!=='string'||candidate.length>100)return null;
 if(timingSafeEqual(digest(candidate),digest(code)))return 'nayleen';
 if(testCode&&timingSafeEqual(digest(candidate),digest(testCode)))return 'testing';
 if(juanCode&&timingSafeEqual(digest(candidate),digest(juanCode)))return 'juan';
 return null;
}
export async function attempt(req) {const {key}=config();const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();const id=createHmac('sha256',key).update(ip).digest('hex');return await db('rpc/carnival_take_attempt',{method:'POST',body:{p_bucket:id}});}
export function setCookie(res,value,maxAge=604800) {res.setHeader('Set-Cookie',`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`);}
