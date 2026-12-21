import {openPersonalPage} from './personal-pages.js';
const page=await openPersonalPage('personal-notes');
if(page)await start();
async function start(){
    const status=document.getElementById('notes-status'),list=document.getElementById('personal-notes');
    const form=document.getElementById('add-personal-note'),field=document.getElementById('personal-note-text');
    const headers={'X-Palace-Profile':page.profile,'Content-Type':'application/json'};
    let data, busy=false;
    const request=async options=>{
        const response=await fetch('api/companion',{cache:'no-store',headers,signal:AbortSignal.timeout(10000),...options});
        const result=await response.json();
        if(!response.ok || result.profile!==page.profile) throw Error(result.error || 'Couldn’t open your notes.');
        return result.companion;
    };
    form.hidden=true;
    async function save(value){
        if(busy)return false;
        busy=true;
        list.inert=form.inert=true;
        try{
            data=await request({method:'PUT',body:JSON.stringify({part:'notes',value,revision:data.notes.revision,epoch:data.epoch})});
            render();
            status.textContent='Saved to your Palace.';
            return true;
        }catch(error){status.textContent=error.message;return false;}
        finally{busy=false;list.inert=form.inert=false;}
    }
    function render(){
        const items=data.notes.value;
        list.replaceChildren(...items.map(note=>{
            const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input');
            row.className='cycle-entry';check.type='checkbox';check.checked=note.done;check.style.width='auto';
            label.append(check,' '+note.text);
            check.onchange=async()=>{if(!await save(items.map(x=>x.id===note.id?{...x,done:check.checked}:x))) check.checked=note.done;};
            const remove=document.createElement('button');remove.type='button';remove.className='text-button';remove.textContent='Remove';
            remove.onclick=()=>void save(items.filter(x=>x.id!==note.id));
            row.append(label,remove);return row;
        }));
        if(!items.length)list.textContent='No reminders yet.';
    }
    try{data=await request();render();form.hidden=false;}
    catch(error){status.textContent=error.message;}
    form.onsubmit=async event=>{
        event.preventDefault();
        const text=field.value.trim();if(!text)return;
        if(await save([...data.notes.value,{id:crypto.randomUUID(),text,done:false}]))field.value='';
    };
}
