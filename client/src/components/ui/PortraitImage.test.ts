import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';
import PortraitImage from './PortraitImage.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(initial: string | null) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const src = ref(initial);
    app = createApp({ render: () => h(PortraitImage, { src: src.value, alt: 'Me' }) });
    app.mount(root);
    return src;
}

const img = () => root.querySelector('img');

describe('PortraitImage', () => {
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows Anonymous when there is no portrait', () => {
        mount(null);
        expect(img()?.getAttribute('src')).toMatch(/\/portraits\/anonymous\.jpg$/);
        expect(img()?.hasAttribute('data-portrait-anonymous')).toBe(true);
        expect(root.querySelector('[data-portrait-placeholder]')).toBeNull();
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
        expect(root.querySelector('[data-portrait-placeholder]')).not.toBeNull();
    });
});
