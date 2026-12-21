export function localDay(date = new Date()) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0,10);
}
export function validDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0,10) === value;
}
export function daysBetween(start,end) {
    return (Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z')) / 86400000;
}
export function readableDay(value) {
    return new Date(value+'T12:00:00Z').toLocaleDateString(undefined,{dateStyle:'medium',timeZone:'UTC'});
}
