import { mountComponent } from '@/utils/mount-component-test-helper';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { useEventListener } from './use-event-listener';

/** Mounts a component that only runs `setup`. */
const run = (setup: () => void) => mountComponent({ setup: () => (setup(), () => h('p')) });
const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));

describe('useEventListener', () => {
    it('listens from mounting until unmounting', () => {
        const heard = vi.fn();
        const { unmount } = run(() => {
            useEventListener(document, 'keydown', heard);
            press();
        });
        expect(heard).not.toHaveBeenCalled();
        press();
        expect(heard).toHaveBeenCalledTimes(1);
        unmount();
        press();
        expect(heard).toHaveBeenCalledTimes(1);
    });

    it('listens only while `when` is true, and never again once unmounted', async () => {
        const heard = vi.fn();
        const when = ref(false);
        const { unmount } = run(() => useEventListener(window, 'keydown', heard, { when }));
        press();
        expect(heard).not.toHaveBeenCalled();
        when.value = true;
        await nextTick();
        press();
        expect(heard).toHaveBeenCalledTimes(1);
        when.value = false;
        await nextTick();
        press();
        expect(heard).toHaveBeenCalledTimes(1);
        when.value = true;
        unmount();
        await nextTick();
        press();
        expect(heard).toHaveBeenCalledTimes(1);
    });

    it('follows a target that changes', async () => {
        const heard = vi.fn();
        const [first, second] = [document.createElement('div'), document.createElement('div')];
        const target = ref<HTMLElement | null>(null);
        run(() => useEventListener(target, 'click', heard));
        for (const [next, calls] of [
            [first, 1],
            [second, 2],
            [null, 2]
        ] as const) {
            target.value = next;
            await nextTick();
            (next === first ? second : first).click();
            next?.click();
            expect(heard).toHaveBeenCalledTimes(calls);
        }
    });

    it('with capture, hears an event that is stopped further in, and is still removed', () => {
        const captured = vi.fn();
        const bubbled = vi.fn();
        const { root, unmount } = run(() => {
            useEventListener(document, 'click', captured, { capture: true });
            useEventListener(document, 'click', bubbled);
        });
        root.addEventListener('click', (event) => event.stopPropagation());
        root.click();
        expect(captured).toHaveBeenCalledTimes(1);
        expect(bubbled).not.toHaveBeenCalled();
        unmount();
        document.body.click();
        expect(captured).toHaveBeenCalledTimes(1);
    });
});
