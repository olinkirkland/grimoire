import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import Modal from './Modal.vue';

async function mountModal() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const open = ref(false);
    const closes = { count: 0 };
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
                    actions: () => [h('button', { id: 'first' }, 'One'), h('button', { id: 'last' }, 'Two')]
                }
            )
        ]
    });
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
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { opener, open, closes, dialog, openIt, unmount };
}

describe('Modal', () => {
    it('renders nothing while closed', async () => {
        const modal = await mountModal();
        expect(modal.dialog()).toBeNull();
        modal.unmount();
    });

    it('is a labelled modal dialog that takes focus and gives it back on close', async () => {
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
        expect(modal.dialog()).toBeNull();
        expect(document.activeElement).toBe(modal.opener);
        modal.unmount();
    });

    it('asks to close on Escape', async () => {
        const modal = await mountModal();
        await modal.openIt();
        modal.dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await nextTick();
        expect(modal.closes.count).toBe(1);
        expect(modal.dialog()).toBeNull();
        modal.unmount();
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
        expect(modal.dialog()).toBeNull();
        modal.unmount();
    });

    it('keeps Tab inside the dialog', async () => {
        const modal = await mountModal();
        await modal.openIt();
        const last = document.getElementById('last');
        last?.focus();
        last?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(document.activeElement?.id).toBe('first');
        document.activeElement?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })
        );
        expect(document.activeElement?.id).toBe('last');
        modal.unmount();
    });
});
