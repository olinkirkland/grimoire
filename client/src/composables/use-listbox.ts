import { computed, nextTick, ref, type Ref } from 'vue';

export interface ListboxOptions {
    /** The listbox's own id; its options' ids are made from it. */
    id: string;
    listbox: Ref<HTMLElement | null>;
    /** Whether the listbox shows. */
    isOpen: Ref<boolean>;
    count: () => number;
    /**
     * The highlight after a key, from the current one (-1 for none), or null when the key doesn't move it. Which
     * keys move and whether the ends wrap differ per control.
     */
    step: (index: number, key: string, count: number) => number | null;
    /** Enter was pressed with this option highlighted (-1 for none). */
    pick: (index: number) => void;
    close: () => void;
    /** How the highlighted option scrolls into view; the browser's default (to the top) when left out. */
    scroll?: ScrollIntoViewOptions;
}

/**
 * The highlight of a listbox whose focus stays on its control (`aria-activedescendant`): which option has it, and
 * the keys both kinds share. Opening, typing and picking by other keys stay with the control.
 */
export function useListbox({ id, listbox, isOpen, count, step, pick, close, scroll }: ListboxOptions) {
    /** The highlighted option's index; -1 for none. */
    const active = ref(-1);
    const activeId = computed(() => (isOpen.value && active.value >= 0 ? optionId(active.value) : undefined));

    function optionId(index: number): string {
        return `${id}-${index}`;
    }

    /** Highlights an option and scrolls it into view. */
    function highlight(index: number) {
        active.value = index;
        void nextTick(() => listbox.value?.querySelector(`#${CSS.escape(optionId(index))}`)?.scrollIntoView?.(scroll));
    }

    /**
     * Enter picks, Escape closes an open listbox (and goes no further, so a dialog around it stays open), and the
     * keys `step` knows move the highlight. Other keys are left alone.
     */
    function onListboxKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
            pick(active.value);
        } else if (event.key === 'Escape') {
            if (!isOpen.value) return;
            event.preventDefault();
            event.stopPropagation();
            close();
        } else {
            const next = step(active.value, event.key, count());
            if (next === null) return;
            event.preventDefault();
            highlight(next);
        }
    }

    return { active, activeId, optionId, highlight, onListboxKeydown };
}
