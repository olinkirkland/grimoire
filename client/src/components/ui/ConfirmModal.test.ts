import i18n from '@/i18n/locale';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';
import ConfirmModal from './ConfirmModal.vue';

let app: App | null = null;

afterEach(() => {
    app?.unmount();
    app = null;
    document.body.innerHTML = '';
});

async function mountConfirm(extra: Record<string, unknown> = {}) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const events: string[] = [];
    const open = ref(true);
    app = createApp({
        render: () =>
            h(
                ConfirmModal,
                {
                    open: open.value,
                    title: 'Delete world',
                    message: 'This is for good.',
                    cancelLabel: 'Cancel',
                    confirmLabel: 'Delete',
                    cancelAction: 'cancel-delete',
                    confirmAction: 'confirm-delete',
                    'data-modal': 'test',
                    onConfirm: () => events.push('confirm'),
                    onCancel: () => events.push('cancel'),
                    ...extra
                },
                { default: () => h('p', { 'data-extra': '' }, 'Two characters go too.') }
            )
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    await nextTick();
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) throw new Error('no dialog');
    return { dialog, events };
}

const click = (dialog: HTMLElement, selector: string) => dialog.querySelector<HTMLElement>(selector)?.click();

describe('ConfirmModal', () => {
    it('shows the message, then the slot, and puts extra attributes on the dialog', async () => {
        const { dialog } = await mountConfirm();
        expect(dialog.getAttribute('data-modal')).toBe('test');
        expect([...dialog.querySelectorAll('p')].map((p) => p.textContent)).toEqual([
            'This is for good.',
            'Two characters go too.'
        ]);
    });

    it('has Cancel first, with the focus, then the danger button', async () => {
        const { dialog } = await mountConfirm();
        const buttons = [...dialog.querySelectorAll<HTMLElement>('[data-action]')];
        expect(buttons.map((button) => button.dataset.action)).toEqual(['cancel-delete', 'confirm-delete']);
        expect(buttons.map((button) => button.classList.contains('btn--danger'))).toEqual([false, true]);
        expect(document.activeElement).toBe(buttons[0]);
    });

    it('shows an icon only when given one', async () => {
        const plain = await mountConfirm();
        expect(plain.dialog.querySelector('[data-action="confirm-delete"] i')).toBeNull();
        app?.unmount();
        const { dialog } = await mountConfirm({ icon: 'fas fa-trash-alt' });
        expect(dialog.querySelector('[data-action="confirm-delete"] i')?.className).toBe('fas fa-trash-alt');
    });

    it('emits confirm from its button, and cancel from Cancel, the X, the backdrop and Escape', async () => {
        const { dialog, events } = await mountConfirm();
        click(dialog, '[data-action="confirm-delete"]');
        expect(events).toEqual(['confirm']);
        click(dialog, '[data-action="cancel-delete"]');
        click(dialog, '[data-modal-close]');
        document.body.querySelector<HTMLElement>('[data-modal-backdrop]')?.click();
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(events).toEqual(['confirm', 'cancel', 'cancel', 'cancel', 'cancel']);
    });
});
