import { reactive } from 'vue';

// The one tooltip on screen: `v-tooltip` (directives/tooltip.ts) sets it after a short delay, App.vue draws it
// with ui/Tooltip. Only one control shows a tooltip at a time.
export const TOOLTIP_ID = 'app-tooltip';
/** How long the pointer rests on (or keyboard focus stays on) a control before its tooltip opens, in ms. */
export const TOOLTIP_DELAY = 400;

export const tooltipState = reactive<{ text: string; anchor: HTMLElement | null }>({ text: '', anchor: null });

let timer: ReturnType<typeof setTimeout> | null = null;

function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
}

function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') hideTooltip();
}

function onScroll() {
    hideTooltip();
}

/** Opens `text` on `anchor` after the delay (at once with `delay` 0). */
export function scheduleTooltip(anchor: HTMLElement, text: string, delay = TOOLTIP_DELAY) {
    clearTimer();
    if (!text) return;
    timer = setTimeout(() => {
        timer = null;
        if (!anchor.isConnected) return;
        tooltipState.text = text;
        tooltipState.anchor = anchor;
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('scroll', onScroll, true);
    }, delay);
}

/** Closes the tooltip (and a pending one); with `anchor`, only if it belongs to that control. */
export function hideTooltip(anchor?: HTMLElement) {
    if (anchor && tooltipState.anchor && tooltipState.anchor !== anchor) return;
    clearTimer();
    if (!tooltipState.anchor) return;
    tooltipState.anchor = null;
    tooltipState.text = '';
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('scroll', onScroll, true);
}

/** Changes the text of an open tooltip, if it is on `anchor` (closes it when the text is now empty). */
export function retextTooltip(anchor: HTMLElement, text: string) {
    if (tooltipState.anchor !== anchor) return;
    if (text) tooltipState.text = text;
    else hideTooltip(anchor);
}
