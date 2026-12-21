import {openCloudPage} from './cloud-pages.js';
import {openPersonalPage} from './personal-pages.js';
import {localDay, validDay, daysBetween, readableDay} from './calendar-dates.js';
import {periodEstimate, shiftedDay} from './cycle-estimate.js';

const $ = id => document.getElementById(id);
const page = await openPersonalPage('cycle');
if (page) await openCalendar();

async function openCalendar() {
    let cloud;
    try {
        cloud = await openCloudPage(page.profile,'cycle');
        const local = page.read([]), localLH = page.read([],':lh');
        if (!cloud.revision && (local.length || localLH.length)) {
            await cloud.write({periods:local,lh:localLH});
            page.forget();
            page.forget(':lh');
        }
    } catch(error) { cloud=null; $('cycle-current').textContent = error.message; }
    const saved = cloud?.value?.periods ?? [];
    let entries = (Array.isArray(saved) ? saved : []).filter(e => e && validDay(e.start) &&
        (!e.end || (validDay(e.end) && e.end >= e.start)));
    const savedTests = cloud?.value?.lh;
    let saving = false;
    let tests = new Set((Array.isArray(savedTests) ? savedTests : []).filter(validDay));
    let selected = localDay(), month = selected.slice(0, 7), editing = '';
    const start = $('cycle-start'), end = $('cycle-end'), history = $('cycle-history');
    const selection = $('cycle-selection'), message = $('cycle-current'), editor = $('cycle-editor');
    const dateFormat = new Intl.DateTimeFormat(undefined, {month:'long',year:'numeric',timeZone:'UTC'});
    const range = ({start, end}) => readableDay(start) + (start === end ? '' : ' – ' + readableDay(end));
    const activeEntry = () => entries.find(entry => entry.start === editing);
    const today = () => localDay();
    function resetEditor(keepOpen = false) {
        editing = '';
        start.max = end.max = today();
        start.value = selected > today() ? today() : selected;
        end.min = start.value;
        end.value = '';
        $('cycle-save').textContent = 'Save dates';
        $('cycle-cancel').hidden = true;
        if (!keepOpen) editor.open = false;
    }
    function edit(entry) {
        editing = entry.start;
        start.value = entry.start;
        end.min = entry.start;
        end.value = entry.end || '';
        $('cycle-save').textContent = 'Save changes';
        $('cycle-cancel').hidden = false;
        editor.open = true;
        start.focus();
    }
    function inform(text) { message.textContent = text; }
    async function commit(next, lh = tests) {
        if (saving) return false;
        if (!cloud) { inform('Connect and reopen Calendar to save.'); return false; }
        saving = true;
        inform('Saving to your Palace…');
        try {
            await cloud.write({periods:next,lh:[...lh]});
            entries = next;
            tests = lh;
            return true;
        } catch(error) { inform(error.message); return false; }
        finally { saving = false; }
    }
    function drawMonth(estimate, current, ranges, focus = false) {
        const first = new Date(month + '-01T00:00:00Z');
        const cursor = new Date(first);
        $('month-heading').textContent = dateFormat.format(first);
        const days = Array.from({length:first.getUTCDay()}, () => document.createElement('span'));
        let toFocus;
        while (cursor.getUTCMonth() === first.getUTCMonth()) {
            const date = cursor.toISOString().slice(0, 10);
            const button = document.createElement('button');
            const labels = [readableDay(date)];
            button.type = 'button';
            button.className = 'month-day';
            button.textContent = cursor.getUTCDate();
            button.setAttribute('aria-pressed', String(date === selected));
            if (date === selected) toFocus = button;
            if (date === current) { button.classList.add('today'); button.setAttribute('aria-current','date'); }
            {
                const actual = ranges.some(entry => date >= entry.start && date <= entry.end);
                const forecast = estimate && !estimate.past && date >= estimate.start && date <= [estimate.end,estimate.estimatedEnd].sort().at(-1);
                const ovulation = estimate?.ovulation;
                if (actual) {
                    button.classList.add('logged');
                    labels.push('logged period');
                } else if (forecast) {
                    button.classList.add('estimated');
                    labels.push('estimated period');
                } else if (ovulation && !estimate.past && date >= ovulation.start && date <= ovulation.end) {
                    button.classList.add('ovulation');
                    labels.push('possible ovulation');
                }
                if (tests.has(date)) { button.classList.add('lh'); labels.push('positive LH test logged'); }
            }
            button.setAttribute('aria-label', labels.join(', '));
            button.onclick = () => {
                selected = date;
                inform('');
                if (!editing) resetEditor(true);
                render(true);
            };
            button.onkeydown = event => {
                const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[event.key];
                if (step === undefined) return;
                event.preventDefault();
                go(shiftedDay(date, step), true);
            };
            days.push(button);
            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
        $('month-days').replaceChildren(...days);
        if (focus) toFocus?.focus({preventScroll:true});
    }
    function render(focus = false) {
        const current = today();
        const sorted = [...entries].sort((a,b) => b.start.localeCompare(a.start));
        const latest = sorted.find(entry => entry.start <= current);
        const estimate = periodEstimate(entries, current);
        if(cloud)window.PalaceWidget?.publish?.('cycle',JSON.stringify({profile:page.profile,value:{periods:entries,lh:[...tests]}}));
        const ranges = sorted.map((entry, i) => ({start:entry.start, end:entry.end || (i === 0 ? current : entry.start)}));
        drawMonth(estimate, current, ranges, focus);
        $('last-period').textContent = latest ? readableDay(latest.start) : '—';
        $('next-period').textContent = estimate ? range(estimate) : '—';
        $('estimate-details').textContent = !estimate ? 'Log four period starts to see your first estimate.' :
            estimate.past ? 'The estimated window passed. Log your next start to update it.' :
                'Based on your last ' + estimate.intervals + ' cycles · about ' + estimate.typical + ' days apart.';
        $('cycle-ovulation').textContent = estimate?.ovulation && !estimate.past ? range(estimate.ovulation) : '—';
        const latestDays = latest ? daysBetween(latest.start, current) + 1 : 0;
        $('cycle-phase').textContent = !latest ? '—' :
            !latest.end ? 'Logged period · Day ' + latestDays :
                latest.end === current ? 'Last logged period day' :
                    'Post-period · Day ' + daysBetween(latest.end, current);
        selection.textContent = readableDay(selected);
        const entry = sorted.find(row => row.start === selected);
        const canLog = selected <= current;
        $('start-period').hidden = !canLog;
        $('start-period').textContent = entry ? 'Edit period start' : 'Log period start';
        $('end-period').hidden = !canLog || !latest || Boolean(latest?.end) || selected < latest.start;
        $('log-lh').hidden = !canLog;
        $('log-lh').textContent = tests.has(selected) ? 'Remove logged positive LH test' : 'Log a positive LH test';
        history.replaceChildren(...sorted.map(row => {
            const item = document.createElement('div'), dates = document.createElement('p');
            item.className = 'cycle-entry';
            dates.textContent = row.end ? range(row) + ' · ' + (daysBetween(row.start,row.end) + 1) + ' days' :
                readableDay(row.start) + ' · End date open';
            const control = (label, action) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'text-button';
                button.textContent = label;
                button.onclick = action;
                return button;
            };
            item.append(dates, control('Edit', () => edit(row)), control('Delete', async () => {
                if (!confirm('Delete the entry for ' + readableDay(row.start) + '?')) return;
                if (await commit(entries.filter(entry => entry.start !== row.start))) {
                    if (editing === row.start) resetEditor();
                    render();
                    inform('Entry deleted.');
                }
            }));
            return item;
        }));
        if (!sorted.length) history.textContent = 'No period entries yet.';
    }
    function go(day, focus = false) {
        selected = day;
        month = day.slice(0, 7);
        if (!editing) resetEditor(true);
        render(focus);
    }
    function changeMonth(step) {
        const next = new Date(month + '-01T00:00:00Z');
        next.setUTCMonth(next.getUTCMonth() + step);
        if (next.getUTCFullYear() >= 1900 && next.getUTCFullYear() <= 2200)
            go(next.toISOString().slice(0, 10));
    }
    $('prev-month').onclick = () => changeMonth(-1);
    $('next-month').onclick = () => changeMonth(1);
    $('calendar-today').onclick = () => go(today());
    $('cycle-cancel').onclick = () => resetEditor(true);
    start.onchange = () => { end.min = start.value; };
    async function savePeriod(from, to, previous = '') {
        const current = today();
        if (!validDay(from) || from > current || (to && (!validDay(to) || to < from || to > current))) {
            inform('Choose dates in order, no later than today.');
            return false;
        }
        const remaining = entries.filter(entry => entry.start !== previous);
        if (remaining.some(entry => entry.start === from ||
            (to && entry.start > from && entry.start <= to) ||
            (entry.end && entry.start < from && entry.end >= from))) {
            inform('Those dates overlap an existing entry. Edit that entry to update it.');
            return false;
        }
        if (!await commit([...remaining, {start:from, end:to}])) return false;
        resetEditor();
        render();
        inform('Saved to your Palace.');
        return true;
    }
    $('cycle-form').onsubmit = event => {
        event.preventDefault();
        savePeriod(start.value, end.value, activeEntry()?.start);
    };
    $('start-period').onclick = () => {
        const entry = entries.find(row => row.start === selected);
        if (entry) edit(entry);
        else savePeriod(selected, '');
    };
    $('end-period').onclick = () => {
        const latest = [...entries].sort((a,b) => b.start.localeCompare(a.start))[0];
        if (latest && !latest.end) savePeriod(latest.start, selected, latest.start);
    };
    $('log-lh').onclick = async () => {
        if (selected > today()) return;
        const next = new Set(tests);
        if (next.has(selected)) next.delete(selected);
        else next.add(selected);
        if (!await commit(entries,next)) return;
        render();
        inform(tests.has(selected) ? 'Positive LH test saved to your Palace.' : 'Logged test removed.');
    };
    resetEditor();
    render();
}
