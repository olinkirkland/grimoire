import { describe, expect, it } from 'vitest';
import { relativeTime } from './relative-time';

const now = new Date('2026-12-21T12:00:00.000Z');
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000).toISOString();

describe('relativeTime', () => {
    it('is null without a readable time', () => {
        expect(relativeTime(undefined, now)).toBeNull();
        expect(relativeTime('', now)).toBeNull();
        expect(relativeTime('not a date', now)).toBeNull();
    });

    it('tells the time in the largest unit that fits', () => {
        expect(relativeTime(ago(0), now)).toBe('now');
        expect(relativeTime(ago(30), now)).toBe('30 seconds ago');
        expect(relativeTime(ago(5 * 60), now)).toBe('5 minutes ago');
        expect(relativeTime(ago(3 * 3600), now)).toBe('3 hours ago');
        expect(relativeTime(ago(24 * 3600), now)).toBe('yesterday');
        expect(relativeTime(ago(2 * 24 * 3600), now)).toBe('2 days ago');
        expect(relativeTime(ago(14 * 24 * 3600), now)).toBe('2 weeks ago');
        expect(relativeTime(ago(60 * 24 * 3600), now)).toBe('2 months ago');
        expect(relativeTime(ago(400 * 24 * 3600), now)).toBe('last year');
    });

    it('reads a time slightly in the future as now', () => {
        expect(relativeTime(ago(-20), now)).toBe('now');
    });
});
