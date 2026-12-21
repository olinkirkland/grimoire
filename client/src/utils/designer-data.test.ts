import { describe, expect, it } from 'vitest';
import { addList, allTags, dataItems, filterDataItems, rawListName, setListLabel, setListTags } from './designer-data';
import type { WorldDocument } from './world-library';

const DOCUMENT: WorldDocument = {
    id: 'w',
    name: 'W',
    lists: {
        origins: { label: 'Weapon origins', items: ['forged'] },
        styles: { label: 'Styles', items: ['bold'] },
        unused: { items: ['x'] }
    },
    paths: [{ id: 'fighter', name: 'Fighter', coreTalent: 'mastery', talents: ['bulwark'] }, { id: 'wizard' }],
    talents: [
        { id: 'mastery', name: 'Weapon Mastery', core: true },
        {
            id: 'bulwark',
            name: 'Bulwark',
            blocks: [{ type: 'crucible', lists: ['lists.styles'], target: 'x' }]
        }
    ],
    steps: [
        { id: 'a', blocks: [{ type: 'crucible', lists: ['lists.origins', 'lists.origins', 'paths'] }] },
        { id: 'b', blocks: [{ type: 'choice', source: 'lists.unused' }] },
        'junk'
    ]
};

describe('designer data', () => {
    it('lists paths, core talents, talents and lists in order, with no crucible tag on lists', () => {
        const items = dataItems(DOCUMENT);
        expect(items.map((item) => `${item.kind}:${item.name}`)).toEqual([
            'path:Fighter',
            'path:wizard',
            'talent:Weapon Mastery',
            'talent:Bulwark',
            'list:Weapon origins',
            'list:Styles',
            'list:unused'
        ]);
        const lists = items.filter((item) => item.kind === 'list');
        expect(lists.every((item) => !('crucible' in item))).toBe(true);
        expect(dataItems({ id: 'w', name: 'W', lists: [] })).toEqual([]);
    });

    it('filters by one kind at a time and searches names in any case', () => {
        const items = dataItems(DOCUMENT);
        const names = (filter: Parameters<typeof filterDataItems>[1], query: string) =>
            filterDataItems(items, filter, query).map((item) => item.name);
        expect(names('path', '')).toEqual(['Fighter', 'wizard']);
        // Core talents first, then the rest.
        expect(names('talent', '')).toEqual(['Weapon Mastery', 'Bulwark']);
        expect(names('talent', '  WEAPON ')).toEqual(['Weapon Mastery']);
        expect(names('talent', 'a')).toEqual(['Weapon Mastery', 'Bulwark']);
        expect(names('list', 'weapon')).toEqual(['Weapon origins']);
        expect(names('path', 'nothing')).toEqual([]);
    });

    it('searches names and tags (any case), and collects every tag in the world', () => {
        const tagged: WorldDocument = {
            ...DOCUMENT,
            lists: {
                names: { label: 'Names', tags: ['Flavor'], items: ['x'] },
                styles: { label: 'Styles', items: ['y'] }
            },
            paths: [{ id: 'a', name: 'Fighter', tags: ['martial'] }],
            talents: [{ id: 't', name: 'Bulwark', tags: ['martial', 'flavor-ish'] }]
        };
        const items = dataItems(tagged);
        const names = (filter: Parameters<typeof filterDataItems>[1], query: string) =>
            filterDataItems(items, filter, query).map((item) => item.name);
        expect(names('list', 'flav')).toEqual(['Names']);
        expect(names('path', 'MARTIAL')).toEqual(['Fighter']);
        expect(names('talent', 'martial')).toEqual(['Bulwark']);
        expect(names('list', 'martial')).toEqual([]);
        expect(allTags(tagged)).toEqual(['Flavor', 'flavor-ish', 'martial']);
    });

    it('sets and clears a list’s tags', () => {
        const set = setListTags(DOCUMENT, 'styles', ['x']);
        expect((set.lists as Record<string, unknown>).styles).toEqual({
            label: 'Styles',
            items: ['bold'],
            tags: ['x']
        });
        const cleared = setListTags(set, 'styles', []);
        expect((cleared.lists as Record<string, unknown>).styles).toEqual({ label: 'Styles', items: ['bold'] });
        expect(setListTags(DOCUMENT, 'nope', ['x'])).toBe(DOCUMENT);
    });

    it('adds a list named as typed, with a slug id, leaving the document it was given alone', () => {
        const first = addList({ id: 'w', name: 'W' }, 'Loot Drops');
        expect(first.id).toMatch(/^loot-drops-[a-z0-9]{4}$/);
        expect(first.document.lists).toEqual({ [first.id]: { label: 'Loot Drops', items: ['new item'] } });
        const second = addList(first.document, 'Loot Drops');
        expect(second.id).not.toBe(first.id);
        expect(Object.keys(first.document.lists as object)).toEqual([first.id]);
        const renamed = setListLabel(first.document, first.id, 'Spoils');
        expect(rawListName(first.id, (renamed.lists as Record<string, unknown>)[first.id])).toBe('Spoils');
        expect(setListLabel(first.document, 'missing', 'X')).toBe(first.document);
        expect(rawListName('x', { label: '  ' })).toBe('x');
    });
});
