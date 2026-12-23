import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { blockTypes } from '@/blocks/registry';
import BlockSkeleton from './BlockSkeleton.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mountSkeleton(type: string) {
    const { root } = mountComponent(() => h(BlockSkeleton, { type }));
    return { el: root.firstElementChild as HTMLElement };
}

describe('BlockSkeleton', () => {
    it.each(blockTypes.map((blockType) => blockType.type))('has a preview for the %s block', (type) => {
        const { el } = mountSkeleton(type);
        expect(el.getAttribute('data-skeleton')).toBe(type);
        expect(el.querySelectorAll('.sk').length).toBeGreaterThan(0);
    });

    it('is hidden from assistive tech', () => {
        const { el } = mountSkeleton('text');
        expect(el.getAttribute('aria-hidden')).toBe('true');
    });
});
