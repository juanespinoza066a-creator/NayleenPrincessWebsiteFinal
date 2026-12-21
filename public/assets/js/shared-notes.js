import {openCloudPage} from './cloud-pages.js';
import {openPersonalPage} from './personal-pages.js';

const $ = id => document.getElementById(id);
const names = {juan:'Juan',nayleen:'Nayleen',testing:'Nayleen'};
const page = await openPersonalPage('shared-drafts');
if (page) setupExchange();

function paint(canvas, strokes) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=5;
    for (const stroke of strokes) {
        if (!stroke.points.length) continue;
        const [[x,y],...rest]=stroke.points;
        ctx.strokeStyle=stroke.color;
        ctx.beginPath();ctx.moveTo(x*canvas.width/1000,y*canvas.height/1000);
        for (const [a,b] of rest)ctx.lineTo(a*canvas.width/1000,b*canvas.height/1000);
        if(!rest.length)ctx.lineTo(x*canvas.width/1000+.1,y*canvas.height/1000);
        ctx.stroke();
    }
}

function setupExchange() {
    const status=$('shared-status'),paper=$('shared-drawing'),message=$('shared-message');
    const recipient=$('note-recipient'),list=$('inbox-list'),refresh=$('refresh-inbox');
    const upload=$('upload-note'),empty=$('inbox-empty');
    const legacy=page.read({}), drafts={}, cloud={};
    let timer, loading=false, dirty=false;
    let other=page.profile==='juan'?'nayleen':'juan',pointer=null,draft=null;
    const newDraft=()=>({id:crypto.randomUUID(),message:'',drawing:[]});
    async function saveDraft() {
        clearTimeout(timer);
        if (!dirty || !draft) return;
        const peer=other;
        const snapshot=structuredClone(draft);
        dirty=false;
        try {
            if (!cloud[peer]) {
                cloud[peer]=await openCloudPage(page.profile,'draft-'+peer);
                if (cloud[peer].value && cloud[peer].value.id!==snapshot.id) {
                    delete cloud[peer];
                    throw Error('A different cloud draft exists. Copy your current text before reopening.');
                }
            }
            await cloud[peer].write(snapshot);
            if (peer===other && !dirty) status.textContent='Draft saved to your Palace.';
        } catch(error) {
            if (peer===other) { dirty=true;status.textContent=error.message+' Keep this page open to retry.'; }
            throw error;
        }
    }
    function keep() {
        dirty=true;
        status.textContent='Saving draft…';
        clearTimeout(timer);
        timer=setTimeout(()=>void saveDraft().catch(()=>{}),900);
    }
    $('save-letter-draft').onclick=()=>void saveDraft().catch(()=>{});
    window.addEventListener('beforeunload', event=>{if(dirty && draft){event.preventDefault();event.returnValue='';}});
    const endpoint=()=> 'api/shared-notes'+(page.profile==='juan'?'?with='+other:'');
    const headers={'X-Palace-Profile':page.profile};
    async function selectPeer(peer) {
        if (loading) return;
        loading=true;
        recipient.disabled=true;
        try {
            if (dirty) await saveDraft();
            $('shared-compose').hidden=$('inbox').hidden=true;
            other=peer;pointer=null;draft=null;
            status.textContent='Opening your shared letters…';
            cloud[peer] ??= await openCloudPage(page.profile,'draft-'+peer);
            if (!cloud[peer].revision && legacy?.[peer]) {
                await cloud[peer].write(legacy[peer]);
                delete legacy[peer];
                if (Object.keys(legacy).length) page.write(legacy); else page.forget();
            }
            draft=drafts[peer]??=cloud[peer].value || newDraft();
            message.value=draft.message;paint(paper,draft.drawing);
            paper.closest('details').open=draft.drawing.length>0;
            $('shared-compose').hidden=$('inbox').hidden=false;
            status.textContent='';
            list.replaceChildren();empty.textContent='Refresh to see your latest notes.';
        } catch(error) {
            recipient.value=other;
            if (!draft) {
                draft=drafts[peer]??=legacy?.[peer] || newDraft();
                message.value=draft.message;paint(paper,draft.drawing);
            paper.closest('details').open=draft.drawing.length>0;
                $('shared-compose').hidden=$('inbox').hidden=false;
            }
            status.textContent=error.message;
        }
        finally { loading=false;recipient.disabled=false; }
    }
    $('recipient-picker').hidden=page.profile!=='juan';
    if (page.profile === 'juan') recipient.value = other;
    recipient.onchange=()=>selectPeer(recipient.value);
    message.oninput=()=>{if(draft){draft.message=message.value;keep();}};
    function point(event){
        const rect=paper.getBoundingClientRect();
        const coord=(value,start,span)=>Math.max(0,Math.min(1000,Math.round((value-start)*1000/Math.max(1,span))));
        return [coord(event.clientX,rect.left,rect.width),coord(event.clientY,rect.top,rect.height)];
    }
    paper.onpointerdown=event=>{
        if(!draft||pointer!==null||event.button!==0||draft.drawing.length>=100)return;
        if(draft.drawing.reduce((n,s)=>n+s.points.length,0)>=6000)return;
        pointer=event.pointerId;paper.setPointerCapture(pointer);
        draft.drawing.push({color:$('pen-color').value,points:[point(event)]});paint(paper,draft.drawing);
    };
    paper.onpointermove=event=>{
        if(!draft||event.pointerId!==pointer)return;
        const points=draft.drawing.at(-1).points,next=point(event),last=points.at(-1);
        if(Math.hypot(next[0]-last[0],next[1]-last[1])<3||
            draft.drawing.reduce((n,s)=>n+s.points.length,0)>=6000)return;
        points.push(next);paint(paper,draft.drawing);
    };
    function finish(event){if(event.pointerId===pointer){pointer=null;keep();}}
    paper.onpointerup=paper.onpointercancel=paper.onlostpointercapture=finish;
    $('undo-drawing').onclick=()=>{if(draft&&pointer===null){draft.drawing.pop();keep();paint(paper,draft.drawing);}};
    $('clear-drawing').onclick=()=>{if(draft&&pointer===null){draft.drawing=[];keep();paint(paper,draft.drawing);}};
    function render(notes){
        const cards=notes.map(note=>{
            const item=document.createElement('article');item.className='inbox-note';
            const by=document.createElement('h3'),text=document.createElement('p');
            by.textContent=(note.sender===page.profile?'You':names[note.sender])+' · '+new Date(note.created_at).toLocaleDateString();
            text.textContent=note.message;
            item.append(by,text);
            if(note.drawing.length){
                const drawing=document.createElement('canvas');drawing.width=720;drawing.height=480;drawing.className='note-paper';
                drawing.setAttribute('aria-label','Drawing from '+names[note.sender]);paint(drawing,note.drawing);item.append(drawing);
            }
            return item;
        });
        list.replaceChildren(...cards);empty.textContent=cards.length?'':'No notes in this inbox yet.';
    }
    refresh.onclick=async()=>{
        if(!other)return;
        const peer=other;refresh.disabled=true;status.textContent='Checking your inbox…';
        try{
            const response=await fetch(endpoint(),{headers,cache:'no-store',signal:AbortSignal.timeout(10000)});
            const result=await response.json();
            if(!response.ok)throw Error(result.error||'Couldn’t check your inbox.');
            if(other===peer){render(result.notes);status.textContent='Inbox up to date.';}
        }catch(error){if(other===peer)status.textContent=error.message;}
        finally{refresh.disabled=false;}
    };
    $('shared-compose').onsubmit=async event=>{
        event.preventDefault();
        if(!draft||pointer!==null)return;
        if(!draft.message.trim()&&!draft.drawing.length){status.textContent='Write or draw something first.';return;}
        const form=$('shared-compose'),peer=other,outgoing=draft;
        form.inert=true;recipient.disabled=true;upload.disabled=true;
        try{
            status.textContent='Uploading your note…';
            const response=await fetch(endpoint(),{method:'POST',headers:{...headers,'Content-Type':'application/json'},
                body:JSON.stringify(outgoing),signal:AbortSignal.timeout(12000)});
            const result=await response.json();
            if(!response.ok||!result.sent)throw Error(result.error||'Couldn’t upload your note.');
            clearTimeout(timer);dirty=false;
            try { if (cloud[peer]?.value?.id===outgoing.id) await cloud[peer].write(null); }
            catch { status.textContent='Letter sent. Couldn’t clear the old cloud draft.'; return; }
            if (legacy?.[peer]?.id===outgoing.id) { delete legacy[peer]; if(Object.keys(legacy).length) page.write(legacy); else page.forget(); }
            delete drafts[peer];await selectPeer(peer);status.textContent='Letter sent ♡';
        }catch(error){status.textContent=error.message+' Your draft is still here.';}
        finally{form.inert=false;recipient.disabled=false;upload.disabled=false;}
    };
    selectPeer(other);
}
