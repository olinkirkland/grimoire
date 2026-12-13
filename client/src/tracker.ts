import mixpanel from 'mixpanel-browser';

const CONSENT_KEY = 'analytics-consent';
// Legacy key: the old router wrote 'true' for every visitor, so only a stored 'false' reflects a real choice.
const LEGACY_KEY = 'tracking';

let isTrackingAllowed = false;
let isInitialized = false;

/** Returns the stored consent: `true`/`false`, or `null` if the user hasn't chosen yet. */
export function getConsent(): boolean | null {
    try {
        migrateLegacyConsent();
        const value = localStorage.getItem(CONSENT_KEY);
        if (value === 'true') return true;
        if (value === 'false') return false;
    } catch (error) {}
    return null;
}

function migrateLegacyConsent() {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy === null) return;
    if (legacy === 'false' && localStorage.getItem(CONSENT_KEY) === null) localStorage.setItem(CONSENT_KEY, 'false');
    localStorage.removeItem(LEGACY_KEY);
}

/** Persists the consent choice and starts/stops tracking accordingly. */
export function setConsent(consent: boolean) {
    try {
        localStorage.setItem(CONSENT_KEY, consent.toString());
        localStorage.removeItem(LEGACY_KEY);
    } catch (error) {}

    if (consent) startTracking();
    else stopTracking();
}

/** Starts tracking only if consent has been given and the host isn't localhost. Never initializes Mixpanel otherwise. */
export function startTracking() {
    if (getConsent() !== true || window.location.hostname === 'localhost') return;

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
