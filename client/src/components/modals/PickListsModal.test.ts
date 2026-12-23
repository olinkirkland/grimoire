import { useDesignerStore } from '@/store/designer-store';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import PickListsModal from './PickListsModal.vue';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    lists: {
        'names.elf': { label: 'Elf names', items: ['a'] },
        mood: { label: 'Mood', items: ['b'] },
        folk: { label: 'Folk', items: ['c'] }
    },
    paths: [{ id: 'fighter', name: 'Fighter' }],
    talents: [],
    steps: []
};

const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    document.body.querySelector<T>(`[data-pick-lists] ${selector}`);
const items = () =>
    [...document.body.querySelectorAll<HTMLElement>('[data-pick-lists] [data-data-item]')].map(
        (item) => item.dataset.dataItem
    );

async function mount(props: { picked: string[]; multiple?: boolean }) {
    const pinia = freshPinia();
    useDesignerStore().open('mine');
    const events: unknown[] = [];
    mountComponent(
        () =>
            h(PickListsModal, {
                open: true,
                ...props,
                onPick: (ids: string[]) => events.push(ids),
                onClose: () => events.push('close')
            }),
        { pinia }
    );
    await nextTick();
    return events;
}

async function click(selector: string) {
    find(selector)?.click();
    await nextTick();
}

async function search(text: string) {
    const input = find<HTMLInputElement>('[data-field="pick-lists-search"]');
    if (!input) throw new Error('no search field');
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await nextTick();
}

describe('PickListsModal', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });

    it('shows only the lists, sorted by name under their headers, and searches them', async () => {
        await mount({ picked: [] });
        expect(items()).toEqual(['list-names.elf', 'list-folk', 'list-mood']);
        expect(find('[data-data-header="names"]')).not.toBeNull();
        await search('FOL');
        expect(items()).toEqual(['list-folk']);
        await search('zzz');
        expect(find('[data-pick-lists-no-match]')).not.toBeNull();
    });

    it('picks one list with a click and marks the one picked before', async () => {
        const events = await mount({ picked: ['mood'] });
        expect(find('[data-data-item="list-mood"] button')?.getAttribute('aria-current')).toBe('true');
        expect(find('[data-action="done"]')).toBeNull();
        await click('[data-data-item="list-folk"] button');
        expect(events).toEqual([['folk'], 'close']);
    });

    it('ticks several and confirms them, keeping the order and missing ids', async () => {
        const events = await mount({ picked: ['mood', 'gone', 'folk'], multiple: true });
        expect(find<HTMLInputElement>('[data-field="tick-list-mood"]')?.checked).toBe(true);
        await click('[data-field="tick-list-names.elf"]');
        await click('[data-field="tick-list-folk"]');
        expect(events).toEqual([]);
        await click('[data-action="done"]');
        expect(events).toEqual([['mood', 'gone', 'names.elf'], 'close']);
    });

    it('changes nothing when canceled', async () => {
        const events = await mount({ picked: ['mood'], multiple: true });
        await click('[data-field="tick-list-folk"]');
        await click('[data-action="cancel"]');
        expect(events).toEqual(['close']);
    });
});
