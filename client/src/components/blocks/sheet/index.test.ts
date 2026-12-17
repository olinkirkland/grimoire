import { blockTypes } from '@/blocks/registry';
import { describe, expect, it } from 'vitest';
import { sheetViews } from './index';

describe('sheet views', () => {
    it('has a view for every block type', () => {
        for (const { type } of blockTypes) expect(sheetViews[type], type).toBeDefined();
        expect(Object.keys(sheetViews).sort()).toEqual(blockTypes.map((blockType) => blockType.type).sort());
    });
});
