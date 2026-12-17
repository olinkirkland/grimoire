import { blockTypes } from '@/blocks/registry';
import { describe, expect, it } from 'vitest';
import { playerViews } from './index';

describe('player views', () => {
    it('has a view for every block type', () => {
        for (const { type } of blockTypes) expect(playerViews[type], type).toBeDefined();
        expect(Object.keys(playerViews).sort()).toEqual(blockTypes.map((blockType) => blockType.type).sort());
    });
});
