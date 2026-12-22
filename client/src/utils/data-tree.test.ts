import { describe, expect, it } from 'vitest';
import { dataIdProblem } from './data-id';
import { dataTreeRows, folderPaths } from './data-tree';
import type { DataItem } from './designer-data';

const list = (id: string): DataItem => ({ kind: 'list', key: `list-${id}`, id, name: id.toUpperCase(), tags: [] });
const talent = (id: string, core = false): DataItem => ({
    kind: 'talent',
    key: `talent-${id}`,
    index: 0,
    id,
    name: id,
    core,
    page: false,
    tags: []
});

/** Each row as text: folders as `+path (count)` or `-path (count)` when closed, items by id, indented by depth. */
function outline(items: DataItem[], closed: string[] = [], openAll = false): string[] {
    return dataTreeRows(items, new Set(closed), openAll).map((row) => {
        const pad = '  '.repeat(row.depth);
        if (row.type === 'item') return `${pad}${row.item.id}`;
        return `${pad}${row.open ? '+' : '-'}${row.segment} (${row.count})`;
    });
}

describe('dataTreeRows', () => {
    it('gives a flat list when no id has dots', () => {
        expect(outline([list('b'), list('a')])).toEqual(['b', 'a']);
    });

    it('nests dotted ids in folders, folders first, with item counts', () => {
        const items = [list('spells.fire.bolt'), list('alpha'), list('spells.ice'), list('spells.fire.wall')];
        expect(outline(items)).toEqual([
            '+spells (3)',
            '  +fire (2)',
            '    spells.fire.bolt',
            '    spells.fire.wall',
            '  spells.ice',
            'alpha'
        ]);
    });

    it('hides what a closed folder holds, unless every folder is open', () => {
        const items = [list('spells.fire.bolt'), list('spells.ice')];
        expect(outline(items, ['spells.fire'])).toEqual(['+spells (2)', '  -fire (1)', '  spells.ice']);
        expect(outline(items, ['spells'])).toEqual(['-spells (2)']);
        expect(outline(items, ['spells'], true)).toEqual([
            '+spells (2)',
            '  +fire (1)',
            '    spells.fire.bolt',
            '  spells.ice'
        ]);
    });

    it('keeps the given order of items in each folder', () => {
        const items = [talent('x.core', true), talent('x.b'), talent('x.a')];
        expect(outline(items)).toEqual(['+x (3)', '  x.core', '  x.b', '  x.a']);
    });

    it('lists an item beside a folder of the same name', () => {
        expect(outline([list('a'), list('a.b')])).toEqual(['+a (1)', '  a.b', 'a']);
    });

    it('keys folders by path', () => {
        const rows = dataTreeRows([list('a.b.c')], new Set());
        expect(rows.map((row) => row.key)).toEqual(['folder-a', 'folder-a.b', 'list-a.b.c']);
    });
});

describe('folderPaths', () => {
    it('lists the folders around an id, outermost first', () => {
        expect(folderPaths('a.b.c')).toEqual(['a', 'a.b']);
        expect(folderPaths('a')).toEqual([]);
        expect(folderPaths('')).toEqual([]);
    });
});

describe('dataIdProblem', () => {
    it('accepts lowercase ids with hyphens and dots', () => {
        expect(dataIdProblem('weapon-mastery', [])).toBeNull();
        expect(dataIdProblem('spells.fire-bolt.2', [])).toBeNull();
        expect(dataIdProblem('3f2a9c1e-0b4d-4e8f-9a7b-1c2d3e4f5a6b', [])).toBeNull();
    });

    it('says what is wrong', () => {
        expect(dataIdProblem('', [])).toBe('empty');
        expect(dataIdProblem('Fire', [])).toBe('characters');
        expect(dataIdProblem('fire bolt', [])).toBe('characters');
        expect(dataIdProblem('fire_bolt', [])).toBe('characters');
        expect(dataIdProblem('.fire', [])).toBe('dots');
        expect(dataIdProblem('fire.', [])).toBe('dots');
        expect(dataIdProblem('fire..bolt', [])).toBe('dots');
        expect(dataIdProblem('-fire', [])).toBe('hyphens');
        expect(dataIdProblem('fire-.bolt', [])).toBe('hyphens');
        expect(dataIdProblem('fire--bolt', [])).toBe('hyphens');
        expect(dataIdProblem('fire', ['ice', 'fire'])).toBe('taken');
    });
});
