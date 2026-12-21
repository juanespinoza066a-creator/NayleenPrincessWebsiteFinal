export async function palaceRequest(routes, options, valid) {
    for (const route of routes) {
        const response=await fetch(route,{
            credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000),...options
        });
        const data=await response.json().catch(()=>null);
        // Only retry an absent route. A timed-out POST may already have committed.
        if(response.status===404 || (!data && response.status!==401 && response.status!==403))continue;
        if(!response.ok)throw Error(data?.error || 'Couldn’t reach your Palace. Please try again.');
        if(valid(data))return data;
    }
    throw Error('Connect to your updated Palace site and try again. Your writing is still here.');
}
