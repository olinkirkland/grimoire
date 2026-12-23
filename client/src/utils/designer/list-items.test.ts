import { describe, expect, it } from 'vitest';
import {
    itemPlaceAfterMove,
    itemPlaceAfterRemove,
    listItemFields,
    listItemIdProblem,
    payloadPreview,
    listColumns,
    idTrail,
    setListItemId
} from './list-items';
import type { WorldDocument } from '@/utils/world/world-library';

const doc = (items: unknown[]) => ({ lists: { l: { items } } }) as unknown as WorldDocument;
const itemsOf = (document: WorldDocument) => (document.lists as Record<string, { items: unknown[] }>).l.items;

describe('list items', () => {
    it('reads a word and an object, with its description', () => {
        expect(listItemFields('elf')).toEqual({ id: 'elf', label: 'elf' });
        expect(listItemFields({ id: 'elf', label: 'Elf', description: 'Pointy.', payload: [1] })).toEqual({
            id: 'elf',
            label: 'Elf',
            description: 'Pointy.',
            payload: [1]
        });
        // The old key is no longer read.
        expect(listItemFields({ id: 'elf', label: 'Elf', text: 'Pointy.' }).description).toBeUndefined();
        expect(listItemFields(7)).toEqual({ id: '', label: '' });
    });

    it("checks an item's id against the other items", () => {
        const document = doc(['elf', { id: 'dwarf', label: 'Dwarf' }]);
        expect(listItemIdProblem(document, 'l', 0, 'elf')).toBeNull();
        expect(listItemIdProblem(document, 'l', 0, 'dwarf')).toBe('taken');
        expect(listItemIdProblem(document, 'l', 0, '')).toBe('empty');
        expect(listItemIdProblem(document, 'l', 0, 'Elf')).toBe('characters');
        expect(listItemIdProblem(document, 'l', 0, 'wood.elf')).toBe('dot');
        expect(listItemIdProblem(document, 'l', 0, 'wood..elf')).toBe('dot');
        expect(listItemIdProblem(document, 'l', 0, '-elf')).toBe('hyphens');
    });

    it('sets an id: a word becomes an object keeping its label; a bad id changes nothing', () => {
        const document = doc(['High Elf', { id: 'dwarf', label: 'Dwarf', description: 'Short.' }]);
        expect(itemsOf(setListItemId(document, 'l', 0, 'high-elf'))[0]).toEqual({ id: 'high-elf', label: 'High Elf' });
        expect(itemsOf(setListItemId(document, 'l', 1, 'hill-dwarf'))[1]).toEqual({
            id: 'hill-dwarf',
            label: 'Dwarf',
            description: 'Short.'
        });
        expect(setListItemId(document, 'l', 1, 'High Elf')).toBe(document);
        expect(setListItemId(document, 'l', 5, 'x')).toBe(document);
    });

    it('moves a selected place along with the rows', () => {
        expect(itemPlaceAfterMove(0, 0, 2)).toBe(2);
        expect(itemPlaceAfterMove(1, 0, 2)).toBe(0);
        expect(itemPlaceAfterMove(1, 2, 0)).toBe(2);
        expect(itemPlaceAfterMove(3, 0, 2)).toBe(3);
        expect(itemPlaceAfterRemove(1, 1)).toBeUndefined();
        expect(itemPlaceAfterRemove(2, 1)).toBe(1);
        expect(itemPlaceAfterRemove(0, 1)).toBe(0);
    });

    it('previews a payload as one line of JSON', () => {
        expect(payloadPreview(undefined)).toBe('');
        expect(payloadPreview(['a', { b: 1 }])).toBe('["a",{"b":1}]');
        expect(payloadPreview(null)).toBe('null');
    });

    it('shows description and payload columns only when some item has one', () => {
        const plain = { id: 'a', label: 'a' };
        expect(listColumns([plain])).toEqual(['id', 'name']);
        expect(listColumns([plain, { ...plain, description: '   ' }])).toEqual(['id', 'name']);
        expect(listColumns([plain, { ...plain, description: 'x' }])).toEqual(['id', 'name', 'description']);
        expect(listColumns([{ ...plain, payload: 0 }])).toEqual(['id', 'name', 'payload']);
        expect(listColumns([{ ...plain, payload: null }])).toEqual(['id', 'name', 'payload']);
        expect(listColumns([{ ...plain, description: 'x', payload: {} }])).toEqual([
            'id',
            'name',
            'description',
            'payload'
        ]);
    });

    it('splits a dotted id into a trail', () => {
        expect(idTrail('story.backgrounds')).toBe('story · backgrounds');
        expect(idTrail('traits')).toBe('traits');
    });
});
