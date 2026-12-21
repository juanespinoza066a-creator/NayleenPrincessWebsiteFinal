import assert from 'node:assert/strict';

globalThis.window={};
const {openCloudPage}=await import('../public/assets/js/cloud-pages.js');
const calls=[];
let patchReady=true;
globalThis.fetch=async(url,options)=>{
    calls.push([url,options]);
    if(url.startsWith('api/personal-pages'))return new Response(null,{status:404});
    if(!patchReady)return Response.json({profile:'juan',companion:{}});
    if(options.method==='PUT')return Response.json({revision:2});
    return Response.json({revision:1,value:{theme:'lavender'}});
};
const page=await openCloudPage('juan','garden');
assert.equal(page.value.theme,'lavender');
await page.write({theme:'garden'});
assert.deepEqual(calls.map(x=>x[0]),['api/personal-pages?part=garden','api/companion?personal=garden','api/companion?personal=garden']);
assert.equal(calls[2][1].headers['X-Palace-Profile'],'juan');
assert.equal(JSON.parse(calls[2][1].body).revision,1);
patchReady=false;
await assert.rejects(openCloudPage('juan','garden'),/hasn’t received/);
assert.equal(calls.filter(x=>x[1].method==='PUT').length,1);
