import {body, db, reply, sameOrigin, session} from '../server/common.js';

const profiles = new Set(['juan', 'nayleen', 'testing']);
import {validDrawing} from '../server/shared-note-drawing.js';

const drafts = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export default async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') return reply(res, 405, {error:'Please try another action.'});
    if (req.method === 'POST' && !sameOrigin(req)) return reply(res, 403, {error:'Open the Palace to upload your note.'});
    try {
        const auth = await session(req);
        if (!auth) return reply(res, 401, {error:'Sign in to see shared notes.'});
        if (!profiles.has(auth.profile)) return reply(res, 403, {error:'This profile can’t open shared notes.'});
        if (req.headers['x-palace-profile'] !== auth.profile)
            return reply(res, 409, {error:'The signed-in profile changed. Reopen Shared notes.'});
        const other = auth.profile === 'juan'
            ? new URL(req.url || '/', 'https://palace.invalid').searchParams.get('with') : 'juan';
        if (auth.profile === 'juan' && other !== 'nayleen' && other !== 'testing')
            return reply(res, 400, {error:'Choose which inbox to open.'});
        if (req.method === 'GET') {
            const me = auth.profile;
            const pair = `or=(and(sender.eq.${me},recipient.eq.${other}),and(sender.eq.${other},recipient.eq.${me}))`;
            const notes = await db('carnival_shared_notes?select=id,sender,created_at,message,drawing&'+pair+'&order=created_at.desc,id.desc&limit=12');
            return reply(res, 200, {notes});
        }
        let draft;
        try { draft = await body(req); }
        catch { return reply(res, 400, {error:'That note is too big or couldn’t be read.'}); }
        const message = typeof draft?.message === 'string' ? draft.message.trim() : '';
        if (!draft || typeof draft.id !== 'string' || !drafts.test(draft.id) ||
            message.length > 3000 || !validDrawing(draft.drawing) || (!message && !draft.drawing.length))
            return reply(res, 400, {error:'Add a message or drawing before uploading.'});
        const drawing = draft.drawing.map(({color,points}) => ({color,points}));
        await db('carnival_shared_notes?on_conflict=sender,recipient,id', {
            method:'POST', prefer:'resolution=ignore-duplicates,return=minimal',
            body:{id:draft.id,sender:auth.profile,recipient:other,message,drawing}
        });
        return reply(res, 200, {sent:true});
    } catch {
        return reply(res, 503, {error:'Shared notes are unavailable. Your draft is still here.'});
    }
}
