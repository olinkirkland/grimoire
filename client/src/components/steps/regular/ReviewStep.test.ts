import { describe, expect, it } from 'vitest';
import source from './ReviewStep.vue?raw';

describe('ReviewStep', () => {
    it('no longer uses the PNG painter', () => {
        expect(source).not.toContain('sheet-painter');
        expect(source).not.toContain('paintSheet');
        expect(source).not.toContain('toDataURL');
    });

    it('previews the dynamic sheet and links to the print flow', () => {
        expect(source).toContain('CharacterSheet');
        expect(source).toContain('PageName.SHEET');
    });
});
