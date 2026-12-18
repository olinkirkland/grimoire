import { describe, expect, it } from 'vitest';
import { addTable, crucibleTableIds, dataItems, filterDataItems, rawTableName, setTableLabel } from './designer-data';
import type { WorldDocument } from './world-library';

const DOCUMENT: WorldDocument = {
    id: 'w',
    name: 'W',
    tables: {
        origins: { label: 'Weapon origins', entries: ['forged'] },
        styles: { label: 'Styles', entries: ['bold'] },
        unused: { entries: ['x'] }
    },
    paths: [{ id: 'fighter', name: 'Fighter', coreTalent: 'mastery', talents: ['bulwark'] }, { id: 'wizard' }],
    talents: [
        { id: 'mastery', name: 'Weapon Mastery', core: true },
        {
            id: 'bulwark',
            name: 'Bulwark',
            blocks: [{ type: 'crucible', tables: ['tables.styles'], target: 'x' }]
        }
    ],
    steps: [
        { id: 'a', blocks: [{ type: 'crucible', tables: ['tables.origins', 'tables.origins', 'paths'] }] },
        { id: 'b', blocks: [{ type: 'choice', source: 'tables.unused' }] },
        'junk'
    ]
};

describe('designer data', () => {
    it('finds the tables a crucible block rolls on, in steps and talent pages', () => {
        expect([...crucibleTableIds(DOCUMENT)].sort()).toEqual(['origins', 'styles']);
        expect(crucibleTableIds({ id: 'w', name: 'W', steps: 'none' }).size).toBe(0);
    });

    it('lists paths, core talents, talents and tables in order, tables tagged when a crucible uses them', () => {
        const items = dataItems(DOCUMENT);
        expect(items.map((item) => `${item.kind}:${item.name}`)).toEqual([
            'path:Fighter',
            'path:wizard',
            'core:Weapon Mastery',
            'talent:Bulwark',
            'table:Weapon origins',
            'table:Styles',
            'table:unused'
        ]);
        const tables = items.filter((item) => item.kind === 'table');
        expect(tables.map((item) => item.kind === 'table' && item.crucible)).toEqual([true, true, false]);
        expect(dataItems({ id: 'w', name: 'W', tables: [] })).toEqual([]);
    });

    it('filters by one kind at a time and searches names in any case', () => {
        const items = dataItems(DOCUMENT);
        const names = (filter: Parameters<typeof filterDataItems>[1], query: string) =>
            filterDataItems(items, filter, query).map((item) => item.name);
        expect(names('path', '')).toEqual(['Fighter', 'wizard']);
        expect(names('core', '')).toEqual(['Weapon Mastery']);
        expect(names('talent', '')).toEqual(['Bulwark']);
        expect(names('core', '  WEAPON ')).toEqual(['Weapon Mastery']);
        expect(names('table', 'weapon')).toEqual(['Weapon origins']);
        expect(names('path', 'nothing')).toEqual([]);
    });

    it('adds a table named as typed, with a slug id, leaving the document it was given alone', () => {
        const first = addTable({ id: 'w', name: 'W' }, 'Loot Drops');
        expect(first.id).toMatch(/^loot-drops-[a-z0-9]{4}$/);
        expect(first.document.tables).toEqual({ [first.id]: { label: 'Loot Drops', entries: ['new entry'] } });
        const second = addTable(first.document, 'Loot Drops');
        expect(second.id).not.toBe(first.id);
        expect(Object.keys(first.document.tables as object)).toEqual([first.id]);
        const renamed = setTableLabel(first.document, first.id, 'Spoils');
        expect(rawTableName(first.id, (renamed.tables as Record<string, unknown>)[first.id])).toBe('Spoils');
        expect(setTableLabel(first.document, 'missing', 'X')).toBe(first.document);
        expect(rawTableName('x', { label: '  ' })).toBe('x');
    });
});
