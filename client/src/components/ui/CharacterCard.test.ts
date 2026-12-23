import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import type { CharacterSummary } from '@/utils/character/character-summary';
import CharacterCard from './CharacterCard.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

const wizard: CharacterSummary = {
    id: 'c1',
    path: 'Wizard',
    name: 'Vera Windflower',
    world: 'Grimwild',
    portrait: null
};

async function mount(props: {
    summary: CharacterSummary;
    edited?: string;
    onOpen?: (id: string) => void;
    onDelete?: (id: string) => void;
}) {
    const { root } = mountComponent(() => h(CharacterCard, props));
    await nextTick();
    return { root };
}

describe('CharacterCard', () => {
    it('is one open button showing the name, path badge, world and last edit', async () => {
        const opened: string[] = [];
        const { root } = await mount({
            summary: wizard,
            edited: 'Last edited 2 days ago',
            onOpen: (id: string) => opened.push(id)
        });
        const card = root.querySelector<HTMLButtonElement>('button.character-card');
        if (!card) throw new Error('no card');
        expect(card.classList.contains('character-card')).toBe(true);
        expect(card.getAttribute('aria-label')).toBe('Open Vera Windflower');
        expect(card.querySelector('[data-card-name]')?.textContent).toBe('Vera Windflower');
        expect(card.querySelector('[data-card-path]')?.textContent).toBe('Wizard');
        expect(card.querySelector('[data-card-world]')?.textContent).toBe('Grimwild');
        expect(card.querySelector('[data-card-edited]')?.textContent).toBe('Last edited 2 days ago');
        // The name comes before the badge
        expect(card.querySelector('[data-card-name] ~ [data-card-path]')).not.toBeNull();
        card.click();
        expect(opened).toEqual(['c1']);
    });

    it('has a delete button that asks to delete without opening the card', async () => {
        const opened: string[] = [];
        const deleted: string[] = [];
        const { root } = await mount({
            summary: wizard,
            onOpen: (id: string) => opened.push(id),
            onDelete: (id: string) => deleted.push(id)
        });
        const button = root.querySelector<HTMLButtonElement>('[data-action="delete-character"]');
        expect(button?.getAttribute('aria-label')).toBe('Delete Vera Windflower');
        button?.click();
        expect(deleted).toEqual(['c1']);
        expect(opened).toEqual([]);
    });

    it('hides the badge until a path is chosen, and the last-edit line when unknown', async () => {
        const { root } = await mount({ summary: { ...wizard, path: '' } });
        expect(root.querySelector('[data-card-path]')).toBeNull();
        expect(root.querySelector('[data-card-edited]')).toBeNull();
        expect(root.querySelector('hr')).toBeNull();
    });
});
