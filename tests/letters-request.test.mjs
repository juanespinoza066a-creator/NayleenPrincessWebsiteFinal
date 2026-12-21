import assert from 'node:assert/strict';
import {palaceRequest} from '../public/assets/js/palace-request.js';
const calls=[];
let outage=false;
globalThis.fetch=async(url,options)=>{
    calls.push([url,options]);
    if(url.startsWith('api/companion'))return new Response('The page could not be found',{status:404});
    if(outage)return new Response('The page could not be found',{status:404});
    return Response.json({sent:true});
};
const draft={id:'same-id',message:'hi',drawing:[]};
const options={method:'POST',body:JSON.stringify(draft)};
assert.deepEqual(await palaceRequest(['api/companion?letters=1&with=testing','api/shared-notes?with=testing'],options,d=>d?.sent),{sent:true});
assert.equal(calls.length,2);
assert.equal(calls[0][1].body,calls[1][1].body);
outage=true;
await assert.rejects(palaceRequest(['api/companion?letters=1','api/shared-notes'],options,d=>d?.sent),/updated Palace/);
globalThis.fetch=async()=>{throw Error('timeout');};
await assert.rejects(palaceRequest(['one','two'],options,d=>d?.sent),/timeout/);
