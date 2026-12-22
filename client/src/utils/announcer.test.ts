import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { announce, ANNOUNCE_DELAY, ANNOUNCER_ATTRIBUTE, liveRegion } from './announcer';

describe('announcer', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('makes one shared, polite, visually hidden live region', () => {
        const region = liveRegion();
        expect(liveRegion()).toBe(region);
        expect(document.querySelectorAll(`[${ANNOUNCER_ATTRIBUTE}]`)).toHaveLength(1);
        expect(region.getAttribute('aria-live')).toBe('polite');
        expect(region.getAttribute('role')).toBe('status');
        expect(region.getAttribute('aria-atomic')).toBe('true');
        expect(region.style.position).toBe('absolute');
        expect(region.style.overflow).toBe('hidden');
    });

    it('clears the region, then says the message a moment later', () => {
        announce('Moved to position 2 of 3');
        const region = liveRegion();
        expect(region.textContent).toBe('');
        vi.advanceTimersByTime(ANNOUNCE_DELAY);
        expect(region.textContent).toBe('Moved to position 2 of 3');
        announce('Moved to position 2 of 3');
        expect(region.textContent).toBe('');
        vi.advanceTimersByTime(ANNOUNCE_DELAY);
        expect(region.textContent).toBe('Moved to position 2 of 3');
    });

    it('lets a newer message replace one not yet said', () => {
        announce('first');
        announce('second');
        vi.advanceTimersByTime(ANNOUNCE_DELAY);
        expect(liveRegion().textContent).toBe('second');
    });

    it('makes the region again when it was taken out of the page', () => {
        liveRegion().remove();
        announce('back');
        vi.advanceTimersByTime(ANNOUNCE_DELAY);
        const region = document.querySelector(`[${ANNOUNCER_ATTRIBUTE}]`);
        expect(region?.textContent).toBe('back');
    });
});
