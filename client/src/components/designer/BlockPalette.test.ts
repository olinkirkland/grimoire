import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import { blockTypes } from '@/blocks/registry';
import { useDesignerStore } from '@/store/designer-store';
import { PALETTE_GROUPS } from '@/utils/designer/palette-groups';
import BlockPalette from './BlockPalette.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

function mountPalette() {
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        missingWarn: false,
        fallbackWarn: false,
        messages: { en: {} }
    });
    return mountComponent(() => h(BlockPalette), { pinia: true, i18n });
}

describe('BlockPalette', () => {
    it('shows a skeleton preview for every block type, with no heading, plus icon or hover overlay', () => {
        const { root } = mountPalette();
        for (const { type } of blockTypes) {
            const tile = root.querySelector(`[data-add-block="${type}"]`);
            expect(tile, type).not.toBeNull();
            expect(tile?.querySelector(`[data-skeleton="${type}"]`), type).not.toBeNull();
            expect(tile?.querySelector('.fa-hand-pointer'), type).toBeNull();
            expect(tile?.getAttribute('class'), type).toBe('block-palette__tile');
        }
        expect(root.querySelector('h3')).toBeNull();
        expect(root.querySelector('.fa-plus')).toBeNull();
    });

    it('groups every block type once, frames first, with a rule between groups', () => {
        const { root } = mountPalette();
        const tiles = Array.from(root.querySelectorAll('[data-add-block]'), (tile) =>
            tile.getAttribute('data-add-block')
        );
        expect(tiles[0]).toBe('frame');
        expect([...tiles].sort()).toEqual(blockTypes.map(({ type }) => type).sort());
        expect(root.querySelectorAll('hr')).toHaveLength(PALETTE_GROUPS.length - 1);
    });

    it('adds nothing on a plain click', async () => {
        const { root } = mountPalette();
        const designer = useDesignerStore();
        const before = designer.draft;
        (root.querySelector('[data-add-block="text"] button') as HTMLButtonElement).click();
        await nextTick();
        expect(designer.draft).toBe(before);
        expect(designer.selection).toBeNull();
    });

    it('drags tiles out only, counting the canvas blocks they are dropped among', () => {
        const source = readFileSync('src/components/designer/BlockPalette.vue', 'utf8');
        expect(source).toContain('accepts: () => false');
        expect(source).toContain('sort: false');
        expect(source).toContain("targetRow: '[data-canvas-block]'");
        expect(source).toContain('designer.dropBlock(');
        expect(source).not.toContain('@click');
        expect(source).not.toContain('overlay');
        expect(source).toMatch(/\.block-palette__tile \{\s*cursor: grab;/);
        // The palette keeps its tile; the dragged one shows only once it is over the canvas.
        expect(source).toContain('standIn: true');
    });
});
