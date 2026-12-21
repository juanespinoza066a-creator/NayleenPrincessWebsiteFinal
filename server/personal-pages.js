import {body, db, reply, sameOrigin, session} from './common.js';
import {ROOMS, PRIZES, freshState, unlockedRooms} from './game-rules.js';
import {loadPlayer} from './player-save.js';
import {validDrawing} from './shared-note-drawing.js';

const rooms = new Set(ROOMS.map(room => room.id));
const prizes = new Set(PRIZES.map(prize => prize.id));
const day = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
    const time = Date.parse(value + 'T00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
const bounded = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
function allowed(profile, part) {
    return ['garden','cycle'].includes(part) ||
        (profile === 'juan' ? ['draft-nayleen','draft-testing'].includes(part) : part === 'draft-juan');
}
function normalize(part, value) {
    if (value === null && part.startsWith('draft-')) return null;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    if (part === 'garden') {
        const {theme, decor, frames} = value;
        if (!rooms.has(theme) || !Array.isArray(decor) || decor.length > 6 || !Array.isArray(frames) || frames.length !== 3 ||
            !decor.every(x => x === null || prizes.has(x)) ||
            !frames.every(x => x === null || (bounded(x?.week,1,52) && bounded(x?.index,0,15)))) return;
        const styles=['gold','lavender','rose','pearl','wood'];
        if(value.frameStyles!==undefined && (!Array.isArray(value.frameStyles) || value.frameStyles.length!==3 || !value.frameStyles.every(x=>styles.includes(x))))return;
        return {theme,decor:[],frames:frames.map(x=>x && {week:x.week,index:x.index}),
            frameStyles:value.frameStyles??['gold','gold','gold']};
    }
    if (part === 'cycle') {
        const {periods, lh} = value;
        if (!Array.isArray(periods) || periods.length > 300 || !Array.isArray(lh) || lh.length > 1000 ||
            !periods.every(entry => day(entry?.start) && (entry.end === '' || (day(entry.end) && entry.end >= entry.start))) ||
            !lh.every(day) || new Set(periods.map(x => x.start)).size !== periods.length) return;
        return {periods:periods.map(({start,end})=>({start,end})),lh:[...new Set(lh)]};
    }
    if (typeof value.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value.id) ||
        typeof value.message !== 'string' || value.message.length > 3000 || !validDrawing(value.drawing)) return;
    return {id:value.id, message:value.message, drawing:value.drawing.map(({color,points})=>({color,points}))};
}
export async function handlePersonalPage(req, res, part) {
    if (!['GET','PUT'].includes(req.method)) return reply(res,405,{error:'Please try another action.'});
    if (req.method === 'PUT' && !sameOrigin(req)) return reply(res,403,{error:'Open the Palace to save.'});
    try {
        const account = await session(req);
        if (!account) return reply(res,401,{error:'Sign in online to open your cloud save.'});
        if (req.headers['x-palace-profile'] !== account.profile) return reply(res,409,{error:'The signed-in profile changed.'});
        if (!allowed(account.profile,part)) return reply(res,400,{error:'That page is unavailable.'});
        const filter = 'profile=eq.' + account.profile + '&part=eq.' + part;
        if (req.method === 'GET') {
            const get = db('carnival_personal_pages?'+filter+'&select=value,revision&limit=1');
            if (part !== 'garden') return reply(res,200,(await get)[0] ?? {value:null,revision:0});
            const [rows, save] = await Promise.all([get,loadPlayer(account.profile)]);
            const state = save.state ?? freshState();
            return reply(res,200,{...(rows[0] ?? {value:null,revision:0}), room:state.room,
                outfit:state.outfit, owned:state.prizes, ownedRooms:unlockedRooms(state), progressRevision:save.revision});
        }
        let data;
        try { data=await body(req); } catch { return reply(res,400,{error:'That save couldn’t be read.'}); }
        const value=normalize(part,data?.value), revision=data?.revision;
        if (value === undefined || !bounded(revision,0,2147483646)) return reply(res,400,{error:'That save couldn’t be read.'});
        const next = {revision:revision+1,value};
        const rows=revision === 0 ? await db('carnival_personal_pages?on_conflict=profile,part&select=revision',{
            method:'POST',prefer:'resolution=ignore-duplicates,return=representation',body:{profile:account.profile,part,...next}
        }) : await db('carnival_personal_pages?'+filter+'&revision=eq.'+revision+'&select=revision',{
            method:'PATCH',prefer:'return=representation',body:next
        });
        if (!rows?.length) return reply(res,409,{error:'This page changed on another device. Reopen it before saving.'});
        return reply(res,200,rows[0]);
    } catch (error) {
        if (['42P01','PGRST205','42501'].includes(error.dbCode))
            return reply(res,503,{error:'Cloud storage hasn’t been set up for this Palace site yet.'});
        return reply(res,503,{error:'Cloud saving is unavailable. Check your connection and try again.'});
    }
}
