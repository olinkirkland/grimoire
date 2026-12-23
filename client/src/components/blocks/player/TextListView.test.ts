import type { TextListBlock } from '@/blocks/text-list';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import TextListView from './TextListView.vue';
import { freshPinia, mountComponent } from '@/utils/mount-component-test-helper';

let root: HTMLElement;

function mount(patch: Partial<TextListBlock>) {
    const pinia = freshPinia();
    useCharacterStore().startNew(DEFAULT_WORLD_ID);
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const found = world?.steps
        .flatMap((step) => step.blocks)
        .find((candidate) => 'bind' in candidate && candidate.bind === 'personality.features');
    if (!found) throw new Error('fixture changed');
    const block = { ...structuredClone(found), suggestion: undefined, ...patch } as TextListBlock;
    ({ root } = mountComponent(() => h(TextListView, { block }), { pinia }));
}

describe('TextListView remove link', () => {
    it('shows no link for fixed entries', () => {
        mount({ count: 3, growable: false });
        expect(root.querySelector('[data-action="remove-entry"]')).toBeNull();
    });

    it('puts a "Remove" link under each entry beyond the minimum, and no trash button', async () => {
        mount({ count: 1, max: 3, growable: true });
        useCharacterStore().setField('personality.features', ['a', 'b', 'c']);
        await nextTick();
        const entries = [...root.querySelectorAll('li')];
        expect(entries).toHaveLength(3);
        expect(entries[0].querySelector('[data-action="remove-entry"]')).toBeNull();
        const link = entries[1].querySelector('[data-action="remove-entry"]') as HTMLElement;
        expect(link.textContent?.trim()).toBe('Remove');
        expect(link.getAttribute('aria-label')).toBe('Remove entry 2');
        expect(link.hasAttribute('title')).toBe(false);
        expect(root.querySelector('.fa-trash')).toBeNull();
        link.click();
        await nextTick();
        expect(useCharacterStore().character.fields['personality.features']).toEqual(['a', 'c']);
    });
});
