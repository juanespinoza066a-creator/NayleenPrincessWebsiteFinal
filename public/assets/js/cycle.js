import {openPersonalPage,localDay,validDay,daysBetween,readableDay} from './personal-pages.js';
const $ = id => document.getElementById(id);
const status=$('cycle-status');
const page=await openPersonalPage('cycle');
if(page)openTracker();

function openTracker(){
    const saved=page.read([]);
    let entries=(Array.isArray(saved)?saved:[]).filter(e=>e&&validDay(e.start)&&
        (!e.end||(validDay(e.end)&&e.end>=e.start)));
    let original='';
    const start=$('cycle-start'),end=$('cycle-end');
    function reset(){
        original='';start.max=end.max=localDay();start.value=localDay();end.value='';end.min=start.value;
        $('cycle-save').textContent='Save entry';$('cycle-cancel').hidden=true;
    }
    function commit(next){
        if(!page.write(next)){status.textContent='This device couldn’t save your entry.';return false;}
        entries=next;render();return true;
    }
    function render(){
        const sorted=[...entries].sort((a,b)=>b.start.localeCompare(a.start));
        const latest=sorted[0];
        $('cycle-current').textContent=latest&&!latest.end&&latest.start<=localDay()?
            'Current period · Day '+(daysBetween(latest.start,localDay())+1):'';
        const rows=sorted.map(entry=>{
            const row=document.createElement('div');row.className='cycle-entry';
            const dates=document.createElement('p');
            dates.textContent=readableDay(entry.start)+(entry.end?' – '+readableDay(entry.end)+' · '+(daysBetween(entry.start,entry.end)+1)+' days':' · In progress');
            const edit=document.createElement('button');edit.className='text-button';edit.type='button';edit.textContent='Edit';
            edit.onclick=()=>{
                original=entry.start;start.value=entry.start;end.min=entry.start;end.value=entry.end;
                $('cycle-save').textContent='Save changes';$('cycle-cancel').hidden=false;start.focus();
            };
            const remove=document.createElement('button');remove.className='text-button';remove.type='button';remove.textContent='Delete';
            remove.onclick=()=>{
                if(!confirm('Delete the entry for '+readableDay(entry.start)+'?'))return;
                if(commit(entries.filter(e=>e!==entry))){
                    status.textContent='Entry deleted.';if(original===entry.start)reset();
                }
            };
            row.append(dates,edit,remove);return row;
        });
        $('cycle-history').replaceChildren(...rows);
        if(!rows.length)$('cycle-history').textContent='No entries yet.';
    }
    $('cycle-cancel').onclick=reset;
    start.onchange=()=>end.min=start.value;
    $('cycle-form').onsubmit=event=>{
        event.preventDefault();
        const from=start.value,to=end.value,today=localDay();
        if(!validDay(from)||from>today||(to&&(!validDay(to)||to<from||to>today))){
            status.textContent='Choose dates in order, no later than today.';return;
        }
        const remaining=entries.filter(e=>e.start!==original&&e.start!==from);
        if(commit([...remaining,{start:from,end:to}])){
            reset();status.textContent='Saved on this device.';
        }
    };
    reset();render();
}
