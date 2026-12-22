import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref, withDirectives } from 'vue';
import Tooltip from './Tooltip.vue';
import { vTooltip } from '@/directives/tooltip';
import { TOOLTIP_DELAY, TOOLTIP_ID, tooltipState } from '@/controllers/tooltip';

let root: HTMLElement;
let app: ReturnType<typeof createApp> | undefined;
const text = ref<string | undefined>('Move up');

function mount(attrs: Record<string, string> = {}) {
    root = document.createElement('div');
    document.body.appendChild(root);
    app = createApp({
        render: () => [
            withDirectives(h('button', { class: 'anchor', ...attrs }, '↑'), [[vTooltip, text.value]]),
            h(Tooltip, { id: TOOLTIP_ID, text: tooltipState.text, anchor: tooltipState.anchor })
        ]
    });
    app.mount(root);
}

const anchor = () => root.querySelector<HTMLButtonElement>('.anchor')!;
const panel = () => document.querySelector('[data-tooltip-panel]');

async function wait(ms: number) {
    vi.advanceTimersByTime(ms);
    await nextTick();
    await nextTick();
}

beforeEach(() => {
    vi.useFakeTimers();
    text.value = 'Move up';
});

afterEach(() => {
    app?.unmount();
    root.remove();
    vi.useRealTimers();
});

describe('Tooltip', () => {
    it('opens after the delay on hover and closes on leave', async () => {
        mount({ 'aria-label': 'Move up' });
        expect(anchor().getAttribute('title')).toBeNull();
        expect(anchor().dataset.tooltip).toBe('Move up');
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(TOOLTIP_DELAY - 50);
        expect(panel()).toBeNull();
        await wait(50);
        expect(panel()?.getAttribute('role')).toBe('tooltip');
        expect(panel()?.textContent?.trim()).toBe('Move up');
        // Labeled already: not described twice
        expect(anchor().hasAttribute('aria-describedby')).toBe(false);
        anchor().dispatchEvent(new Event('pointerleave'));
        await wait(0);
        expect(panel()).toBeNull();
    });

    it('leaving before the delay cancels it, and a touch shows nothing', async () => {
        mount();
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(100);
        anchor().dispatchEvent(new Event('pointerleave'));
        await wait(TOOLTIP_DELAY);
        expect(panel()).toBeNull();
        const touch = new Event('pointerenter');
        Object.defineProperty(touch, 'pointerType', { value: 'touch' });
        anchor().dispatchEvent(touch);
        await wait(TOOLTIP_DELAY);
        expect(panel()).toBeNull();
    });

    it('opens on focus, describes an unlabeled control, and closes on Escape and blur', async () => {
        mount();
        anchor().focus();
        await wait(TOOLTIP_DELAY);
        expect(panel()).not.toBeNull();
        expect(anchor().getAttribute('aria-describedby')).toBe(TOOLTIP_ID);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await wait(0);
        expect(panel()).toBeNull();
        anchor().blur();
        anchor().focus();
        await wait(TOOLTIP_DELAY);
        expect(panel()).not.toBeNull();
        anchor().blur();
        await wait(0);
        expect(panel()).toBeNull();
        expect(anchor().hasAttribute('aria-describedby')).toBe(false);
    });

    it('follows text changes and shows nothing for an empty value', async () => {
        mount();
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(TOOLTIP_DELAY);
        text.value = 'Move down';
        await wait(0);
        expect(panel()?.textContent?.trim()).toBe('Move down');
        text.value = undefined;
        await wait(0);
        expect(panel()).toBeNull();
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(TOOLTIP_DELAY);
        expect(panel()).toBeNull();
    });

    it('left-aligns multi-line text and keeps single lines centered', async () => {
        mount();
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(TOOLTIP_DELAY);
        expect(panel()?.classList.contains('tooltip--multiline')).toBe(false);
        text.value = 'First problem\nSecond problem';
        await wait(0);
        expect(panel()?.classList.contains('tooltip--multiline')).toBe(true);
        text.value = 'Settings';
        await wait(0);
        expect(panel()?.classList.contains('tooltip--multiline')).toBe(false);
    });

    it('closes when its control is removed', async () => {
        mount();
        anchor().dispatchEvent(new Event('pointerenter'));
        await wait(TOOLTIP_DELAY);
        expect(panel()).not.toBeNull();
        app?.unmount();
        app = undefined;
        expect(tooltipState.anchor).toBeNull();
    });
});
