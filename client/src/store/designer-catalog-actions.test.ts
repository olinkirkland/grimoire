import { WORLDS_KEY } from '@/utils/storage-util';
import type { WorldDocument } from '@/utils/world-library';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';

const CATALOG = {
    schemaVersion: 1,
    id: 'catalog',
    name: 'Catalog',
    tables: {},
    paths: [
        { id: 'fighter', name: 'Fighter', description: 'Fights.' },
        { id: 'wizard', name: 'Wizard', description: 'Casts.' }
    ],
    talents: [
        { id: 'mastery', name: 'Mastery', path: 'fighter', core: true, text: 'T' },
        { id: 'spellcraft', name: 'Spellcraft', path: 'wizard', core: true, text: 'T' },
        {
            id: 'bulwark',
            name: 'Bulwark',
            path: 'fighter',
            core: false,
            text: 'T',
            blocks: [{ type: 'text', body: 'A' }]
        }
    ],
    steps: [{ id: 'a', label: 'A', blocks: [{ type: 'text', body: 'Step' }] }]
};

const ids = (draft: WorldDocument | null, key: 'paths' | 'talents') =>
    ((draft?.[key] ?? []) as { id: string }[]).map((item) => item.id);
const pageBodies = (store: ReturnType<typeof useDesignerStore>, index: number) =>
    (((store.draft?.talents as { blocks?: { body?: string }[] }[])[index].blocks ?? []) as { body?: string }[]).map(
        (block) => block.body ?? '-'
    );

describe('designer store: paths & talents', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem(WORLDS_KEY, JSON.stringify([CATALOG]));
        setActivePinia(createPinia());
    });

    it('switches between steps, the overview and talent pages', () => {
        const store = useDesignerStore();
        store.open('catalog');
        expect(store.view).toBe('step');
        expect(store.blockOwner).toEqual({ kind: 'step', index: 0 });
        store.selectBlock(0);
        store.selectCatalog();
        expect(store.view).toBe('catalog');
        expect(store.blockOwner).toBeNull();
        expect(store.selection).toBeNull();
        store.selectTalentPage(2);
        expect(store.blockOwner).toEqual({ kind: 'talent', index: 2 });
        store.selectStep(0);
        expect(store.view).toBe('step');
        store.close();
        expect(store.view).toBe('step');
        expect(store.talentIndex).toBe(-1);
    });

    it('edits a talent page’s blocks with the same actions as a step’s', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.selectTalentPage(2);
        store.addBlock('text');
        expect(store.selection).toEqual({ kind: 'block', index: 1 });
        store.updateBlock(1, { type: 'text', body: 'B' });
        store.moveBlock(1, -1);
        expect(pageBodies(store, 2)).toEqual(['B', 'A']);
        store.removeBlock(1);
        expect(pageBodies(store, 2)).toEqual(['B']);
        // The step is untouched.
        expect((store.steps[0] as { blocks: unknown[] }).blocks).toHaveLength(1);
    });

    it('starts a page for a talent that has none and shows it', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.selectTalent(1);
        store.startTalentPage(1);
        expect((store.draft?.talents as { blocks?: unknown[] }[])[1].blocks).toEqual([]);
        expect(store.view).toBe('talent');
        expect(store.talentIndex).toBe(1);
        expect(store.selection).toBeNull();
        expect(store.dirty).toBe(true);
    });

    it('adds paths and talents and selects them, keeping the shown page on its talent', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.addPath();
        expect(ids(store.draft, 'paths')).toEqual(['fighter', 'wizard', 'new-path']);
        expect(store.view).toBe('catalog');
        expect(store.selection).toEqual({ kind: 'path', index: 2 });
        store.selectTalentPage(2);
        store.addTalent(false);
        expect(ids(store.draft, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark', 'new-talent']);
        expect(store.selection).toEqual({ kind: 'talent', index: 3 });
        store.addTalent(true);
        expect(ids(store.draft, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark', 'new-talent', 'new-talent-2']);
        expect((store.draft?.talents as { core: boolean }[])[4].core).toBe(true);
        expect(store.talentIndex).toBe(2);
    });

    it('moves and removes paths and talents, keeping selection and the shown page on their item', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.selectPath(0);
        store.movePath(0, 1);
        expect(ids(store.draft, 'paths')).toEqual(['wizard', 'fighter']);
        expect(store.selection).toEqual({ kind: 'path', index: 1 });
        store.removePath(1);
        expect(ids(store.draft, 'paths')).toEqual(['wizard']);
        expect(ids(store.draft, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark']);
        expect(store.selection).toBeNull();

        store.selectTalentPage(2);
        store.selectTalent(2);
        store.moveTalent(2, -1);
        expect(ids(store.draft, 'talents')).toEqual(['mastery', 'bulwark', 'spellcraft']);
        expect(store.talentIndex).toBe(1);
        expect(store.selection).toEqual({ kind: 'talent', index: 1 });
        store.removeTalent(0);
        expect(store.talentIndex).toBe(0);
        store.removeTalent(0);
        expect(store.talentIndex).toBe(-1);
        expect(store.view).toBe('catalog');
        expect(store.selection).toBeNull();
    });

    it('adds data from the Data panel: a talent gets the chosen kind, a table gets a fresh id', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.addData('table');
        expect(store.panel).toBe('data');
        expect(store.selection).toEqual({ kind: 'table', id: 'new-table' });
        store.addData('table');
        expect(store.selection).toEqual({ kind: 'table', id: 'new-table-2' });
        store.selectPath(1);
        store.addData('talent');
        const talents = store.draft?.talents as { id: string; core: boolean; path?: string }[];
        expect(talents.find((talent) => talent.id === 'new-talent')).toMatchObject({ core: false });
        expect('path' in (talents.find((talent) => talent.id === 'new-talent') ?? {})).toBe(false);
        store.addData('core');
        const after = store.draft?.talents as { id: string; core: boolean }[];
        expect(after.find((talent) => talent.id === 'new-talent-2')?.core).toBe(true);
        store.addData('path');
        expect(store.selection).toEqual({ kind: 'path', index: 2 });
    });

    it('sets and removes path and talent fields', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.setPathField(0, 'also', 'Warrior');
        store.setTalentField(0, 'core', false);
        expect((store.draft?.paths as object[])[0]).toMatchObject({ also: 'Warrior' });
        expect((store.draft?.talents as object[])[0]).toMatchObject({ core: false });
        store.setPathField(0, 'also', undefined);
        expect('also' in (store.draft?.paths as object[])[0]).toBe(false);
    });
});
