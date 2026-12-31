import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import Badge from './Badge.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

function mountBadge(props: InstanceType<typeof Badge>['$props'] = {}) {
    const { root } = mountComponent(() => h(Badge, props, () => 'Tag'));
    return root.firstElementChild as HTMLElement;
}

describe('Badge', () => {
    it('is a default badge unless a variant says otherwise', () => {
        expect(mountBadge().classList).toContain('badge--default');
        const caution = mountBadge({ variant: 'caution' });
        expect(caution.classList).toContain('badge--caution');
        expect(caution.classList).not.toContain('badge--default');
    });

    it('takes its own text and background colors, and sets none by default', () => {
        const custom = mountBadge({ color: 'rgb(1, 2, 3)', background: 'rgb(4, 5, 6)' });
        expect(custom.style.color).toBe('rgb(1, 2, 3)');
        expect(custom.style.backgroundColor).toBe('rgb(4, 5, 6)');
        expect(mountBadge().getAttribute('style')).toBeNull();
    });
});
