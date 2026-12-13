import mixpanel from 'mixpanel-browser';

const CONSENT_KEY = 'tracking';

let isTrackingAllowed = false;
let isInitialized = false;

/** Returns the stored consent: `true`/`false`, or `null` if the user hasn't chosen yet. */
export function getConsent(): boolean | null {
    try {
        const value = localStorage.getItem(CONSENT_KEY);
        if (value === 'true') return true;
        if (value === 'false') return false;
    } catch (error) {}
    return null;
}

/** Persists the consent choice and starts/stops tracking accordingly. */
export function setConsent(consent: boolean) {
    try {
        localStorage.setItem(CONSENT_KEY, consent.toString());
    } catch (error) {}

    if (consent) startTracking();
    else stopTracking();
}

/** Starts tracking only if consent has been given. Never initializes Mixpanel otherwise. */
export function startTracking() {
    if (getConsent() !== true) return;

    try {
        if (!isInitialized) {
            mixpanel.init('af6159e7511c8ee7401aa33f6271f41d');
            isInitialized = true;
        }
        isTrackingAllowed = true;
    } catch (error) {}
}

export function stopTracking() {
    try {
        if (isInitialized) mixpanel.reset();
    } catch (error) {}

    isTrackingAllowed = false;
}

export function trackEvent(eventName: string, data?: Record<string, any>) {
    if (!isTrackingAllowed) return;
    mixpanel.track(eventName, data);
}
