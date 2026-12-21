import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { blockTypes } from '@/blocks/registry';
import { useDesignerStore } from '@/store/designer-store';
import BlockPalette from './BlockPalette.vue';

function mountPalette() {
    const pinia = createPinia();
    setActivePinia(pinia);
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        missingWarn: false,
        fallbackWarn: false,
        messages: { en: {} }
    });
    const root = document.createElement('div');
    const app = createApp({ render: () => h(BlockPalette) });
    app.use(pinia).use(i18n).mount(root);
    return { root, unmount: () => app.unmount() };
}

describe('BlockPalette', () => {
    it('shows a skeleton preview for every block type, with no heading, plus icon or hover overlay', () => {
        const { root, unmount } = mountPalette();
        for (const { type } of blockTypes) {
            const tile = root.querySelector(`[data-add-block="${type}"]`);
            expect(tile, type).not.toBeNull();
            expect(tile?.querySelector(`[data-skeleton="${type}"]`), type).not.toBeNull();
            expect(tile?.querySelector('.fa-hand-pointer'), type).toBeNull();
            expect(tile?.getAttribute('class'), type).toBe('block-palette__tile');
        }
        expect(root.querySelector('h3')).toBeNull();
        expect(root.querySelector('.fa-plus')).toBeNull();
        unmount();
    });

    it('adds nothing on a plain click', async () => {
        const { root, unmount } = mountPalette();
        const designer = useDesignerStore();
        const before = designer.draft;
        (root.querySelector('[data-add-block="text"] button') as HTMLButtonElement).click();
        await nextTick();
        expect(designer.draft).toBe(before);
        expect(designer.selection).toBeNull();
        unmount();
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
        // The drop spot shows only once a tile is over the canvas, never in the palette.
        expect(source).toContain("dropSpot: 'away'");
    });
});
