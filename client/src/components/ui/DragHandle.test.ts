import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import DragHandle from './DragHandle.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

describe('DragHandle', () => {
    it('renders a mouse-only grip: not focusable, hidden from assistive technology, with one tooltip string', () => {
        const { root } = mountComponent(() => h(DragHandle));
        const handle = root.firstElementChild as HTMLElement;
        expect(handle.hasAttribute('data-drag-handle')).toBe(true);
        expect(handle.classList.contains('drag-handle')).toBe(true);
        expect(handle.getAttribute('aria-hidden')).toBe('true');
        expect(handle.hasAttribute('tabindex')).toBe(false);
        expect(handle.hasAttribute('role')).toBe(false);
        expect(handle.querySelector('i.fa-grip-vertical')).not.toBeNull();
    });

    it('does nothing for Alt+arrow keys', () => {
        const { root } = mountComponent(() => h(DragHandle));
        const handle = root.firstElementChild as HTMLElement;
        const event = new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true });
        handle.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('is hidden until its row is hovered or has focus inside, and shown during a drag', () => {
        const scss = readFileSync('src/assets/scss/sortable.scss', 'utf8');
        expect(scss).toMatch(/\.drag-handle\s*\{\s*opacity: 0;/);
        expect(scss).toContain('.drag-host:hover .drag-handle');
        expect(scss).toContain('.drag-host:focus-within .drag-handle');
        expect(scss).toContain('.sortable-fallback .drag-handle');
        expect(scss).not.toContain('.drag-handle:focus-visible');
    });
});
