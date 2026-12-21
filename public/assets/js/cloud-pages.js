import {onCodeLogout} from './code-login.js';

export async function openCloudPage(profile, part) {
    const query = encodeURIComponent(part);
    let url = 'api/personal-pages?part=' + query;
    const headers = {'X-Palace-Profile':profile};
    async function request(options) {
        const response = await fetch(url, {headers, cache:'no-store', signal:AbortSignal.timeout(10000), ...options});
        const data = await response.json().catch(() => null);
        if (response.status === 404 ||
            (response.ok && !Number.isInteger(data?.revision))) {
            throw Object.assign(Error('Connect to your updated Palace site to save.'), {missingRoute:true});
        }
        if (!response.ok) throw Error(data?.error || 'Couldn’t open your cloud save.');
        return data;
    }
    let first;
    try {
        url='api/companion?personal='+query;
        first=await request();
    } catch(error) {
        if(!error.missingRoute)throw error;
        url='api/personal-pages?part='+query;
        first=await request();
    }
    let revision = first.revision;
    let queue = Promise.resolve();
    const page = {
        ...first,
        write(value) {
            const snapshot = JSON.stringify(value);
            const next = queue.catch(() => {}).then(async () => {
                const state = await request({
                    method:'PUT', headers:{...headers,'Content-Type':'application/json'},
                    body:'{"revision":' + revision + ',"value":' + snapshot + '}'
                });
                revision = state.revision;
                page.value = JSON.parse(snapshot);
            });
            queue = next;
            return next;
        },
        flush:() => queue
    };
    onCodeLogout(() => queue);
    return page;
}
