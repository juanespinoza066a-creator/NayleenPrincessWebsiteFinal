import {openPersonalPage,localDay,validDay,daysBetween} from './personal-pages.js';
const $ = id => document.getElementById(id);
const status = $('corner-status');
const page = await openPersonalPage('tree');
if (page) setupTree();

function setupTree() {
    const saved = page.read({});
    const allowed = ['bows','stars','hearts'];
    const validFrame = f => f && Number.isInteger(f.week) && f.week >= 1 && f.week <= 52 &&
        Number.isInteger(f.index) && f.index >= 0 && f.index < 16;
    const state = {
        start: validDay(saved?.start) ? saved.start : '',
        decorations: [...new Set(Array.isArray(saved?.decorations) ? saved.decorations.filter(v => allowed.includes(v)) : [])],
        frames: Array.isArray(saved?.frames) ? saved.frames.filter(validFrame).slice(0,3) : [],
        caption: typeof saved?.caption === 'string' ? saved.caption.slice(0,160) : ''
    };
    const toggles = [...document.querySelectorAll('[data-decoration]')];
    const url = ({week,index}) => 'api/weekly-notes?image='+week+'&photo='+index;
    const selected = (week,index) => state.frames.some(f=>f.week===week&&f.index===index);
    $('anniversary-date').max = localDay();
    $('anniversary-date').value = state.start;
    $('garden-caption').value = state.caption;
    const save = () => { const ok=page.write(state);status.textContent=ok?'Saved on this device ♡':'Couldn’t save on this device.';return ok; };
    function renderFrames() {
        const frames = state.frames.map(frame=>{
            const figure=document.createElement('figure');
            const image=document.createElement('img'),remove=document.createElement('button');
            image.src=url(frame);image.alt='Memory from week '+frame.week;image.loading='lazy';
            remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove photo from week '+frame.week);
            remove.onclick=()=>{state.frames=state.frames.filter(x=>x!==frame);save();render();};
            figure.append(image,remove);return figure;
        });
        $('garden-frames').replaceChildren(...frames);
        for (const b of $('memory-photos').querySelectorAll('button'))
            b.setAttribute('aria-pressed',String(selected(Number(b.dataset.week),Number(b.dataset.index))));
    }
    function renderGrowth() {
        const days = state.start ? Math.max(0,daysBetween(state.start,localDay())) : 0;
        const tree = $('garden-tree');
        tree.dataset.stage = days === 0 ? 'seed' : days < 14 ? 'sprout' : days < 60 ? 'sapling' : 'tree';
        tree.style.setProperty('--growth',String(Math.min(1.34, .27+Math.log1p(days)/5.6)));
        $('tree-age').textContent=state.start ? days+' '+(days===1?'day':'days')+' together ♡' : 'Plant a seed on the date your story began.';
    }
    function render() {
        renderGrowth();
        for(const toggle of toggles){
            const id=toggle.dataset.decoration,on=state.decorations.includes(id);
            toggle.setAttribute('aria-pressed',String(on));$('tree-'+id).hidden=!on;
        }
        $('garden-memory-text').textContent=state.caption;
        renderFrames();
    }
    $('tree-start').onsubmit = event => {
        event.preventDefault();
        const day=$('anniversary-date').value;
        if(!validDay(day)||day>localDay())return;
        state.start=day;save();renderGrowth();
    };
    $('garden-memory').onsubmit = event => {
        event.preventDefault();state.caption=$('garden-caption').value.trim();save();$('garden-memory-text').textContent=state.caption;
    };
    for(const toggle of toggles) toggle.onclick=()=>{
        const id=toggle.dataset.decoration;
        state.decorations=state.decorations.includes(id)?state.decorations.filter(x=>x!==id):[...state.decorations,id];
        save();render();
    };
    $('load-memory-photos').onclick=async()=>{
        const trigger=$('load-memory-photos'),list=$('memory-photos');
        trigger.disabled=true;status.textContent='Opening your photos…';
        try{
            const response=await fetch('api/weekly-notes',{cache:'no-store'});
            if(!response.ok)throw Error('Photo library could not open.');
            const {notes}=await response.json();
            const photos=[];
            for(const note of [...notes].reverse()){
                const count=Number.isInteger(note.photoCount)?Math.min(16,note.photoCount):Number(Boolean(note.hasImage));
                for(let i=0;i<count;i++){
                    const frame={week:note.week,index:i},button=document.createElement('button'),img=document.createElement('img');
                    button.type='button';button.dataset.week=frame.week;button.dataset.index=i;
                    button.setAttribute('aria-label','Frame photo '+(i+1)+' from week '+frame.week);
                    img.src=url(frame);img.alt=note.photoAlts?.[i]||'Week '+frame.week;img.loading='lazy';
                    button.append(img);
                    button.onclick=()=>{
                        if(selected(frame.week,i))state.frames=state.frames.filter(f=>f.week!==frame.week||f.index!==i);
                        else if(state.frames.length===3){status.textContent='Remove a frame before adding another.';return;}
                        else state.frames.push(frame);
                        save();renderFrames();
                    };
                    photos.push(button);
                }
            }
            list.replaceChildren(...photos);renderFrames();status.textContent=photos.length?'Choose up to three favorites.':'No weekly photos have been published yet.';
        }catch{status.textContent='Connect and sign in to load weekly photos.';}
        finally{trigger.disabled=false;}
    };
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderGrowth();});
    setInterval(renderGrowth,60000);
    render();
}
