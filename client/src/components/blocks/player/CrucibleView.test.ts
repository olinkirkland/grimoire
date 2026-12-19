import type { CrucibleBlock } from '@/blocks/crucible';
import i18n from '@/i18n/locale';
import { useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, type App } from 'vue';
import CrucibleView from './CrucibleView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(predicate: (block: CrucibleBlock) => boolean) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const block = useWorldStore()
        .world?.steps.flatMap((step) => step.blocks)
        .find((candidate): candidate is CrucibleBlock => candidate.type === 'crucible' && predicate(candidate));
    if (!block) throw new Error('fixture changed');
    app = createApp({ render: () => h(CrucibleView, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
    return block;
}

describe('CrucibleView', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows one crucible card per list it rolls on, titled with the list’s label', () => {
        const block = mount((candidate) => candidate.lists.length > 1);
        const world = useWorldStore().world;
        const cards = root.querySelectorAll('.crucible');
        expect(cards.length).toBe(block.lists.length);
        const first = world?.lists[block.lists[0].slice('lists.'.length)];
        if (!first?.label) throw new Error('fixture changed');
        expect(cards[0].textContent).toContain(first.label);
    });
});
