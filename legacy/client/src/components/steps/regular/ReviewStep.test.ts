import { describe, expect, it } from 'vitest';
import source from './ReviewStep.vue?raw';

describe('ReviewStep', () => {
    it('has no font picker', () => {
        expect(source).not.toContain('onClickChangeFont');
        expect(source).not.toContain('font-bar');
    });

    it('previews the dynamic sheet and links to the print flow', () => {
        expect(source).toContain('CharacterSheet');
        expect(source).toContain('PageName.SHEET');
    });
});
