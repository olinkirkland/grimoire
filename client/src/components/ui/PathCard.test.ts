import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import PathCard from './PathCard.vue';

let app: App | null = null;
let root: HTMLElement;
let toggles = 0;

function mount(props: {
    name: string;
    tagline?: string;
    description?: string;
    coreTalent?: string;
    selected?: boolean;
}) {
    toggles = 0;
    root = document.createElement('div');
    document.body.appendChild(root);
    app = createApp({ render: () => h(PathCard, { ...props, onToggle: () => toggles++ }) });
    app.mount(root);
    return root.querySelector<HTMLElement>('.path-card') as HTMLElement;
}

const fighter = {
    name: 'Fighter',
    tagline: 'Blademaster, Warrior',
    description: 'You become one with your weapon.',
    coreTalent: 'Weapon Mastery'
};

describe('PathCard', () => {
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('renders the name, other names, description and core talent', () => {
        const card = mount(fighter);
        expect(card.querySelector('h1')?.textContent).toBe('Fighter');
        expect(card.querySelector('.path-card__tagline')?.textContent).toBe('Blademaster, Warrior');
        expect(card.querySelector('.path-card__description')?.textContent).toBe('You become one with your weapon.');
        expect(card.querySelector('.path-card__core')?.textContent).toContain('Weapon Mastery');
        expect(card.querySelector('.path-card__core svg')).not.toBeNull();
    });

    it('omits the other names and core talent when absent', () => {
        const card = mount({ name: 'Fighter', description: 'x' });
        expect(card.querySelector('.path-card__tagline')).toBeNull();
        expect(card.querySelector('.path-card__core')).toBeNull();
    });

    it('reflects the selected state', async () => {
        const card = mount({ ...fighter, selected: true });
        await nextTick();
        expect(card.classList.contains('path-card--selected')).toBe(true);
        expect(card.getAttribute('aria-pressed')).toBe('true');
        expect(card.getAttribute('role')).toBe('button');
        expect(card.tabIndex).toBe(0);
    });

    it('is unselected by default', () => {
        expect(mount(fighter).getAttribute('aria-pressed')).toBe('false');
    });

    it('emits toggle on click, Enter and Space', () => {
        const card = mount(fighter);
        card.click();
        card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        card.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
        expect(toggles).toBe(3);
    });
});
