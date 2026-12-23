import { mountComponent } from '@/utils/mount-component-test-helper';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref, Teleport } from 'vue';
import { useDismiss, type DismissOptions } from './use-dismiss';

/** A popup with a control, a panel teleported to the body, and something outside both. */
function mount(options: Partial<DismissOptions> = {}) {
    const open = ref(true);
    const close = vi.fn();
    const control = ref<HTMLElement | null>(null);
    const panel = ref<HTMLElement | null>(null);
    mountComponent({
        setup() {
            useDismiss({ open, close, inside: () => [control.value, panel.value], press: 'pointerdown', ...options });
            return () => [
                h('button', { ref: control, id: 'control' }, [h('i', { id: 'icon' })]),
                h(Teleport, { to: 'body' }, h('ul', { ref: panel }, [h('li', { id: 'option' })])),
                h('p', { id: 'outside' })
            ];
        }
    });
    return { open, close };
}

const send = (id: string, type: string) =>
    document.getElementById(id)?.dispatchEvent(new Event(type, { bubbles: true }));

function escape() {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    return event;
}

describe('useDismiss', () => {
    it('closes on a press outside, but not in the control or a teleported panel', () => {
        const { close } = mount();
        for (const id of ['control', 'icon', 'option']) send(id, 'pointerdown');
        expect(close).not.toHaveBeenCalled();
        send('outside', 'pointerdown');
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('hears a press whose event is stopped on the way', () => {
        const { close } = mount();
        document.getElementById('outside')?.addEventListener('pointerdown', (event) => event.stopPropagation());
        send('outside', 'pointerdown');
        expect(close).toHaveBeenCalledTimes(1);
    });

    it.each(['pointerdown', 'click'] as const)('counts only %s as a press when told so', (press) => {
        const { close } = mount({ press });
        send('outside', press === 'click' ? 'pointerdown' : 'click');
        expect(close).not.toHaveBeenCalled();
        send('outside', press);
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('does nothing while closed', async () => {
        const { open, close } = mount({ escape: true });
        open.value = false;
        await nextTick();
        send('outside', 'pointerdown');
        escape();
        expect(close).not.toHaveBeenCalled();
    });

    it('leaves Escape alone unless asked, and then does not keep it from others', () => {
        const plain = mount();
        escape();
        expect(plain.close).not.toHaveBeenCalled();
        const { close } = mount({ escape: true });
        const heard = vi.fn();
        window.addEventListener('keydown', heard, { once: true });
        expect(escape().defaultPrevented).toBe(false);
        expect(close).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledTimes(1);
    });

    it('with pressCloses off, only Escape closes', () => {
        const { close } = mount({ escape: true, pressCloses: false });
        send('outside', 'pointerdown');
        expect(close).not.toHaveBeenCalled();
        escape();
        expect(close).toHaveBeenCalledTimes(1);
    });
});
