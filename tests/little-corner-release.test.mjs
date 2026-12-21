import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mock} from 'node:test';
import {addCrunches,activeHunt,beginMaze,buySquishy,freshState,MAX_CRUNCHES,normalizeState,validState,huntWeekNumber,weekNumber} from '../server/game-rules.js';
import {weeklyHunt} from '../server/hunt-config.js';
import notes from '../api/weekly-notes.js';
import exchange from '../api/shared-notes.js';

const before=Date.parse('2026-12-21T05:59:59Z'),after=before+1000;
const sunday=freshState(before);
const previous=beginMaze(sunday,huntWeekNumber(before),()=>.2);
sunday.manorRun.checkpoint={};
const regular=normalizeState(sunday,after);
assert.equal(activeHunt(regular,huntWeekNumber(after)),null);
const next=beginMaze(regular,huntWeekNumber(after),()=>.2);
assert.notEqual(next.hunt.hunter,previous.hunt.hunter);
assert.equal(next.checkpoint,null);
assert.equal(beginMaze(regular,huntWeekNumber(after)),next,'same-week reload resumes');
next.status='won';
assert.equal(beginMaze(regular,huntWeekNumber(after)),null);
const future=Date.parse('2027-12-06T09:00:00Z');
assert.equal(weekNumber(future),52);
assert(huntWeekNumber(future)>52);
assert.deepEqual(beginMaze(regular,huntWeekNumber(future)).hunt,weeklyHunt(huntWeekNumber(future)));
assert(validState(normalizeState(regular,future)));

const factory=freshState();
addCrunches(factory,4e227);
assert.equal(factory.clicker.balance,4e227);
assert(buySquishy(factory,'keyboard'));
addCrunches(factory,MAX_CRUNCHES);
assert.equal(factory.clicker.lifetime,MAX_CRUNCHES);
assert.equal(addCrunches(factory,10),0);
assert.equal(addCrunches(factory,NaN),0);
const reloaded=normalizeState(JSON.parse(JSON.stringify(factory)));
assert(validState(reloaded));
assert.equal(reloaded.clicker.balance,MAX_CRUNCHES);
assert.equal(reloaded.clicker.skin,'keyboard');

Object.assign(process.env,{SUPABASE_URL:'https://local.invalid',SUPABASE_SECRET_KEY:'fixture-only',CARNIVAL_LOGIN_CODE:'fixture-nayleen',CARNIVAL_TEST_CODE:'fixture-testing',CARNIVAL_JUAN_CODE:'fixture-juan'});
let profile='juan', payload, requested;
const stored=[];
globalThis.fetch=async(url,options)=>{
 if(url.includes('/carnival_sessions?'))return Response.json([{profile}]);
 if(url.includes('/carnival_shared_notes?')){
   if(options.method==='POST'){
    payload=JSON.parse(options.body);
    if(!stored.some(x=>x.sender===payload.sender&&x.recipient===payload.recipient&&x.id===payload.id))stored.push(payload);
    return new Response(null,{status:201});
   }
   requested=decodeURIComponent(url);
   const pair=new URL(url).searchParams.get('or');
   return Response.json(stored.filter(x=>pair.includes('and(sender.eq.'+x.sender+',recipient.eq.'+x.recipient+')')));
 }
 throw Error('Unexpected request '+url);
};
async function request(handler,url,{method='GET',value,authenticated=true,expected=profile}={}){
 const response={setHeader(){},end(x){this.data=typeof x==='string'?JSON.parse(x):x;}};
 await handler({url,method,body:value,headers:authenticated?{cookie:'__Host-nayleen-session='+'a'.repeat(64),'x-palace-profile':expected}:{}},response);
 return response;
}
const id='c92c632a-8864-4fd5-93da-be91c599a5b1';
const draft={id,message:'A little fixture',drawing:[{color:'#70468a',points:[[10,20],[30,40]]}]};
const onward=(other)=>request(exchange,'/?with='+other,{method:'POST',value:{...draft,sender:'testing',recipient:'testing'}});
assert.equal((await onward('nayleen')).statusCode,200);
assert.equal((await onward('nayleen')).statusCode,200);
assert.equal((await onward('testing')).statusCode,200);
assert.equal(stored.length,2);
assert.equal(payload.sender,'juan');
assert.equal(payload.recipient,'testing');
profile='nayleen';
let inbox=await request(exchange,'/?with=testing');
assert.equal(inbox.statusCode,200);
assert.equal(inbox.data.notes.length,1);
assert.equal(inbox.data.notes[0].recipient,'nayleen');
assert(requested.includes('and(sender.eq.juan,recipient.eq.nayleen)'));
profile='testing';
inbox=await request(exchange,'/?with=nayleen');
assert.equal(inbox.data.notes.length,1);
assert.equal(inbox.data.notes[0].recipient,'testing');
assert.equal((await request(exchange,'/',{authenticated:false})).statusCode,401);
assert.equal((await request(exchange,'/',{expected:'juan'})).statusCode,409);
assert.equal((await request(exchange,'/',{method:'POST',value:{...draft,drawing:[{color:'url(https://bad.invalid)',points:[[1,2]]}]}})).statusCode,400);

mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-21T06:00:00Z')});
const book=JSON.parse(await readFile(new URL('../server/weekly-notes.json',import.meta.url)));
const photo=book.notes.find(n=>n.published&&typeof n.image==='string');
assert(photo);
let result=await request(notes,'/?image='+photo.week);
assert.equal(result.statusCode,200);
assert(Buffer.isBuffer(result.data));
result=await request(notes,'/');
const entry=result.data.notes.find(n=>n.week===photo.week);
assert.equal(entry.photoCount,1);
assert.equal(entry.image,undefined);
assert.equal((await request(notes,'/?image='+photo.week+'&photo=1')).statusCode,404);
assert.equal((await request(notes,'/?image='+photo.week,{authenticated:false})).statusCode,401);
console.log('PASS: Hunt rollover and year-two rotation, finite factory saves, private inboxes and repeat uploads, legacy photos.');
