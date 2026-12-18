import { blockTypes, getBlockType } from '@/blocks/registry';
import { describe, expect, it } from 'vitest';
import { defaultBlock, freshBind } from './block-defaults';

describe('block defaults', () => {
    it('gives every block type a default its own schema accepts', () => {
        for (const refs of [
            { tables: [], binds: [] },
            { tables: ['folk'], binds: ['path', 'name'] }
        ]) {
            for (const { type } of blockTypes) {
                const block = defaultBlock(type, refs);
                expect(block.type).toBe(type);
                expect(getBlockType(type)?.config.safeParse(block).success, type).toBe(true);
            }
        }
    });

    it('picks a bind no block uses and the first table or bind of the draft', () => {
        const refs = { tables: ['folk', 'mood'], binds: ['name', 'name-2', 'path'] };
        expect(defaultBlock('text-field', refs)).toMatchObject({ bind: 'name-3' });
        expect(defaultBlock('choice', refs)).toMatchObject({ source: 'tables.folk' });
        expect(defaultBlock('choice', { tables: [], binds: [] })).toMatchObject({ source: 'paths' });
        expect(defaultBlock('crucible', refs)).toMatchObject({ tables: ['tables.folk'], target: 'name' });
        expect(defaultBlock('talent-picker', refs)).toMatchObject({ pathFrom: 'path' });
    });

    it('numbers a taken bind', () => {
        expect(freshBind('list', [])).toBe('list');
        expect(freshBind('list', ['list', 'list-2'])).toBe('list-3');
    });
});
