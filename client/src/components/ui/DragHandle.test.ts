import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import i18n from '@/i18n/locale';
import DragHandle from './DragHandle.vue';

describe('DragHandle', () => {
    it('renders a focusable grip with the drag attribute and an accessible label', () => {
        const root = document.createElement('div');
        const app = createApp({ render: () => h(DragHandle, { item: 'Identity' }) });
        app.use(i18n);
        app.mount(root);
        const handle = root.firstElementChild as HTMLElement;
        expect(handle.hasAttribute('data-drag-handle')).toBe(true);
        expect(handle.classList.contains('drag-handle')).toBe(true);
        expect(handle.getAttribute('aria-label')).toBe('Reorder Identity');
        expect(handle.getAttribute('tabindex')).toBe('0');
        expect(handle.getAttribute('role')).toBe('button');
        expect(handle.querySelector('i.fa-grip-vertical')).not.toBeNull();
        app.unmount();
    });

    it('is hidden until its row is hovered or focused, and shown during a drag', () => {
        const scss = readFileSync('src/assets/scss/sortable.scss', 'utf8');
        expect(scss).toMatch(/\.drag-handle\s*\{\s*opacity: 0;/);
        expect(scss).toContain('.drag-host:hover .drag-handle');
        expect(scss).toContain('.drag-host:focus-within .drag-handle');
        expect(scss).toContain('.sortable-fallback .drag-handle');
        expect(scss).toMatch(/\.drag-handle:focus-visible\s*\{[^}]*outline:/);
    });
});
