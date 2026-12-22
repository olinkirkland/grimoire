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
        mount({ type: 'frame', style: 'plain', layout: 'vertical', blocks });
        const frame = root.querySelector('.frame-view');
        expect(frame?.getAttribute('data-frame')).toBe('plain');
        expect(frame?.classList.contains('frame-view--glass')).toBe(false);
        const sections = frame?.querySelectorAll('.frame-view__block') ?? [];
        expect(sections).toHaveLength(2);
        expect(sections[0].textContent).toContain('Read this first.');
        expect(sections[1].querySelector('input')).not.toBeNull();
    });

    it('marks a glass frame', () => {
        mount({ type: 'frame', style: 'glass', layout: 'vertical', blocks });
        const frame = root.querySelector('.frame-view');
        expect(frame?.getAttribute('data-frame')).toBe('glass');
        expect(frame?.classList.contains('frame-view--glass')).toBe(true);
    });

    it('lays its blocks out in columns when horizontal, one under another when vertical', () => {
        mount({ type: 'frame', style: 'none', layout: 'horizontal', blocks });
        const list = root.querySelector('.frame-view__blocks');
        expect(list?.classList.contains('frame-layout--horizontal')).toBe(true);
        expect(list?.classList.contains('flex-col')).toBe(false);
        expect(root.querySelector('.frame-view')?.getAttribute('data-layout')).toBe('horizontal');
    });

    it('draws no panel with style none, the blocks inside keeping theirs', () => {
        mount({ type: 'frame', style: 'none', layout: 'vertical', blocks });
        const frame = root.querySelector('.frame-view');
        expect(frame?.classList.contains('card')).toBe(false);
        expect(frame?.querySelector('.frame-view__blocks')?.classList.contains('flex-col')).toBe(true);
        expect(root.querySelector('.frame-view__block--bare')).toBeNull();
    });

    it('renders frames inside frames, which drop their panel inside a panel', () => {
        const inner: FrameBlock = { type: 'frame', style: 'glass', layout: 'horizontal', blocks };
        mount({ type: 'frame', style: 'plain', layout: 'vertical', blocks: [inner] });
        const frames = root.querySelectorAll('.frame-view');
        expect(frames).toHaveLength(2);
        expect(frames[0].classList.contains('card')).toBe(true);
        expect(frames[1].classList.contains('card')).toBe(false);
        expect(frames[1].querySelectorAll('.frame-view__block--bare')).toHaveLength(2);
        expect(frames[1].textContent).toContain('Read this first.');
    });
});
