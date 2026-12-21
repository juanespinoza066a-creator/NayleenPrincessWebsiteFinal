import assert from 'node:assert/strict';
import {gardenInventory} from '../public/assets/js/garden-inventory.js';
import {freshState, PRIZES, ROOMS} from '../public/assets/js/game-rules.js';

const remote={room:'garden',outfit:'royal',owned:['frog','rose','bunny'],ownedRooms:['lavender','garden'],progressRevision:2};
const stale={revision:1,dirty:true,state:{...freshState(),prizes:['frog']}};
assert.deepEqual(gardenInventory(remote,stale).collectibles.map(item=>item.id),['frog','rose','bunny']);
assert.deepEqual(gardenInventory(remote,stale).rooms.map(item=>item.id),['lavender','garden']);

const state={...freshState(),prizes:['rose','duck'],room:'garden',grantedRooms:['garden','cafe'],tradedRooms:['cafe']};
const now={revision:2,dirty:true,state};
assert.deepEqual(gardenInventory(remote,now).collectibles.map(item=>item.id),['rose','duck']);
assert.deepEqual(gardenInventory(remote,now).rooms.map(item=>item.id),['lavender','garden']);
assert.deepEqual(gardenInventory({},null).rooms.map(item=>item.id),['lavender']);

const full={...remote,owned:PRIZES.map(x=>x.id),ownedRooms:ROOMS.map(x=>x.id)};
assert.equal(gardenInventory(full,stale).collectibles.length,PRIZES.length);
assert.equal(gardenInventory(full,stale).rooms.length,ROOMS.length);
