import assert from 'node:assert/strict';
import {periodEstimate, shiftedDay} from '../public/assets/js/cycle-estimate.js';
import {photoUrl, weeklyPhotos} from '../public/assets/js/garden-photos.js';

const entries = [
    {start:'2026-08-31',end:'2026-09-04'},
    {start:'2026-09-28',end:'2026-10-04'},
    {start:'2026-10-29',end:'2026-11-02'},
    {start:'2026-11-27',end:'2026-12-01'}
];
assert.equal(periodEstimate(entries.slice(0,3),'2026-12-02'),null);
const result = periodEstimate([...entries,{start:'2027-01-01'},{start:'2026-02-31'},entries[0]],'2026-12-21');
assert.deepEqual(result,{
    start:'2026-12-24',end:'2026-12-29',typical:29,likely:'2026-12-26',estimatedEnd:'2026-12-30',
    past:false,intervals:3,ovulation:{start:'2026-12-05',end:'2026-12-22'}
});
assert.equal(periodEstimate(entries,'2026-12-31').past,true);
assert.equal(shiftedDay('2028-02-28',1),'2028-02-29');
assert.equal(shiftedDay('2026-12-31',1),'2027-01-01');

const photos = weeklyPhotos([
    {week:2,image:'older.jpg',imageAlt:'An old memory',published:true},
    {week:4,photoCount:2,title:'A lovely day',photoAlts:['First','Second']},
    {week:5,hasImage:true,published:false},
    {week:6,photoCount:0}
]);
assert.deepEqual(photos.map(photo => [photo.week,photo.index,photo.alt]),[[4,0,'First'],[4,1,'Second'],[2,0,'An old memory']]);
assert.equal(photoUrl(photos[1]),'api/weekly-notes?image=4&photo=1');
assert.equal(photoUrl(photos[2]),'api/weekly-notes?image=2');
console.log('PASS: period history, range and overdue estimates, leap day and year rollover, and old/new photo metadata.');
