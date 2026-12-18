import { describe, expect, it } from 'vitest';
import {
    addTable,
    crucibleTableIds,
    dataItems,
    filterDataItems,
    NEW_TABLE_LABEL,
    pathForNewTalent,
    rawTableName
} from './designer-data';
import type { WorldDocument } from './world-library';

const DOCUMENT: WorldDocument = {
    id: 'w',
    name: 'W',
    tables: {
        origins: { label: 'Weapon origins', entries: ['forged'] },
        styles: { label: 'Styles', entries: ['bold'] },
        unused: { entries: ['x'] }
    },
    paths: [{ id: 'fighter', name: 'Fighter' }, { id: 'wizard' }],
    talents: [
        { id: 'mastery', name: 'Weapon Mastery', path: 'fighter', core: true },
        {
            id: 'bulwark',
            name: 'Bulwark',
            path: 'fighter',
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

    it('lists paths, talents and tables in order, tables tagged when a crucible uses them', () => {
        const items = dataItems(DOCUMENT);
        expect(items.map((item) => `${item.kind}:${item.name}`)).toEqual([
            'path:Fighter',
            'path:wizard',
            'talent:Weapon Mastery',
            'talent:Bulwark',
            'table:Weapon origins',
            'table:Styles',
            'table:unused'
        ]);
        const tables = items.filter((item) => item.kind === 'table');
        expect(tables.map((item) => item.kind === 'table' && item.crucible)).toEqual([true, true, false]);
        expect(dataItems({ id: 'w', name: 'W', tables: [] })).toEqual([]);
    });

    it('filters by kind and searches names in any case', () => {
        const items = dataItems(DOCUMENT);
        const names = (filter: Parameters<typeof filterDataItems>[1], query: string) =>
            filterDataItems(items, filter, query).map((item) => item.name);
        expect(names('all', '')).toHaveLength(7);
        expect(names('talent', '')).toEqual(['Weapon Mastery', 'Bulwark']);
        expect(names('all', '  WEAPON ')).toEqual(['Weapon Mastery', 'Weapon origins']);
        expect(names('table', 'weapon')).toEqual(['Weapon origins']);
        expect(names('path', 'nothing')).toEqual([]);
    });

    it('adds a table with a fresh id, leaving the document it was given alone', () => {
        const first = addTable({ id: 'w', name: 'W' });
        expect(first.id).toBe('new-table');
        expect(first.document.tables).toEqual({ 'new-table': { label: NEW_TABLE_LABEL, entries: ['new entry'] } });
        const second = addTable(first.document);
        expect(second.id).toBe('new-table-2');
        expect(Object.keys(first.document.tables as object)).toEqual(['new-table']);
        expect(rawTableName('x', { label: '  ' })).toBe('x');
    });

    it('picks the path a new talent joins', () => {
        expect(pathForNewTalent(DOCUMENT, { kind: 'path', index: 1 })).toBe('wizard');
        expect(pathForNewTalent(DOCUMENT, { kind: 'talent', index: 1 })).toBe('fighter');
        expect(pathForNewTalent(DOCUMENT, null)).toBe('fighter');
        expect(pathForNewTalent({ id: 'w', name: 'W' }, null)).toBe('');
    });
});
