import { blockTypes } from '@/blocks/registry';
import { describe, expect, it } from 'vitest';
import { designerFormFor, designerForms } from './index';

describe('designer forms', () => {
    it('has a form for every block type', () => {
        for (const { type } of blockTypes) expect(designerForms[type], type).toBeDefined();
        expect(Object.keys(designerForms).sort()).toEqual(blockTypes.map((blockType) => blockType.type).sort());
    });

    it('finds no form for an unknown or missing type', () => {
        expect(designerFormFor('text')).toBe(designerForms.text);
        expect(designerFormFor('repeat')).toBeNull();
        expect(designerFormFor('toString')).toBeNull();
        expect(designerFormFor(null)).toBeNull();
    });
});
