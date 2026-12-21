import {openPersonalPage} from './personal-pages.js';
import {localDay, daysBetween} from './calendar-dates.js';
import {frameAlbum, photoKey, photoUrl, weeklyPhotos} from './garden-photos.js';

const ANNIVERSARY = '2026-08-02';
const themes = [
    {id:'lilies', name:'Lily garden', image:'rooms/lilies.webp'},
    {id:'stars', name:'Starlit room', image:'rooms/stars.webp'},
    {id:'brew', name:'Cozy café', image:'rooms/brew.webp'}
];
const decor = [
    {id:'lilies', name:'Lilies', image:'collectibles/lilies.webp', left:'33%'},
    {id:'frog', name:'Frog plush', image:'collectibles/frog.webp', left:'49%'},
    {id:'bunny', name:'Bunny plush', image:'collectibles/bunny.webp', right:'5%'},
    {id:'ribbon', name:'Palace ribbons', image:'garden/ribbon.webp', branch:true},
    {id:'rose', name:'Keepsake rose', image:'collectibles/rose.webp', right:'24%'},
    {id:'lantern', name:'Hanging stars', image:'garden/star.webp', branch:true}
];
const $ = id => document.getElementById(id);
const page = await openPersonalPage('tree');
if (page) setupGarden();

function choice({name, image}, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'garden-choice';
    if (image) {
        const art = document.createElement('img');
        art.alt = '';
        art.src = 'assets/images/' + image;
        button.append(art);
    }
    const label = document.createElement('span');
    label.textContent = name;
    button.append(label);
    button.onclick = action;
    return button;
}

function validFrame(f) {
    return f && Number.isInteger(f.week) && f.week >= 1 && f.week <= 52 &&
        Number.isInteger(f.index) && f.index >= 0 && f.index < 16;
}

