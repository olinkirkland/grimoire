/** The steps a relative time is told in, largest first, with how many seconds each holds. */
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 60 * 60],
    ['month', 30 * 24 * 60 * 60],
    ['week', 7 * 24 * 60 * 60],
    ['day', 24 * 60 * 60],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1]
];

/**
 * How long ago an ISO time was, in words ("2 days ago", "yesterday", "now"), in the largest unit that fits.
 * Returns null for a missing or unreadable time. A time a little in the future (clock skew) reads as now.
 */
export function relativeTime(iso: string | undefined, now: Date = new Date(), locale = 'en'): string | null {
    if (!iso) return null;
    const then = Date.parse(iso);
    if (Number.isNaN(then)) return null;
    const seconds = Math.max(0, Math.round((now.getTime() - then) / 1000));
    const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    for (const [unit, size] of UNITS) {
        if (seconds >= size || unit === 'second') {
            return format.format(-Math.floor(seconds / size), unit);
        }
    }
    return null;
}
