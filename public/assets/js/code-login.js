import {DEVICE_MODE, rememberedIdentity, forgetIdentity} from './device-mode.js';
// Only active in the Vercel code-login edition. No passcode is bundled here.
let opening; const beforeLogout=new Set();
export const CODE_LOGIN = window.CARNIVAL_CONFIG?.mode === 'code';
export async function reconnectDeviceAccount() {
 if(!DEVICE_MODE)return;
 try{await request('DELETE');forgetIdentity();location.reload();}
 catch{throw new Error('Connect to the internet to sign in again. Your progress is on this phone.');}
}
export function onCodeLogout(fn) {beforeLogout.add(fn);}
export function ensureCodeLogin() {
 if(!CODE_LOGIN)return Promise.resolve();
 return opening ??= openLogin();
}
async function request(method='GET',data) {const r=await fetch('api/code-session',{method,cache:'no-store',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json',...(method==='GET'&&document.querySelector('#outfits,#world,#crunch-balance')?{'X-Palace-Load':'progress'}:{})},body:data?JSON.stringify(data):undefined});let payload;try{payload=await r.json()}catch{throw new Error('The Palace couldn’t open just now. Try again in a moment.')}if(!r.ok)throw new Error(payload.error||'Please try again.');return payload;}
async function openLogin() {
 const panel=document.createElement('div');panel.className='code-account';const label=document.createElement('span'),logout=document.createElement('button');logout.type='button';logout.className='text-button';logout.textContent='Sign out';logout.hidden=true;panel.append(label,logout);document.body.append(panel);
 logout.onclick=async()=>{logout.disabled=true;try{await Promise.all([...beforeLogout].map(fn=>fn()));await request('DELETE');window.PalaceWidget?.clear?.();if(DEVICE_MODE)forgetIdentity();location.reload()}catch(e){label.textContent=e.message;logout.disabled=false}};
 const labels = {
  testing: 'Testing profile',
  juan: 'Juan’s cloud save ♡',
  nayleen: 'Nayleen’s cloud save ♡'
 };
 const mark = profile => {
  panel.setAttribute('data-profile', profile);
  window.PalaceWidget?.publish?.('identity',JSON.stringify({profile,value:{}}));
  label.textContent = labels[profile] ?? labels.nayleen;
  logout.hidden = false;
 };
 if(DEVICE_MODE){const saved=rememberedIdentity();if(saved){mark(saved.profile);return saved;}}
 try{const current=await request();if(current.signedIn){mark(current.profile);return current}}catch{}
 return await new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='code-login';dialog.setAttribute('aria-labelledby','code-login-title');
  const title=document.createElement('h2');title.id='code-login-title';title.textContent='Your Princess Palace';
  const intro=document.createElement('p');intro.textContent='Enter the code I gave you.';
  const form=document.createElement('form'),fieldLabel=document.createElement('label'),input=document.createElement('input'),submit=document.createElement('button'),status=document.createElement('p');
  input.id='carnival-code';input.type='password';input.inputMode='numeric';input.autocomplete='off';input.required=true;input.maxLength=100;fieldLabel.htmlFor=input.id;fieldLabel.textContent='Code';fieldLabel.className='sr-only';submit.type='submit';submit.className='button';submit.textContent='Come inside ♡';status.setAttribute('role','status');form.append(fieldLabel,input,submit,status);dialog.append(title,intro,form);document.body.append(dialog);dialog.addEventListener('cancel',e=>e.preventDefault());dialog.showModal();input.focus();
  form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;status.textContent='Opening your palace…';try{const current=await request('POST',{code:input.value});input.value='';dialog.close();dialog.remove();mark(current.profile);resolve(current)}catch(error){status.textContent=error.message;submit.disabled=false}};
 });
}
if(CODE_LOGIN) void ensureCodeLogin();