function setupGarden() {
    const saved = page.read({});
    const state = {
        theme:themes.some(theme => theme.id === saved?.theme) ? saved.theme : 'lilies',
        decor:Array.isArray(saved?.decor) ? saved.decor.filter(id => decor.some(item => item.id === id)) :
            ['lilies', 'frog', ...(saved?.decorations?.includes('bows') ? ['ribbon'] : []),
                ...(saved?.decorations?.some(x => x === 'stars' || x === 'hearts') ? ['lantern'] : [])],
        frames:Array.from({length:3}, (_, i) => validFrame(saved?.frames?.[i]) ? saved.frames[i] : null),
        caption:typeof saved?.caption === 'string' ? saved.caption.slice(0, 160) : '',
        watered:typeof saved?.watered === 'string' ? saved.watered : ''
    };
    const stage = $('garden-stage'), gardenTree = $('garden-tree'), status = $('corner-status');
    const picker = $('garden-picker'), pickerStatus = $('picker-status'), photos = $('memory-photos');
    const retry = $('retry-photos'), remove = $('remove-photo'), album = frameAlbum(page.profile);
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const frameButtons = [], frameUrls = new Map();
    let pickerSlot = 0, pickerRequest = null, catalog = null, selecting = false, speechTimer, line = 0, frameRender = 0;
    $('garden-caption').value = state.caption;

    function keep(next, message) {
        if (!page.write(next)) {
            status.textContent = 'Couldn’t save on this device.';
            say(status.textContent);
            return false;
        }
        Object.assign(state, next);
        status.textContent = message;
        return true;
    }
    function say(message) {
        const speech = $('garden-speech');
        speech.textContent = message;
        speech.hidden = false;
        clearTimeout(speechTimer);
        speechTimer = setTimeout(() => { speech.hidden = true; }, 3400);
    }
    function renderAge() {
        const day = localDay();
        const days = Math.max(0, daysBetween(ANNIVERSARY, day));
        $('tree-age').textContent = new Intl.NumberFormat().format(days) + (days === 1 ? ' day together' : ' days together');
        gardenTree.dataset.stage = days === 0 ? 'seed' : days < 14 ? 'sprout' : days < 65 ? 'sapling' : 'tree';
        gardenTree.style.setProperty('--growth', String(days < 14 ? .85 : Math.min(1.06, .38 + Math.log1p(days) / 8)));
        $('water-tree').disabled = state.watered === day;
        $('water-tree').lastChild.textContent = state.watered === day ? ' Watered today' : ' Water';
    }
    function toggleTab(tab) {
        for (const option of tabs) {
            const active = option === tab;
            option.setAttribute('aria-selected', String(active));
            option.tabIndex = active ? 0 : -1;
            $(option.getAttribute('aria-controls')).hidden = !active;
        }
    }
    for (const tab of tabs) {
        tab.onclick = () => toggleTab(tab);
        tab.onkeydown = event => {
            const index = tabs.indexOf(tab);
            const selected = {ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length, Home:0, End:tabs.length - 1}[event.key];
            if (selected === undefined) return;
            event.preventDefault();
            toggleTab(tabs[selected]);
            tabs[selected].focus();
        };
    }
    const themeChoices = themes.map(theme => choice(theme, () => {
        if (keep({...state, theme:theme.id}, theme.name + ' selected.')) renderStyle();
    }));
    const decorChoices = decor.map(item => choice(item, () => {
        const selected = state.decor.includes(item.id);
        const next = selected ? state.decor.filter(id => id !== item.id) : [...state.decor, item.id];
        if (keep({...state, decor:next}, item.name + (selected ? ' removed.' : ' placed.'))) renderStyle();
    }));
    $('scenery-choices').append(...themeChoices);
    $('decor-choices').append(...decorChoices);
    function renderStyle() {
        stage.dataset.theme = state.theme;
        themes.forEach((theme, i) => themeChoices[i].setAttribute('aria-pressed', String(theme.id === state.theme)));
        const floor = [], branches = [];
        decor.forEach((item, i) => {
            const on = state.decor.includes(item.id);
            decorChoices[i].setAttribute('aria-pressed', String(on));
            if (!on) return;
            const icon = () => {
                const image = document.createElement('img');
                image.src = 'assets/images/' + item.image;
                image.alt = '';
                return image;
            };
            if (item.branch) {
                const placements = item.id === 'ribbon' ? [[29,34],[64,41],[48,19]] : [[42,33],[60,48],[26,51]];
                for (const [x,y] of placements) {
                    const image = icon();
                    image.style.left = x + '%';
                    image.style.top = y + '%';
                    branches.push(image);
                }
            } else {
                const image = icon();
                image.style.left = item.left || 'auto';
                image.style.right = item.right || 'auto';
                floor.push(image);
            }
        });
        $('garden-decor').replaceChildren(...floor);
        $('garden-ornaments').replaceChildren(...branches);
    }

    function renderFrames() {
        const generation = ++frameRender;
        state.frames.forEach(async (frame, i) => {
            const button = frameButtons[i];
            const label = 'Frame ' + (i + 1);
            const previousUrl = frameUrls.get(i);
            if (previousUrl) {
                URL.revokeObjectURL(previousUrl);
                frameUrls.delete(i);
            }
            button.textContent = '+';
            button.setAttribute('aria-label', (frame ? 'Change photo in ' : 'Add photo to ') + label);
            $('frame-choices').children[i].lastChild.textContent = label + (frame ? ' · Change' : ' · Add');
            if (!frame) return;
            const blob = await album.read(frame);
            if (frameRender !== generation) return;
            const image = document.createElement('img');
            image.alt = frame.alt || 'Memory from week ' + frame.week;
            image.onerror = () => image.remove();
            image.src = blob ? URL.createObjectURL(blob) : photoUrl(frame);
            if (blob) frameUrls.set(i, image.src);
            button.append(image);
        });
    }
    function openPicker(slot) {
        if (selecting) return;
        pickerSlot = slot;
        $('picker-title').textContent = 'Choose a photo for frame ' + (slot + 1);
        remove.hidden = !state.frames[slot];
        if (!picker.open) picker.showModal();
        if (catalog) renderPicker();
        else void loadPhotos();
    }
    function renderPicker() {
        retry.hidden = true;
        pickerStatus.textContent = catalog.length ? '' : 'No published weekly photos yet.';
        const current = state.frames[pickerSlot];
        photos.replaceChildren(...catalog.map(frame => {
            let ready = false;
            const button = choice({name:frame.label}, async () => {
                if (selecting || !ready) return;
                selecting = true;
                retry.hidden = true;
                pickerStatus.textContent = 'Placing your photo…';
                const slot = pickerSlot;
                const next = [...state.frames];
                const replaced = next[slot];
                next[slot] = {week:frame.week, index:frame.index, alt:frame.alt};
                try {
                    await album.remember(frame, img);
                    if (!keep({...state, frames:next}, 'Memory framed.')) {
                        pickerStatus.textContent = status.textContent;
                        return;
                    }
                    if (replaced && !next.some(f => f && photoKey(f) === photoKey(replaced))) void album.remove(replaced);
                    picker.close();
                    renderFrames();
                    say('A memory to keep ♡');
                } finally { selecting = false; }
            });
            button.setAttribute('aria-label', frame.label + ' · Photo ' + (frame.index + 1));
            button.setAttribute('aria-pressed', String(Boolean(current && photoKey(current) === photoKey(frame))));
            const img = document.createElement('img');
            img.alt = frame.alt;
            img.loading = 'lazy';
            button.disabled = true;
            img.onload = () => { ready = true; button.disabled = false; };
            img.onerror = () => {
                button.lastChild.textContent = frame.label + ' · Unavailable';
                retry.hidden = false;
            };
            img.src = photoUrl(frame);
            button.prepend(img);
            return button;
        }));
    }
    async function loadPhotos() {
        if (pickerRequest) return pickerRequest;
        photos.replaceChildren();
        retry.hidden = true;
        pickerStatus.textContent = 'Opening your weekly photos…';
        pickerRequest = (async () => {
            try {
                const response = await fetch('api/weekly-notes', {credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
                if (response.status === 401) throw Error('Sign in online to open your weekly photos.');
                if (!response.ok) throw Error('Couldn’t reach your weekly photos.');
                const {notes} = await response.json();
                if (!Array.isArray(notes)) throw Error('The weekly photos couldn’t load.');
                catalog = weeklyPhotos(notes);
                renderPicker();
            } catch (error) {
                pickerStatus.textContent = navigator.onLine ? error.message : 'Connect to open your weekly photos.';
                retry.hidden = false;
            } finally { pickerRequest = null; }
        })();
        return pickerRequest;
    }
    retry.onclick = () => { catalog = null; void loadPhotos(); };
    $('close-picker').onclick = () => { if (!selecting) picker.close(); };
    picker.oncancel = event => { if (selecting) event.preventDefault(); };
    remove.onclick = () => {
        if (selecting) return;
        const removed = state.frames[pickerSlot];
        const next = state.frames.map((frame, i) => i === pickerSlot ? null : frame);
        if (!keep({...state, frames:next}, 'Frame emptied.')) return;
        if (removed && !next.some(frame => frame && photoKey(frame) === photoKey(removed))) void album.remove(removed);
        picker.close();
        renderFrames();
    };
    for (let i = 0; i < 3; i++) {
        const button = choice({name:'Frame ' + (i + 1)}, () => openPicker(i));
        $('frame-choices').append(button);
        const frame = document.createElement('button');
        frame.type = 'button';
        frame.className = 'garden-frame';
        frame.onclick = () => openPicker(i);
        frameButtons.push(frame);
        $('garden-frames').append(frame);
    }
    $('garden-espurr').onclick = () => {
        const lines = [state.caption || 'I saved you a spot by our tree ♡', 'We’ve grown a little more today!', 'The blossoms are keeping our memories safe.'];
        say(lines[line++ % lines.length]);
    };
    $('garden-memory').onsubmit = event => {
        event.preventDefault();
        if (keep({...state, caption:$('garden-caption').value.trim()}, 'Memory saved.')) say('I’ll keep it safe ♡');
    };
    $('water-tree').onclick = () => {
        const today = localDay();
        if (state.watered === today || !keep({...state, watered:today}, 'Tree watered today.')) return;
        renderAge();
        stage.classList.add('garden-bloom');
        setTimeout(() => stage.classList.remove('garden-bloom'), 1400);
        say('A little love goes a long way ♡');
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) renderAge(); });
    setInterval(renderAge, 60000);
    renderAge();
    renderStyle();
    renderFrames();
}
