import {openPersonalPage} from './personal-pages.js';
import {openCloudPage} from './cloud-pages.js';
import {localDay, daysBetween} from './calendar-dates.js';
import {photoUrl, weeklyPhotos, frameAlbum} from './garden-photos.js';
import {DEVICE_MODE, deviceSaveKey, readDeviceData} from './device-mode.js';
import {ROOMS, PRIZES, OUTFITS} from './game-rules.js';
import {thumbnail} from './artwork.js';

const $ = id => document.getElementById(id);
const status = $('corner-status');
const page = await openPersonalPage('tree');
if (page) {
    try { await setupGarden(await openCloudPage(page.profile,'garden')); }
    catch(error) {
        await setupGarden({revision:-1,write:async()=>{throw Error('Cloud saving is unavailable. Reopen the garden to try again.');}});
        status.textContent=error.message;
        const retry=document.createElement('button');
        retry.className='button soft';retry.textContent='Try again';retry.onclick=()=>location.reload();
        status.append(' ',retry);
    }
}

async function setupGarden(cloud) {
    const stage=$('garden-stage'), tree=$('garden-tree'), frames=$('garden-frames'), picker=$('garden-picker');
    const sceneryChoices=$('scenery-choices'), decorChoices=$('decor-choices'), slots=$('decor-slots');
    const pickerStatus=$('picker-status'), retry=$('retry-photos'), photos=$('memory-photos'), remove=$('remove-photo');
    const local=DEVICE_MODE ? readDeviceData(deviceSaveKey(page.profile))?.state : null;
    const outfit=OUTFITS.find(x=>x.id===(local?.outfit || cloud.outfit)) ?? OUTFITS[0];
    $('garden-espurr').firstElementChild.src=outfit.image;
    $('garden-espurr').setAttribute('aria-label','Say hello to Espurr in '+outfit.name);
    const inventory=new Set(local?.prizes ?? cloud.owned ?? []);
    const collectibles=PRIZES.filter(x=>inventory.has(x.id));
    const old=page.read(null), aliases={lilies:'garden',brew:'cafe'};
    const validFrame=f=>f && Number.isInteger(f.week) && f.week>=1 && f.week<=52 && Number.isInteger(f.index) && f.index>=0 && f.index<16;
    let state=cloud.value ?? {
        theme:ROOMS.some(room=>room.id===(aliases[old?.theme] ?? old?.theme)) ? aliases[old?.theme] ?? old?.theme : (local?.room || cloud.room || 'garden'),
        decor:Array.from({length:6},(_,i)=>collectibles.some(x=>x.id===old?.decor?.[i])?old.decor[i]:null),
        frames:Array.from({length:3},(_,i)=>validFrame(old?.frames?.[i])?{week:old.frames[i].week,index:old.frames[i].index}:null)
    };
    if (!cloud.revision && old) {
        try {
            await cloud.write(state);
            page.forget();
            const album=frameAlbum(page.profile);
            for (const frame of (old.frames ?? []).filter(validFrame)) void album.remove(frame);
        } catch(error) { status.textContent=error.message; }
    }
    let selectedSlot=0, frameSlot=0, pending=false, catalog, photoLoading=false, timer;
    const positions=[[30,8],[42,6],[54,8],[66,9],[17,14],[77,15]];
    function card(name, image, action) {
        const button=document.createElement('button'), label=document.createElement('span');
        button.type='button';button.className='garden-choice';button.onclick=action;
        if(image) {
            const img=document.createElement('img');img.alt='';img.src=thumbnail(image);img.loading='lazy';
            button.append(img);
        }
        label.textContent=name;button.append(label);
        return button;
    }
    async function keep(next) {
        if (pending) return false;
        pending=true;status.textContent='Saving to your Palace…';
        try { await cloud.write(next);state=next;status.textContent='Saved to your Palace.';return true; }
        catch(error) { status.textContent=error.message;return false; }
        finally { pending=false; }
    }
    function growth() {
        const days=Math.max(0,daysBetween('2026-08-02',localDay())), week=Math.floor(days/7);
        $('tree-age').textContent=days+(days===1?' day together':' days together');
        const [stage,label]=week===0 ? ['seed','Seed'] : week<4 ? ['sprout','Sprout'] :
            week<14 ? ['sapling','Sapling'] : week<40 ? ['budding','Budding tree'] : ['tree','Blossom tree'];
        tree.dataset.stage=stage;
        $('tree-stage-label').textContent=label+' · Week '+(week+1);
        tree.style.setProperty('--growth',String(Math.min(.9, .24+Math.log1p(week)*.135)));
    }
    const tabs=[...document.querySelectorAll('[role="tab"]')];
    function showTab(i, focus=false) {
        tabs.forEach((tab,n)=>{
            tab.setAttribute('aria-selected',String(i===n));
            tab.tabIndex=i===n?0:-1;
            $(tab.getAttribute('aria-controls')).hidden=i!==n;
        });
        if(focus)tabs[i].focus();
    }
    tabs.forEach((tab,i)=>{
        tab.onclick=()=>showTab(i);
        tab.onkeydown=event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();showTab(event.key==='Home'?0:event.key==='End'?1:1-i,true);}};
    });
    const choices=ROOMS.map(room=>card(room.name,room.image,async()=>{
        if(await keep({...state,theme:room.id}))drawScene();
    }));
    sceneryChoices.append(...choices);
    function drawScene() {
        const room=ROOMS.find(x=>x.id===state.theme) ?? ROOMS[0];
        stage.dataset.theme=room.id;stage.classList.add('garden-stage-design');
        stage.style.backgroundImage=room.image?'url("'+room.image+'")':'linear-gradient('+room.wall+' 76%,'+room.floor+' 76%)';
        choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(ROOMS[i].id===room.id)));
        $('garden-decor').replaceChildren(...state.decor.flatMap((id,i)=>{
            const item=collectibles.find(x=>x.id===id);
            if(!item)return [];
            const img=document.createElement('img');img.alt='';img.src=item.image;
            img.style.left=positions[i][0]+'%';img.style.bottom=positions[i][1]+'%';
            return [img];
        }));
    }
    async function place(id) {
        const next=[...state.decor];next[selectedSlot]=id;
        if(await keep({...state,decor:next})) {drawScene();drawDecor();}
    }
    function drawDecor() {
        slots.replaceChildren(...positions.map((_,i)=>{
            const button=card('Spot '+(i+1),null,()=>{selectedSlot=i;drawDecor();slots.children[i].focus();});
            button.setAttribute('aria-pressed',String(i===selectedSlot));
            return button;
        }));
        decorChoices.replaceChildren(...collectibles.map(item=>{
            const button=card(item.name,item.image,()=>void place(item.id));
            button.setAttribute('aria-pressed',String(state.decor[selectedSlot]===item.id));
            return button;
        }),card('Empty spot',null,()=>void place(null)));
    }
    function drawFrames(){
        frames.replaceChildren(...state.frames.map((frame,i)=>{
            const button=document.createElement('button');
            button.type='button';button.className='garden-frame';button.textContent='+';
            button.setAttribute('aria-label',(frame?'Change photo in frame ':'Add photo to frame ')+(i+1));
            button.onclick=()=>openPicker(i);
            if(frame){const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=photoUrl(frame);img.onerror=()=>img.remove();button.append(img);}
            return button;
        }));
    }
    function openPicker(i){
        frameSlot=i;
        $('picker-title').textContent='Choose a photo for frame '+(i+1);
        remove.hidden=!state.frames[i];
        picker.showModal();
        if(catalog)drawPhotos();else void loadPhotos();
    }
    function drawPhotos(){
        retry.hidden=true;
        pickerStatus.textContent=catalog.length?'':'No published weekly photos yet.';
        photos.replaceChildren(...catalog.map(frame=>{
            const button=card(frame.label,null,()=>void setFrame({week:frame.week,index:frame.index}));
            const img=document.createElement('img');img.alt=frame.alt;img.loading='lazy';
            button.disabled=true;img.onload=()=>{button.disabled=false;};
            img.onerror=()=>{retry.hidden=false;button.lastChild.textContent=frame.label+' · Unavailable';};
            img.src=photoUrl(frame);button.prepend(img);return button;
        }));
    }
    async function loadPhotos(){
        if(photoLoading)return;
        photoLoading=true;retry.hidden=true;pickerStatus.textContent='Opening your weekly photos…';
        try{
            const response=await fetch('api/weekly-notes',{cache:'no-store',signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('Connect and sign in to open your weekly photos.');
            const {notes}=await response.json();catalog=weeklyPhotos(notes);drawPhotos();
        }catch(error){pickerStatus.textContent=error.message;retry.hidden=false;}
        finally{photoLoading=false;}
    }
    async function setFrame(frame){
        const next=state.frames.map((item,i)=>i===frameSlot?frame:item);
        if(await keep({...state,frames:next})){picker.close();drawFrames();}
        else pickerStatus.textContent=status.textContent;
    }
    retry.onclick=()=>void loadPhotos();
    remove.onclick=()=>void setFrame(null);
    $('close-picker').onclick=()=>{if(!pending)picker.close();};
    picker.oncancel=event=>{if(pending)event.preventDefault();};
    $('garden-espurr').onclick=()=>{
        const speech=$('garden-speech');
        speech.textContent='Come sit by our little tree ♡';speech.hidden=false;
        clearTimeout(timer);timer=setTimeout(()=>{speech.hidden=true;},3000);
    };
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)growth();});
    growth();drawScene();drawDecor();drawFrames();
}
