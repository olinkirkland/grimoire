import type { FrameBlock } from '@/blocks/frame';
import i18n from '@/i18n/locale';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, type App } from 'vue';
import FrameView from './FrameView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(block: FrameBlock) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    app = createApp({ render: () => h(FrameView, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

const blocks: FrameBlock['blocks'] = [
    { type: 'text', badge: 'Welcome', body: 'Read this first.' },
    { type: 'text-field', label: 'Name', bind: 'name' }
];

describe('FrameView', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('renders each block inside one panel', () => {
        mount({ type: 'frame', style: 'plain', blocks });
        const frame = root.querySelector('.frame-view');
        expect(frame?.getAttribute('data-frame')).toBe('plain');
        expect(frame?.classList.contains('frame-view--glass')).toBe(false);
        const sections = frame?.querySelectorAll('.frame-view__block') ?? [];
        expect(sections).toHaveLength(2);
        expect(sections[0].textContent).toContain('Read this first.');
        expect(sections[1].querySelector('input')).not.toBeNull();
    });

    it('marks a glass frame', () => {
        mount({ type: 'frame', style: 'glass', blocks });
        const frame = root.querySelector('.frame-view');
        expect(frame?.getAttribute('data-frame')).toBe('glass');
        expect(frame?.classList.contains('frame-view--glass')).toBe(true);
    });
});
