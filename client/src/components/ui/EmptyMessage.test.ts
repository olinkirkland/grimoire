import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import EmptyMessage from './EmptyMessage.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

describe('EmptyMessage', () => {
    it('shows its text as a secondary paragraph', () => {
        const { root, unmount } = mountComponent(() => h(EmptyMessage, null, () => 'Nothing here yet'));
        const el = root.firstElementChild as HTMLElement;
        expect(el.tagName).toBe('P');
        expect(el.classList.contains('secondary')).toBe(true);
        expect(el.textContent).toBe('Nothing here yet');
        unmount();
    });
});
