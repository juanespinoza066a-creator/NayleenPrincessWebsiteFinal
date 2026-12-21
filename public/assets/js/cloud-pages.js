import {onCodeLogout} from './code-login.js';

export async function openCloudPage(profile, part) {
    const url='api/personal-pages?part='+part;
    const headers={'X-Palace-Profile':profile};
    let revision;
    async function request(options) {
        const response=await fetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(10000),...options});
        const data=await response.json().catch(()=>null);
        if(response.status===404)throw Error('The cloud-save update is missing from this Palace website.');
        if (!response.ok || !Number.isInteger(data?.revision)) throw Error(data?.error || 'Couldn’t open your cloud save.');
        return data;
    }
    const first=await request();
    revision=first.revision;
    let queue=Promise.resolve();
    const page={
        ...first,
        write(value) {
            const snapshot=JSON.stringify(value);
            const next=queue.catch(()=>{}).then(async()=>{
                const state=await request({method:'PUT',headers:{...headers,'Content-Type':'application/json'},
                    body:'{"revision":'+revision+',"value":'+snapshot+'}'});
                revision=state.revision;
                page.value=JSON.parse(snapshot);
            });
            queue=next;
            return next;
        },
        flush:()=>queue
    };
    onCodeLogout(()=>queue);
    return page;
}
