import mixpanel from 'mixpanel-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('mixpanel-browser', () => ({
    default: { init: vi.fn(), reset: vi.fn(), track: vi.fn() }
}));

describe('tracker consent', () => {
    let tracker: typeof import('./tracker');

    beforeEach(async () => {
        localStorage.clear();
        vi.clearAllMocks();
        vi.resetModules();
        tracker = await import('./tracker');
    });

    it('does not init when consent is unset', () => {
        expect(tracker.getConsent()).toBeNull();
        tracker.startTracking();
        tracker.trackEvent('x');
        expect(mixpanel.init).not.toHaveBeenCalled();
        expect(mixpanel.track).not.toHaveBeenCalled();
    });

    it('inits when consent is true', () => {
        localStorage.setItem('tracking', 'true');
        expect(tracker.getConsent()).toBe(true);
        tracker.startTracking();
        expect(mixpanel.init).toHaveBeenCalledTimes(1);
        tracker.trackEvent('x');
        expect(mixpanel.track).toHaveBeenCalledWith('x', undefined);
    });

    it('does not init when consent is false', () => {
        localStorage.setItem('tracking', 'false');
        expect(tracker.getConsent()).toBe(false);
        tracker.startTracking();
        expect(mixpanel.init).not.toHaveBeenCalled();
    });

    it('setConsent persists and starts/stops tracking', () => {
        tracker.setConsent(true);
        expect(localStorage.getItem('tracking')).toBe('true');
        expect(mixpanel.init).toHaveBeenCalledTimes(1);
        tracker.setConsent(false);
        expect(localStorage.getItem('tracking')).toBe('false');
        expect(tracker.getConsent()).toBe(false);
        tracker.trackEvent('x');
        expect(mixpanel.track).not.toHaveBeenCalled();
    });
});
