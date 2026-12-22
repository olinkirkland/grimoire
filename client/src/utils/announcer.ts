// One shared polite live region for short status messages to screen readers (e.g. "Moved to position 3 of 5").
// It is made on first use, appended to <body> and visually hidden. Each message clears the region first, then
// fills it a moment later, so the same message said twice is read twice.

/** The attribute on the shared live region. */
export const ANNOUNCER_ATTRIBUTE = 'data-announcer';

/** How long the region stays empty before a message, so screen readers notice the change. */
export const ANNOUNCE_DELAY = 50;

const HIDDEN_STYLE: Record<string, string> = {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: '0',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    'clip-path': 'inset(50%)',
    'white-space': 'nowrap',
    border: '0'
};

let region: HTMLElement | null = null;
let pending: ReturnType<typeof setTimeout> | undefined;

/** The shared live region, made (or made again, if it was taken out of the page) when needed. */
export function liveRegion(): HTMLElement {
    if (region?.isConnected) return region;
    region = document.querySelector<HTMLElement>(`[${ANNOUNCER_ATTRIBUTE}]`) ?? document.createElement('div');
    region.setAttribute(ANNOUNCER_ATTRIBUTE, '');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    for (const [property, value] of Object.entries(HIDDEN_STYLE)) region.style.setProperty(property, value);
    if (!region.isConnected) document.body.append(region);
    return region;
}

/** Says `message` through the shared live region (a newer message replaces one not yet said). */
export function announce(message: string) {
    const target = liveRegion();
    clearTimeout(pending);
    target.textContent = '';
    pending = setTimeout(() => {
        target.textContent = message;
        pending = undefined;
    }, ANNOUNCE_DELAY);
}
