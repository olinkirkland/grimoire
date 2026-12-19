import type { ThemeId } from '@/utils/theme';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import ThemeCard from './ThemeCard.vue';

let app: App | null = null;
let root: HTMLElement;
let picked: ThemeId[] = [];

function mount(props: { theme: ThemeId; name: string; selected: boolean }) {
    picked = [];
    root = document.createElement('div');
    document.body.appendChild(root);
    app = createApp({ render: () => h(ThemeCard, { ...props, onSelect: (id: ThemeId) => picked.push(id) }) });
    app.mount(root);
    return root.querySelector<HTMLButtonElement>('.theme-card') as HTMLButtonElement;
}

describe('ThemeCard', () => {
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows the specimen, the name and five colour circles in its own theme', () => {
        const card = mount({ theme: 'woodland', name: 'Woodland', selected: false });
        expect(card.getAttribute('data-theme')).toBe('woodland');
        expect(card.querySelectorAll('.theme-card__specimen > span')).toHaveLength(3);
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
        const card = mount({ theme: 'grimwild-dark', name: 'Grimwild Dark', selected: false });
        expect(card.classList.contains('theme-card--selected')).toBe(false);
        card.click();
        await nextTick();
        expect(picked).toEqual(['grimwild-dark']);
    });
});
