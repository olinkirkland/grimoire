import { describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import i18n from '@/i18n/locale';
import Modal from './Modal.vue';

// The real <Transition>, not the test stub: the dialog must keep its keys and focus handling while it fades.
vi.unmock('vue');

/**
 * Waits out a leave transition. The test run loads no styles, so Vue's <Transition> finds no CSS duration and removes
 * a leaving element two animation frames after it starts leaving.
 */
async function afterLeave() {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    await nextTick();
}

async function mountModal() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const open = ref(false);
    const closes = { count: 0 };
    const showFirst = ref(true);
    const app = createApp({
        render: () => [
            h('button', { id: 'opener', onClick: () => (open.value = true) }, 'Open'),
            h(
                Modal,
                {
                    open: open.value,
                    title: 'Settings',
                    'data-modal': 'test',
                    onClose: () => {
                        closes.count++;
                        open.value = false;
                    }
                },
                {
                    default: () => h('p', 'Body text'),
                    actions: () => [
                        ...(showFirst.value ? [h('button', { id: 'first' }, 'One')] : []),
                        h('button', { id: 'last' }, 'Two')
                    ]
                }
            )
        ]
    });
    app.use(i18n);
    app.mount(root);
    const opener = root.querySelector<HTMLButtonElement>('#opener');
    if (!opener) throw new Error('no opener');
    const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]');
    const openIt = async () => {
        opener.focus();
        opener.click();
        await nextTick();
        await nextTick();
    };
    const unmount = async () => {
        app.unmount();
        root.remove();
        await afterLeave();
    };
    return { opener, open, closes, showFirst, dialog, openIt, unmount };
}

describe('Modal', () => {
    it('renders nothing while closed', async () => {
        const modal = await mountModal();
        expect(modal.dialog()).toBeNull();
        await modal.unmount();
    });

    it('is a labeled modal dialog that takes focus and gives it back on close', async () => {
        const modal = await mountModal();
        await modal.openIt();
        const dialog = modal.dialog();
        expect(dialog?.getAttribute('aria-modal')).toBe('true');
        expect(dialog?.getAttribute('data-modal')).toBe('test');
        const labelledBy = dialog?.getAttribute('aria-labelledby');
        expect(labelledBy && document.getElementById(labelledBy)?.textContent).toBe('Settings');
        expect(dialog?.textContent).toContain('Body text');
        expect(document.activeElement?.id).toBe('first');

        modal.open.value = false;
        await nextTick();
        await nextTick();
        // Focus goes back at once, while the dialog is still leaving.
        expect(modal.dialog()).not.toBeNull();
        expect(document.activeElement).toBe(modal.opener);
        await afterLeave();
        expect(modal.dialog()).toBeNull();
        await modal.unmount();
    });

    it('has a Close button at the far right of a bordered header, with the title inside it, that asks to close', async () => {
        const modal = await mountModal();
        modal.openIt();
        await nextTick();
        const close = document.querySelector<HTMLButtonElement>('.modal__close');
        expect(close?.getAttribute('aria-label')).toBe('Close');
        const header = close?.closest('header');
        expect(header?.querySelector('h3')?.textContent).toBe('Settings');
        close?.click();
        expect(modal.closes.count).toBe(1);
        modal.unmount();
    });

    it('asks to close on Escape', async () => {
        const modal = await mountModal();
        await modal.openIt();
        modal.dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await nextTick();
        expect(modal.closes.count).toBe(1);
        await afterLeave();
        expect(modal.dialog()).toBeNull();
        await modal.unmount();
    });

    it('asks to close on a backdrop click, but not on a click inside', async () => {
        const modal = await mountModal();
        await modal.openIt();
        modal.dialog()?.querySelector('p')?.click();
        await nextTick();
        expect(modal.closes.count).toBe(0);
        document.body.querySelector<HTMLElement>('[data-modal-backdrop]')?.click();
        await nextTick();
        expect(modal.closes.count).toBe(1);
        await afterLeave();
        expect(modal.dialog()).toBeNull();
        await modal.unmount();
    });

    it('keeps Tab inside the dialog', async () => {
        const modal = await mountModal();
        await modal.openIt();
        // The X is first in the dialog, so Tab from the last control wraps to it, and Shift+Tab goes back.
        const close = document.querySelector<HTMLElement>('.modal__close');
        const last = document.querySelector<HTMLElement>('#last');
        last?.focus();
        last?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(document.activeElement).toBe(close);
        close?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
        expect(document.activeElement).toBe(last);
        await modal.unmount();
    });

    it('keeps focus and Escape working when the focused control is removed', async () => {
        const modal = await mountModal();
        await modal.openIt();
        document.body.querySelector<HTMLButtonElement>('#first')?.focus();
        modal.showFirst.value = false;
        await nextTick();
        // The mutation observer runs as a microtask after the re-render.
        await new Promise((resolve) => setTimeout(resolve, 0));
        const dialog = modal.dialog();
        expect(dialog?.contains(document.activeElement)).toBe(true);

        // Even with focus on the body, Escape closes the dialog.
        (document.activeElement as HTMLElement | null)?.blur();
        expect(document.activeElement).toBe(document.body);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(modal.closes.count).toBe(1);
        await modal.unmount();
    });

    it('pulls Tab back into the dialog when focus is outside it', async () => {
        const modal = await mountModal();
        await modal.openIt();
        (document.activeElement as HTMLElement | null)?.blur();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
        expect(modal.dialog()?.contains(document.activeElement)).toBe(true);
        await modal.unmount();
    });
});

describe('Modal theme', () => {
    async function mountIn(theme: string | undefined) {
        const root = document.createElement('div');
        if (theme) root.dataset.theme = theme;
        document.body.appendChild(root);
        const open = ref(false);
        const pageTheme = ref(theme);
        const app = createApp({
            render: () => {
                if (pageTheme.value) root.dataset.theme = pageTheme.value;
                return h(Modal, { open: open.value, title: 'T', onClose: () => (open.value = false) });
            }
        });
        app.use(i18n);
        app.mount(root);
        const show = async () => {
            open.value = true;
            await nextTick();
            await nextTick();
        };
        const themeNow = () => document.querySelector('[data-modal-backdrop]')?.getAttribute('data-theme') ?? null;
        const close = async () => {
            open.value = false;
            await nextTick();
            await afterLeave();
        };
        const unmount = async () => {
            app.unmount();
            root.remove();
            await afterLeave();
        };
        return { show, themeNow, close, unmount, pageTheme };
    }

    it('shows the theme of the place it sits in', async () => {
        const modal = await mountIn('haunted-city');
        await modal.show();
        expect(modal.themeNow()).toBe('haunted-city');
        await modal.unmount();
    });

    it('adds no other theme outside a themed element', async () => {
        const modal = await mountIn(undefined);
        await modal.show();
        expect(modal.themeNow()).toBeNull();
        await modal.unmount();
    });

    it('uses the page theme as it is on the next opening', async () => {
        const modal = await mountIn('haunted-city');
        await modal.show();
        await modal.close();
        modal.pageTheme.value = 'woodland';
        await nextTick();
        await modal.show();
        expect(modal.themeNow()).toBe('woodland');
        await modal.unmount();
    });
});
