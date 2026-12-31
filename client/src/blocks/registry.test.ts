import { describe, expect, it } from 'vitest';
import { blockSchema, blockTypes, getBlockType } from './registry';

describe('block registry', () => {
    it('registers every catalog type', () => {
        expect(blockTypes.map((blockType) => blockType.type)).toEqual([
            'text',
            'text-field',
            'image-picker',
            'text-list',
            'choice',
            'plus-minus',
            'stats',
            'path-picker',
            'talent-picker',
            'tracker',
            'frame'
        ]);
        for (const { type } of blockTypes) expect(getBlockType(type)?.type).toBe(type);
    });

    it('builds the Block schema from the registered types', () => {
        expect(blockSchema.options).toHaveLength(blockTypes.length);
        expect(blockSchema.safeParse({ type: 'tracker', label: 'Use', kind: 'boxes', count: 1 }).success).toBe(true);
        expect(blockSchema.safeParse({ type: 'repeat', blocks: [] }).success).toBe(false);
    });
});
