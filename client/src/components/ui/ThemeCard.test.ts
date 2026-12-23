import type { ThemeId } from '@/utils/ui/theme';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import ThemeCard from './ThemeCard.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

let root: HTMLElement;
let picked: ThemeId[] = [];

function mount(props: { theme: ThemeId; name: string; selected: boolean }) {
    picked = [];
    ({ root } = mountComponent(() => h(ThemeCard, { ...props, onSelect: (id: ThemeId) => picked.push(id) })));
    return root.querySelector<HTMLButtonElement>('.theme-card') as HTMLButtonElement;
}

describe('ThemeCard', () => {
    it('shows the name and five color circles in its own theme', () => {
        const card = mount({ theme: 'woodland', name: 'Woodland', selected: false });
        expect(card.getAttribute('data-theme')).toBe('woodland');
        expect(card.querySelector('.theme-card__specimen')).toBeNull();
        expect(card.querySelector('.theme-card__name')?.textContent).toBe('Woodland');
        const dots = Array.from(card.querySelectorAll<HTMLElement>('.theme-card__dots i'));
        expect(dots.map((dot) => dot.style.backgroundColor)).toEqual([
            'var(--primary)',
            'var(--primary-dark)',
            'var(--secondary)',
            'var(--secondary-dark)',
            'var(--ink)'
        ]);
    });

    it('marks the selected state', () => {
        const card = mount({ theme: 'high-fantasy', name: 'High Fantasy', selected: true });
        expect(card.classList.contains('theme-card--selected')).toBe(true);
        expect(card.getAttribute('aria-pressed')).toBe('true');
    });

    it('emits its theme when clicked', async () => {
        const card = mount({ theme: 'haunted-city', name: 'Haunted City', selected: false });
        expect(card.classList.contains('theme-card--selected')).toBe(false);
        card.click();
        await nextTick();
        expect(picked).toEqual(['haunted-city']);
    });
});
