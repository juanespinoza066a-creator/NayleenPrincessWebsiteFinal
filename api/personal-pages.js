import {handlePersonalPage} from '../server/personal-pages.js';

export default function handler(req, res) {
    const url = new URL(req.url || '/', 'https://palace.invalid');
    return handlePersonalPage(req, res, url.searchParams.get('part'));
}
