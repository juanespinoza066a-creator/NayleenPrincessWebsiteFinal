import {ensureCodeLogin} from './code-login.js';

export async function openPersonalPage(name) {
    const account = await ensureCodeLogin();
    const profile = account?.profile;
    if (!['juan', 'nayleen', 'testing'].includes(profile)) {
        document.querySelector('[role=status]').textContent = 'Sign in to open this part of the Palace.';
        return null;
    }
    document.querySelector('main').querySelector('[data-personal-page]').hidden = false;
    const key = 'palace-local-v1:' + profile + ':' + name;
    return {
        forget(part = '') { try { localStorage.removeItem(key + part); } catch {} },
        profile,
        read(fallback, part = '') {
            try { return JSON.parse(localStorage.getItem(key + part)) ?? fallback; }
            catch { return fallback; }
        },
        write(value, part = '') {
            try { localStorage.setItem(key + part, JSON.stringify(value)); return true; }
            catch { return false; }
        }
    };
}

