import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import type { CharacterSummary } from '@/utils/character-summary';
import CharacterCard from './CharacterCard.vue';

const wizard: CharacterSummary = {
    id: 'c1',
    badge: 'II • The Wizard',
    name: 'Vera Windflower',
    wises: ['local folklore', 'old runes'],
    chips: ['Disciplined', 'Restless']
};

async function mount(component: Parameters<typeof h>[0], props: Record<string, unknown>) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(component, props) });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { root, app };
}

describe('CharacterCard', () => {
    it('shows the summary, name before badge, and opens from one card-wide button', async () => {
        const opened: string[] = [];
        const { root, app } = await mount(CharacterCard, {
            summary: wizard,
            onOpen: (id: string) => opened.push(id)
        });

        expect(root.querySelector('h5')?.textContent).toBe('II • The Wizard');
        expect(root.querySelector('h2')?.textContent).toBe('Vera Windflower');
        // The name comes first, then the path badge
        expect(root.querySelector('h2 ~ h5')).not.toBeNull();
        // No monogram: the logo face is only for the logo
        expect(root.querySelector('.monogram')).toBeNull();
        expect(root.querySelector('.wises')?.textContent).toContain('local folklore • old runes');
        expect(Array.from(root.querySelectorAll('.chip')).map((chip) => chip.textContent)).toEqual([
            'Disciplined',
            'Restless'
        ]);
        // No Open Sheet button: one open button, with nothing interactive inside it
        expect(root.textContent).not.toContain('Open Sheet');
        const open = root.querySelector<HTMLButtonElement>('button.open');
        expect(open?.getAttribute('aria-label')).toBe('Open Vera Windflower');
        expect(open?.children).toHaveLength(0);
        expect(root.querySelectorAll('button')).toHaveLength(1); // no delete button: deleting is in Settings
        open?.click();
        expect(opened).toEqual(['c1']);
        app.unmount();
    });

    it('leaves out empty wises and chips', async () => {
        const { root, app } = await mount(CharacterCard, {
            summary: { ...wizard, wises: [], chips: [] }
        });

        expect(root.querySelector('.wises')).toBeNull();
        expect(root.querySelector('.chips')).toBeNull();
        app.unmount();
    });

    it('hides the badge until a path is chosen', async () => {
        const { root, app } = await mount(CharacterCard, { summary: { ...wizard, badge: '' } });
        expect(root.querySelector('h5')).toBeNull();
        app.unmount();
    });
});
