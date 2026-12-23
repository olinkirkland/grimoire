import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import Modal from './Modal.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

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
    const open = ref(false);
    const closes = { count: 0 };
    const showFirst = ref(true);
    const mounted = mountComponent(() => [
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
    ]);
    const opener = mounted.root.querySelector<HTMLButtonElement>('#opener');
    if (!opener) throw new Error('no opener');
    const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]');
    const openIt = async () => {
        opener.focus();
        opener.click();
        await nextTick();
        await nextTick();
    };
    const unmount = async () => {
        mounted.unmount();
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
        await modal.openIt();
        await nextTick();
        const close = document.querySelector<HTMLButtonElement>('.modal__close');
        expect(close?.getAttribute('aria-label')).toBe('Close');
        const header = close?.closest('header');
        expect(header?.querySelector('h3')?.textContent).toBe('Settings');
        close?.click();
        expect(modal.closes.count).toBe(1);
        await modal.unmount();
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

describe('stacked Modals', () => {
    /** A lower dialog and one opened over it. `upperMounted` can take the upper one out of the page. */
    async function mountStacked() {
        const lowerOpen = ref(false);
        const upperOpen = ref(false);
        const upperMounted = ref(true);
        const closes = { lower: 0, upper: 0 };
        const mounted = mountComponent(() => [
            h(
                Modal,
                {
                    open: lowerOpen.value,
                    title: 'Lower',
                    'data-modal': 'lower',
                    onClose: () => {
                        closes.lower++;
                        lowerOpen.value = false;
                    }
                },
                {
                    default: () => h('p', 'Lower body'),
                    actions: () => [h('button', { id: 'lower-action' }, 'Lower')]
                }
            ),
            ...(upperMounted.value
                ? [
                      h(
                          Modal,
                          {
                              open: upperOpen.value,
                              title: 'Upper',
                              'data-modal': 'upper',
                              onClose: () => {
                                  closes.upper++;
                                  upperOpen.value = false;
                              }
                          },
                          {
                              default: () => h('p', 'Upper body'),
                              actions: () => [h('button', { id: 'upper-action' }, 'Upper')]
                          }
                      )
                  ]
                : [])
        ]);
        const dialog = (name: string) => document.body.querySelector<HTMLElement>(`[data-modal="${name}"]`);
        const openBoth = async () => {
            lowerOpen.value = true;
            await nextTick();
            await nextTick();
            upperOpen.value = true;
            await nextTick();
            await nextTick();
        };
        const unmount = async () => {
            mounted.unmount();
            await afterLeave();
        };
        return { lowerOpen, upperOpen, upperMounted, closes, dialog, openBoth, unmount };
    }

    it('sends Tab into the top dialog when focus was lost', async () => {
        const modal = await mountStacked();
        await modal.openBoth();
        (document.activeElement as HTMLElement | null)?.blur();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
        expect(modal.dialog('upper')?.contains(document.activeElement)).toBe(true);
        expect(modal.dialog('lower')?.contains(document.activeElement)).toBe(false);
        await modal.unmount();
    });

    it('keeps Tab inside the top dialog when focus is in it', async () => {
        const modal = await mountStacked();
        await modal.openBoth();
        // Tab from the top dialog's last control wraps to its own X, not into the dialog beneath.
        const upperAction = document.querySelector<HTMLElement>('#upper-action');
        upperAction?.focus();
        upperAction?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(document.activeElement).toBe(modal.dialog('upper')?.querySelector('.modal__close'));
        await modal.unmount();
    });

    it('closes only the top dialog on Escape, and the one beneath on the next Escape', async () => {
        const modal = await mountStacked();
        await modal.openBoth();
        (document.activeElement as HTMLElement | null)?.blur();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(modal.closes.upper).toBe(1);
        expect(modal.closes.lower).toBe(0);
        // Let the top dialog leave the stack before the next key.
        await nextTick();
        await afterLeave();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(modal.closes.upper).toBe(1);
        expect(modal.closes.lower).toBe(1);
        await modal.unmount();
    });

    it('leaves the dialog beneath answering keys when the open top dialog is unmounted', async () => {
        const modal = await mountStacked();
        await modal.openBoth();
        modal.upperMounted.value = false;
        await nextTick();
        await afterLeave();
        (document.activeElement as HTMLElement | null)?.blur();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(modal.closes.lower).toBe(1);
        expect(modal.closes.upper).toBe(0);
        await modal.unmount();
    });

    it('returns focus to the dialog beneath when the top one closes', async () => {
        const modal = await mountStacked();
        await modal.openBoth();
        modal.upperOpen.value = false;
        await nextTick();
        await nextTick();
        expect(modal.dialog('lower')?.contains(document.activeElement)).toBe(true);
        await modal.unmount();
    });
});

describe('Modal theme', () => {
    async function mountIn(theme: string | undefined) {
        const open = ref(false);
        const pageTheme = ref(theme);
        const mounted = mountComponent(() =>
            h('div', { 'data-theme': pageTheme.value }, [
                h(Modal, { open: open.value, title: 'T', onClose: () => (open.value = false) })
            ])
        );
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
            mounted.unmount();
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
