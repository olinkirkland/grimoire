import type { Directive } from 'vue';
import { hideTooltip, retextTooltip, scheduleTooltip, TOOLTIP_ID } from '@/controllers/tooltip';

// `v-tooltip="text"`: a short hint in the Popover look, in place of the native `title` attribute (a guard test
// forbids that). It opens after a short delay while the pointer rests on the control or keyboard focus is on it,
// and closes on leave, blur, a press, scrolling or Escape. An empty value shows nothing. Keep the control's
// `aria-label`: the tooltip is only linked by `aria-describedby` when the control has no label of its own.
// Import it as `vTooltip` in a component's <script setup>; App.vue draws the tooltip itself.

interface TooltipHost extends HTMLElement {
    _tooltip?: { text: string; cleanup: () => void };
}

function textOf(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function keyboardFocus(el: HTMLElement): boolean {
    try {
        return el.matches(':focus-visible');
    } catch {
        return true; // A browser without :focus-visible: show it for every focus
    }
}

export const vTooltip: Directive<TooltipHost, string | undefined | null> = {
    mounted(el, binding) {
        const show = () => {
            const text = el._tooltip?.text ?? '';
            if (!text) return;
            if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
                el.setAttribute('aria-describedby', TOOLTIP_ID);
            }
            scheduleTooltip(el, text);
        };
        const hide = () => {
            hideTooltip(el);
            if (el.getAttribute('aria-describedby') === TOOLTIP_ID) el.removeAttribute('aria-describedby');
        };
        const onEnter = (event: Event) => {
            // A tap is not a hover; touch screens get no tooltips
            if ((event as PointerEvent).pointerType !== 'touch') show();
        };
        const onFocus = () => {
            if (keyboardFocus(el)) show();
        };
        const listeners: [string, EventListener][] = [
            ['pointerenter', onEnter],
            ['pointerleave', hide],
            ['pointerdown', hide],
            ['focusin', onFocus],
            ['focusout', hide]
        ];
        for (const [name, listener] of listeners) el.addEventListener(name, listener);
        el._tooltip = {
            text: textOf(binding.value),
            cleanup: () => {
                for (const [name, listener] of listeners) el.removeEventListener(name, listener);
                hide();
            }
        };
        el.dataset.tooltip = el._tooltip.text;
    },
    updated(el, binding) {
        if (!el._tooltip) return;
        const text = textOf(binding.value);
        if (text === el._tooltip.text) return;
        el._tooltip.text = text;
        el.dataset.tooltip = text;
        retextTooltip(el, text);
    },
    beforeUnmount(el) {
        el._tooltip?.cleanup();
        delete el._tooltip;
    }
};
