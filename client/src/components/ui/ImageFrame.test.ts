import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import ImageFrame from './ImageFrame.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

let root: HTMLElement;

function mount(initial: string | null) {
    const src = ref(initial);
    ({ root } = mountComponent(() => h(ImageFrame, { src: src.value, alt: 'Me' })));
    return src;
}

const img = () => root.querySelector('img');

describe('ImageFrame', () => {
    it('shows Anonymous when there is no image', () => {
        mount(null);
        expect(img()?.getAttribute('src')).toMatch(/\/portraits\/anonymous\.jpg$/);
        expect(img()?.hasAttribute('data-image-anonymous')).toBe(true);
        expect(root.querySelector('[data-image-placeholder]')).toBeNull();
    });

    it('falls back to Anonymous when the image fails, and tries again for a new source', async () => {
        const src = mount('https://example.com/broken.png');
        expect(img()?.getAttribute('src')).toBe('https://example.com/broken.png');
        img()?.dispatchEvent(new Event('error'));
        await nextTick();
        expect(img()?.getAttribute('src')).toMatch(/anonymous\.jpg$/);
        src.value = 'https://example.com/other.png';
        await nextTick();
        expect(img()?.getAttribute('src')).toBe('https://example.com/other.png');
    });

    it('shows the person icon only when Anonymous fails too', async () => {
        mount(null);
        img()?.dispatchEvent(new Event('error'));
        await nextTick();
        expect(img()).toBeNull();
        expect(root.querySelector('[data-image-placeholder]')).not.toBeNull();
    });
});
