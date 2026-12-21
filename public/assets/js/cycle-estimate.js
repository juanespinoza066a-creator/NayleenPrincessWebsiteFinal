import {daysBetween, validDay} from './calendar-dates.js';

export function shiftedDay(day, step) {
    return new Date(Date.parse(day + 'T00:00:00Z') + step * 86400000).toISOString().slice(0, 10);
}

function median(sorted) {
    const i = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[i] : Math.round((sorted[i - 1] + sorted[i]) / 2);
}

export function periodEstimate(entries, today) {
    const starts = [...new Set(entries.map(entry => entry.start)
        .filter(day => validDay(day) && day <= today))].sort().slice(-7);
    // Estimate from three to six observed intervals, without guessing a first cycle.
    if (starts.length < 4) return null;
    const lengths = starts.slice(1).map((day, i) => daysBetween(starts[i], day)).sort((a,b) => a - b);
    const typical = median(lengths);
    const latest = starts.at(-1);
    const start = shiftedDay(latest, Math.max(1, lengths[0] - 1));
    const end = shiftedDay(latest, lengths.at(-1) + 1);
    const recent = entries.filter(entry => starts.includes(entry.start) && validDay(entry.end) &&
        entry.end >= entry.start && entry.end <= today);
    const durations = recent.map(entry => daysBetween(entry.start, entry.end) + 1).sort((a,b) => a - b);
    const likely = shiftedDay(latest, typical);
    const estimatedEnd = shiftedDay(likely, durations.length ? median(durations) - 1 : 0);
    // Broad calendar-only range. A date estimate cannot confirm ovulation.
    const earliestOvulation = shiftedDay(start, -19);
    const ovulationEnd = shiftedDay(end, -7);
    const ovulationStart = [earliestOvulation, shiftedDay(latest, 1)].sort().at(-1);
    return {start, end, typical, likely, estimatedEnd, past:today > end, intervals:lengths.length,
        ovulation:ovulationStart <= ovulationEnd ? {start:ovulationStart, end:ovulationEnd} : null};

}
