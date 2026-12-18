import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import i18n from '@/i18n/locale';
import Popover from './Popover.vue';
import { choosePlacement, horizontalOffsets } from '@/utils/popover-placement';

let root: HTMLElement;
let app: ReturnType<typeof createApp> | undefined;

function mockMedia(narrow: boolean) {
    vi.stubGlobal('matchMedia', () => ({
        matches: narrow,
        addEventListener: () => {},
        removeEventListener: () => {}
    }));
}

async function mount(props: Record<string, unknown> = {}) {
    root = document.createElement('div');
    document.body.appendChild(root);
    app = createApp({
        components: { Popover },
        setup: () => ({ props }),
        template: `<Popover label="Why" v-bind="props">
            <template #anchor="{ attrs }"><button class="anchor" v-bind="attrs">?</button></template>
            <section><p>Reason</p></section>
        </Popover><button class="outside">out</button>`
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
}

const anchor = () => root.querySelector<HTMLButtonElement>('.anchor');
const panel = () => document.querySelector('.popover__panel');

afterEach(() => {
    app?.unmount();
    root.remove();
    vi.unstubAllGlobals();
});

describe('Popover', () => {
    it('opens on click, wires aria and closes on a second click', async () => {
        mockMedia(false);
        await mount();
        expect(panel()).toBeNull();
        expect(anchor()?.getAttribute('aria-expanded')).toBe('false');
        anchor()?.click();
        await nextTick();
        expect(panel()?.getAttribute('role')).toBe('dialog');
        expect(panel()?.getAttribute('aria-label')).toBe('Why');
        expect(anchor()?.getAttribute('aria-expanded')).toBe('true');
        expect(anchor()?.getAttribute('aria-controls')).toBe(panel()?.id);
        anchor()?.click();
        await nextTick();
        expect(panel()).toBeNull();
    });

    it('closes on Escape and on a click outside, but not on a click inside', async () => {
        mockMedia(false);
        await mount();
        anchor()?.click();
        await nextTick();
        panel()?.querySelector('p')?.click();
        await nextTick();
        expect(panel()).not.toBeNull();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await nextTick();
        expect(panel()).toBeNull();
        anchor()?.click();
        await nextTick();
        root.querySelector<HTMLButtonElement>('.outside')?.click();
        await nextTick();
        expect(panel()).toBeNull();
    });

    it('opens on hover only when asked to', async () => {
        mockMedia(false);
        await mount({ hover: true });
        root.querySelector('.popover')?.dispatchEvent(new MouseEvent('mouseenter'));
        await nextTick();
        expect(panel()).not.toBeNull();
        root.querySelector('.popover')?.dispatchEvent(new MouseEvent('mouseleave'));
        await nextTick();
        expect(panel()).toBeNull();
    });

    it('does not open on hover without the prop', async () => {
        mockMedia(false);
        await mount();
        root.querySelector('.popover')?.dispatchEvent(new MouseEvent('mouseenter'));
        await nextTick();
        expect(panel()).toBeNull();
    });

    it('opens as a modal on narrow screens', async () => {
        mockMedia(true);
        await mount();
        anchor()?.click();
        await nextTick();
        await nextTick();
        const dialog = document.querySelector('.modal');
        expect(dialog?.textContent).toContain('Reason');
        // No footer button: the dialog's X closes it.
        expect(dialog?.querySelector('.modal__actions')).toBeNull();
        expect(dialog?.querySelector('.modal__close')).not.toBeNull();
        expect(root.querySelector('.popover__panel:not(.popover__panel--modal)')).toBeNull();
    });
});

describe('placement', () => {
    it('opens below when it fits, above when it does not and there is more room above', () => {
        expect(choosePlacement({ top: 100, bottom: 130 }, 200, 720)).toBe('below');
        expect(choosePlacement({ top: 600, bottom: 630 }, 200, 720)).toBe('above');
        expect(choosePlacement({ top: 20, bottom: 50 }, 900, 720)).toBe('below');
    });

    it('keeps the panel inside the viewport and points the notch at the anchor', () => {
        const middle = horizontalOffsets({ left: 500, width: 40 }, 300, 1280);
        expect(middle.left).toBe(-130);
        expect(middle.notch).toBe(150);
        const edge = horizontalOffsets({ left: 1240, width: 40 }, 300, 1280);
        expect(edge.left + 1240 + 300).toBe(1272);
        expect(edge.notch).toBe(1260 - 972);
    });
});
