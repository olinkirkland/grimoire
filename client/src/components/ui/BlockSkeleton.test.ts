import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import { blockTypes } from '@/blocks/registry';
import BlockSkeleton from './BlockSkeleton.vue';

function mountSkeleton(type: string) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(BlockSkeleton, { type }) });
    app.mount(root);
    return { el: root.firstElementChild as HTMLElement, unmount: () => app.unmount() };
}

describe('BlockSkeleton', () => {
    it.each(blockTypes.map((blockType) => blockType.type))('has a preview for the %s block', (type) => {
        const { el, unmount } = mountSkeleton(type);
        expect(el.getAttribute('data-skeleton')).toBe(type);
        expect(el.querySelectorAll('.sk').length).toBeGreaterThan(0);
        unmount();
    });

    it('is hidden from assistive tech', () => {
        const { el, unmount } = mountSkeleton('text');
        expect(el.getAttribute('aria-hidden')).toBe('true');
        unmount();
    });
});
