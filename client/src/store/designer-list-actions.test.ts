import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';

const WORLD = {
    schemaVersion: 1,
    id: 'lists',
    name: 'Lists',
    lists: { origins: { label: 'Origins', items: ['forged', 'grown', 'found'] } },
    paths: [],
    talents: [],
    steps: [{ id: 'a', label: 'A', blocks: [] }]
};

const idOf = (item: unknown) => (typeof item === 'string' ? item : (item as { id: string }).id);

describe('designer store: list items', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
        setActivePinia(createPinia());
    });

    function open() {
        const store = useDesignerStore();
        store.open('lists');
        const items = () => (store.draft?.lists as Record<string, { items: unknown[] }>).origins.items;
        return { store, items };
    }

    it('edits, reorders and removes list items', () => {
        const { store, items } = open();
        store.addData('list', 'Places');
        const id = (store.selection as { id: string }).id;
        const placeItems = () => (store.draft?.lists as Record<string, { items: unknown[] }>)[id].items;
        expect(placeItems()).toEqual(['new item']);
        store.addListItem(id);
        store.addListItem(id);
        expect(placeItems()).toEqual(['new item', 'new item 2', 'new item 3']);

        // A word stays a word while it only has a label.
        store.setListItem('origins', 0, 'label', 'Forged');
        expect(items()[0]).toBe('Forged');

        // A description or a payload turns it into an object with a slug id; the id then stays when the label changes.
        store.setListItem('origins', 0, 'description', 'Hammered out of a star.');
        store.setListItem('origins', 0, 'payload', ['star']);
        store.setListItem('origins', 0, 'label', 'Star-forged');
        expect(items()[0]).toEqual({
            id: 'forged',
            label: 'Star-forged',
            description: 'Hammered out of a star.',
            payload: ['star']
        });
        store.setListItem('origins', 0, 'payload', undefined);
        expect(items()[0]).toEqual({ id: 'forged', label: 'Star-forged', description: 'Hammered out of a star.' });

        store.moveListItem('origins', 0, 2);
        expect(items().map(idOf)).toEqual(['grown', 'found', 'forged']);
        store.removeListItem('origins', 1);
        expect(items().map(idOf)).toEqual(['grown', 'forged']);
    });

    it('selects an item, follows it as rows move and lets it go when it is removed', () => {
        const { store } = open();
        store.selectListItem('origins', 0);
        expect(store.selection).toEqual({ kind: 'list', id: 'origins', item: 0 });
        store.moveListItem('origins', 0, 2);
        expect(store.selection).toEqual({ kind: 'list', id: 'origins', item: 2 });
        store.moveListItem('origins', 0, 1);
        expect(store.selection).toEqual({ kind: 'list', id: 'origins', item: 2 });
        store.removeListItem('origins', 0);
        expect(store.selection).toEqual({ kind: 'list', id: 'origins', item: 1 });
        store.removeListItem('origins', 1);
        expect(store.selection).toEqual({ kind: 'list', id: 'origins' });
        store.selectListItem('origins');
        expect(store.selection).toEqual({ kind: 'list', id: 'origins' });
    });

    it('selects an added item', () => {
        const { store } = open();
        store.addListItem('origins');
        expect(store.selection).toEqual({ kind: 'list', id: 'origins', item: 3 });
    });

    it("renames an item's id only when it can be used, and keeps the selection through a list rename", () => {
        const { store, items } = open();
        store.selectListItem('origins', 1);
        expect(store.setListItemId('origins', 1, 'found')).toBe(false);
        expect(store.setListItemId('origins', 1, 'Bad Id')).toBe(false);
        expect(store.setListItemId('origins', 1, 'grown-wild')).toBe(true);
        expect(items()[1]).toEqual({ id: 'grown-wild', label: 'grown' });
        expect(store.renameDataId('list', 'origins', 'roots')).toBe(true);
        expect(store.selection).toEqual({ kind: 'list', id: 'roots', item: 1 });
    });
});
