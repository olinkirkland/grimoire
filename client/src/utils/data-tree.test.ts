import { describe, expect, it } from 'vitest';
import { dataIdProblem } from './data-id';
import { dataTreeRows } from './data-tree';
import type { DataItem } from './designer-data';

const list = (id: string): DataItem => ({ kind: 'list', key: `list-${id}`, id, name: id.toUpperCase() });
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

/** Each row as text: headers as `#segment`, items by id, indented by depth. */
function outline(items: DataItem[]): string[] {
    return dataTreeRows(items).map((row) => {
        const pad = '  '.repeat(row.depth);
        return row.type === 'item' ? `${pad}${row.item.id}` : `${pad}#${row.segment}`;
    });
}

describe('dataTreeRows', () => {
    it('gives a flat list when no id has dots', () => {
        expect(outline([list('b'), list('a')])).toEqual(['b', 'a']);
    });

    it('puts dotted ids under category headers, categories first', () => {
        const items = [list('spells.fire.bolt'), list('alpha'), list('spells.ice'), list('spells.fire.wall')];
        expect(outline(items)).toEqual([
            '#spells',
            '  #fire',
            '    spells.fire.bolt',
            '    spells.fire.wall',
            '  spells.ice',
            'alpha'
        ]);
    });

    it('keeps the given order of items in each category', () => {
        const items = [talent('x.core', true), talent('x.b'), talent('x.a')];
        expect(outline(items)).toEqual(['#x', '  x.core', '  x.b', '  x.a']);
    });

    it('lists an item beside a category of the same name', () => {
        expect(outline([list('a'), list('a.b')])).toEqual(['#a', '  a.b', 'a']);
    });

    it('keys headers by path', () => {
        const rows = dataTreeRows([list('a.b.c')]);
        expect(rows.map((row) => row.key)).toEqual(['header-a', 'header-a.b', 'list-a.b.c']);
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
