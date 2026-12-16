import { afterEach, describe, expect, it, vi } from 'vitest';

// Real English strings, through vue-i18n's global composer (the app's `t` needs a component instance)
vi.mock('@/i18n/locale', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/i18n/locale')>();
    const global = original.default.global;
    return {
        ...original,
        t: (key: string, data?: Record<string, unknown>) =>
            global.t(key, data ?? {}).replaceAll(/<br\s*\/?>/g, '<span class="br"></span>')
    };
});

import type Adventurer from '@/adventurer';
import i18n from '@/i18n/locale';
import { Path } from '@/path';
import { loadAdventurer } from '@/schema';
import { CORE_TALENT_BY_PATH } from '@/talents';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { createApp, nextTick } from 'vue';
import CharacterSheet from './CharacterSheet.vue';

const fixtures = import.meta.glob<{ default: unknown }>('../../../test/fixtures/sheet/*.json', { eager: true });

function loadFixture(name: string): Adventurer {
    const raw = fixtures[`../../../test/fixtures/sheet/${name}.json`]?.default;
    const result = loadAdventurer(raw);
    if (!result.ok) throw new Error(`${name}: ${result.error}`);
    return result.adventurer;
}

const t = (key: string) => i18n.global.t(key);

async function mountSheet(adventurer: Adventurer) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp(CharacterSheet, { adventurer });
    app.mount(root);
    // paginate() waits a tick before it measures, then sets the cut
    for (let i = 0; i < 3; i++) await nextTick();
    return {
        root,
        unmount: () => {
            app.unmount();
            root.remove();
        }
    };
}

/** One tracker each fixture's sheet must print: the path's own, or one from a talent the fixture took. */
const TRACKER_BY_PATH: Record<string, string> = {
    adventurer: 'push',
    artificer: 'grenades',
    bard: 'inspiration',
    berserker: 'wounds',
    cleric: 'major',
    druid: 'wild-shape',
    fighter: 'bulwark',
    monk: 'flow',
    paladin: 'smite',
    psion: 'instability-0',
    ranger: 'quarry',
    rogue: 'comp',
    sorcerer: 'spelleater',
    summoner: 'vassal',
    swashbuckler: 'panache',
    warlock: 'patience',
    witch: 'trivial',
    wizard: 'spells'
};

describe('sheet fixtures', () => {
    afterEach(() => vi.restoreAllMocks());

    it('has a valid saved character for every path, plus the long one', () => {
        for (const path of Object.values(Path)) expect(loadFixture(path).path).toBe(path);
        expect(loadFixture('long').talents.length).toBeGreaterThan(5);
    });

    it.each(Object.values(Path))('renders the %s sheet: path title, core talent and a tracker', async (path) => {
        const adventurer = loadFixture(path);
        const { root, unmount } = await mountSheet(adventurer);

        const header = root.querySelector('.path-panel__bar')?.textContent ?? '';
        expect(header).toContain(t(`Step.Path.${capitalizeFirstLetter(path)}.name`));

        const names = Array.from(root.querySelectorAll('.talent-entry__name')).map((el) => el.textContent ?? '');
        if (path === Path.ADVENTURER) {
            const custom = adventurer.talentsData.custom as { name: string };
            expect(root.querySelector('.custom-talent')?.textContent).toContain(custom.name);
        } else {
            const core = CORE_TALENT_BY_PATH[path];
            expect(names).toContain(t(`Step.${capitalizeFirstLetter(core ?? '')}.title`));
        }

        const labels = Array.from(root.querySelectorAll('.talent-trackers__label, .talent-entry__pool')).map(
            (el) => el.textContent ?? ''
        );
        expect(labels.join('|')).toContain(t(`Sheet.Trackers.${TRACKER_BY_PATH[path]}`));

        // Every normal fixture fits on page 1 when nothing has layout
        expect(root.querySelector('.character-sheet__page--continued')).toBeNull();
        unmount();
    });

    it('continues an overflowing path panel on a second page with a repeated header', async () => {
        // Fake layout: page 1's panel body holds 400px, every item is 100px tall
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            const height = this.classList.contains('path-panel__body')
                ? 400
                : this.hasAttribute('data-sheet-item')
                  ? 100
                  : 0;
            return { height, width: 0, top: 0, left: 0, right: 0, bottom: height, x: 0, y: 0, toJSON: () => ({}) };
        });

        const adventurer = loadFixture('long');
        const { root, unmount } = await mountSheet(adventurer);

        const pages = root.querySelectorAll('.character-sheet__page');
        expect(pages).toHaveLength(2);
        const [first, second] = Array.from(pages);
        expect(first.querySelectorAll('[data-sheet-item]')).toHaveLength(4);
        expect(second.classList.contains('character-sheet__page--continued')).toBe(true);
        expect(second.querySelector('.path-panel__bar')?.textContent).toContain(
            i18n.global.t('Sheet.Path.continued', { name: adventurer.name })
        );
        // Nothing is lost or printed twice across the cut
        const total = root.querySelectorAll('[data-sheet-item]').length;
        expect(second.querySelectorAll('[data-sheet-item]')).toHaveLength(total - 4);
        unmount();
    });
});
