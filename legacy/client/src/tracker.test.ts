import mixpanel from 'mixpanel-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('mixpanel-browser', () => ({
    default: { init: vi.fn(), reset: vi.fn(), track: vi.fn() }
}));

describe('tracker consent', () => {
    let tracker: typeof import('./tracker');

    beforeEach(async () => {
        localStorage.clear();
        vi.unstubAllGlobals();
        vi.stubGlobal('location', { hostname: 'example.com' });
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
        localStorage.setItem('analytics-consent', 'true');
        expect(tracker.getConsent()).toBe(true);
        tracker.startTracking();
        expect(mixpanel.init).toHaveBeenCalledTimes(1);
        tracker.trackEvent('x');
        expect(mixpanel.track).toHaveBeenCalledWith('x', undefined);
    });

    it('does not init when consent is false', () => {
        localStorage.setItem('analytics-consent', 'false');
        expect(tracker.getConsent()).toBe(false);
        tracker.startTracking();
        expect(mixpanel.init).not.toHaveBeenCalled();
    });

    it('setConsent persists and starts/stops tracking', () => {
        tracker.setConsent(true);
        expect(localStorage.getItem('analytics-consent')).toBe('true');
        expect(mixpanel.init).toHaveBeenCalledTimes(1);
        tracker.setConsent(false);
        expect(localStorage.getItem('analytics-consent')).toBe('false');
        expect(tracker.getConsent()).toBe(false);
        tracker.trackEvent('x');
        expect(mixpanel.track).not.toHaveBeenCalled();
    });

    it('ignores legacy tracking=true and removes the legacy key', () => {
        localStorage.setItem('tracking', 'true');
        expect(tracker.getConsent()).toBeNull();
        expect(localStorage.getItem('tracking')).toBeNull();
    });

    it('treats legacy tracking=false as a decline and removes the legacy key', () => {
        localStorage.setItem('tracking', 'false');
        expect(tracker.getConsent()).toBe(false);
        expect(localStorage.getItem('tracking')).toBeNull();
        expect(localStorage.getItem('analytics-consent')).toBe('false');
    });

    it('never inits on localhost, even with consent', () => {
        vi.stubGlobal('location', { hostname: 'localhost' });
        tracker.setConsent(true);
        expect(tracker.getConsent()).toBe(true);
        expect(mixpanel.init).not.toHaveBeenCalled();
    });
});
