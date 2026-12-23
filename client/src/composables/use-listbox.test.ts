import Modal from '@/components/ui/Modal.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { wrapIndex } from '@/utils/ui/combo-box';
import { mountComponent } from '@/test/mount-component-test-helper';
import { stepIndex } from '@/utils/ui/select-listbox';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { useListbox, type ListboxOptions } from './use-listbox';

function setup(options: Partial<ListboxOptions> = {}) {
    const isOpen = ref(true);
    const element = document.createElement('ul');
    element.innerHTML = '<li id="box-0"></li><li id="box-1"></li><li id="box-2"></li>';
    const pick = vi.fn();
    const close = vi.fn();
    const list = useListbox({
        id: 'box',
        listbox: ref(element),
        isOpen,
        count: () => 3,
        step: wrapIndex,
        pick,
        close,
        ...options
    });
    function key(name: string) {
        const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
        const stop = vi.spyOn(event, 'stopPropagation');
        list.onListboxKeydown(event);
        return { prevented: event.defaultPrevented, stopped: stop.mock.calls.length > 0 };
    }
    return { ...list, isOpen, element, pick, close, key };
}

describe('useListbox', () => {
    it('names the highlighted option only while open', () => {
        const { active, activeId, optionId, isOpen } = setup();
        expect(activeId.value).toBeUndefined();
        active.value = 1;
        expect(activeId.value).toBe('box-1');
        expect(optionId(2)).toBe('box-2');
        isOpen.value = false;
        expect(activeId.value).toBeUndefined();
    });

    it('moves the highlight with the keys its step knows, and leaves the others alone', () => {
        const { active, key } = setup();
        expect(key('ArrowUp')).toEqual({ prevented: true, stopped: false });
        expect(active.value).toBe(2);
        key('ArrowDown');
        expect(active.value).toBe(0);
        expect(key('Home')).toEqual({ prevented: false, stopped: false });
        expect(key('Tab')).toEqual({ prevented: false, stopped: false });
        expect(active.value).toBe(0);
    });

    it('stops at the ends instead with a step that clamps', () => {
        const { active, key } = setup({ step: stepIndex });
        key('End');
        key('ArrowDown');
        expect(active.value).toBe(2);
        key('Home');
        key('ArrowUp');
        expect(active.value).toBe(0);
    });

    it.each([[undefined], [{ block: 'nearest' as const }]])(
        'scrolls the highlight into view with %o',
        async (scroll) => {
            const { element, highlight } = setup({ scroll });
            const scrolled = vi.fn();
            (element.children[1] as HTMLElement).scrollIntoView = scrolled;
            highlight(1);
            await nextTick();
            expect(scrolled.mock.calls).toEqual([[scroll]]);
        }
    );

    it('picks the highlight on Enter, or -1 with none', () => {
        const { active, key, pick } = setup();
        expect(key('Enter').prevented).toBe(true);
        active.value = 1;
        key('Enter');
        expect(pick.mock.calls).toEqual([[-1], [1]]);
    });

    it('keeps Escape to itself while open and leaves it alone when closed', () => {
        const { isOpen, key, close } = setup();
        expect(key('Escape')).toEqual({ prevented: true, stopped: true });
        expect(close).toHaveBeenCalledTimes(1);
        isOpen.value = false;
        expect(key('Escape')).toEqual({ prevented: false, stopped: false });
        expect(close).toHaveBeenCalledTimes(1);
    });
});

describe('a dropdown in a dialog', () => {
    it('closes alone on the first Escape; the second closes the dialog', async () => {
        const onClose = vi.fn();
        mountComponent(() =>
            h(Modal, { open: true, title: 'T', onClose }, () =>
                h(SelectInput, { label: 'Fruit', value: 'a', options: [{ value: 'a', label: 'Apple' }] })
            )
        );
        await nextTick();
        const trigger = document.querySelector<HTMLElement>('[role="dialog"] [role="combobox"]');
        const escape = async () => {
            trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            await nextTick();
        };
        trigger?.click();
        await nextTick();
        expect(trigger?.getAttribute('aria-expanded')).toBe('true');
        await escape();
        expect(trigger?.getAttribute('aria-expanded')).toBe('false');
        expect(onClose).not.toHaveBeenCalled();
        await escape();
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
