import { WORLDS_KEY } from '@/utils/storage-util';
import type { WorldDocument } from '@/utils/world-library';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';

const CATALOG = {
    schemaVersion: 1,
    id: 'catalog',
    name: 'Catalog',
    lists: {},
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
        // Data mode always has a selection: the first path by name.
        expect(store.selection).toEqual({ kind: 'path', index: 0 });
        store.selectTalentPage(2);
        expect(store.blockOwner).toEqual({ kind: 'talent', index: 2 });
        store.selectStep(0);
        expect(store.view).toBe('step');
        store.close();
        expect(store.view).toBe('step');
        expect(store.talentIndex).toBe(-1);
    });

    it('opens a talent’s properties in Data mode, and a talent page with nothing selected', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.setDataQuery('zzz');
        store.selectTalentPage(2);
        store.openTalentProperties(2);
        expect(store.view).toBe('catalog');
        expect(store.panel).toBe('data');
        expect(store.dataFilter).toBe('talent');
        expect(store.dataQuery).toBe('');
        expect(store.selection).toEqual({ kind: 'talent', index: 2 });
        store.selectTalentPage(2);
        expect(store.selection).toBeNull();
        store.openTalentProperties(99);
        expect(store.view).toBe('talent');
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
        store.addPath('Rogue');
        expect(ids(store.draft, 'paths').slice(0, 2)).toEqual(['fighter', 'wizard']);
        expect(ids(store.draft, 'paths')[2]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        expect(store.view).toBe('catalog');
        expect(store.selection).toEqual({ kind: 'path', index: 2 });
        store.selectTalentPage(2);
        store.addTalent(false, 'Dodge');
        expect(ids(store.draft, 'talents')[3]).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
        );
        expect(store.selection).toEqual({ kind: 'talent', index: 3 });
        expect(store.dataFilter).toBe('talent');
        store.addTalent(true, 'Grit');
        expect((store.draft?.talents as { core: boolean }[])[4].core).toBe(true);
        expect(store.dataFilter).toBe('talent');
        expect(store.talentIndex).toBe(2);
    });

    it('moves and removes paths and talents, keeping selection and the shown page on their item', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.selectCatalog();
        store.selectPath(0);
        store.movePath(0, 1);
        expect(ids(store.draft, 'paths')).toEqual(['wizard', 'fighter']);
        expect(store.selection).toEqual({ kind: 'path', index: 1 });
        store.removePath(1);
        expect(ids(store.draft, 'paths')).toEqual(['wizard']);
        expect(ids(store.draft, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark']);
        // Something stays selected: the path that is left.
        expect(store.selection).toEqual({ kind: 'path', index: 0 });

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
    });

    it('adds data from the Data panel: a talent gets the chosen kind, a list gets a fresh id', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.addData('list', 'Loot');
        expect(store.panel).toBe('data');
        expect(store.dataFilter).toBe('list');
        const list = store.selection as { kind: string; id: string };
        expect(list.kind).toBe('list');
        expect(list.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        store.selectPath(1);
        store.addData('talent', 'Dodge');
        const talents = store.draft?.talents as { id: string; core: boolean; name: string }[];
        expect(talents[3]).toMatchObject({ name: 'Dodge', core: false });
        expect('path' in talents[3]).toBe(false);
        store.addData('path', 'Rogue');
        expect(store.selection).toEqual({ kind: 'path', index: 2 });
        expect(store.dataFilter).toBe('path');
    });

    it('names new data "Untitled …" by default and keeps names unique within a kind, on add and on settle', () => {
        const store = useDesignerStore();
        store.open('catalog');
        const pathNames = () => (store.draft?.paths as { name: string }[]).map((path) => path.name);
        store.addData('path');
        store.addData('path');
        expect(pathNames().slice(2)).toEqual(['Untitled Path', 'Untitled Path (2)']);
        store.addData('path', 'Fighter');
        expect(pathNames()[4]).toBe('Fighter (2)');
        store.addData('list');
        const listId = (store.selection as { id: string }).id;
        expect((store.draft?.lists as Record<string, { label: string }>)[listId].label).toBe('Untitled List');
        store.addData('talent', 'Fighter');
        expect((store.draft?.talents as { name: string }[])[3].name).toBe('Fighter');
        // A rename is written as typed; settling it numbers a clash and leaves a free name alone.
        store.setPathField(3, 'name', 'Untitled Path');
        expect(pathNames()[3]).toBe('Untitled Path');
        store.settleDataName('path', 3);
        // Its own old name, "Untitled Path (2)", is free again.
        expect(pathNames()[3]).toBe('Untitled Path (2)');
        store.settleDataName('path', 0);
        expect(pathNames()[0]).toBe('Fighter');
        store.addData('list');
        const second = (store.selection as { id: string }).id;
        store.renameList(second, 'untitled list');
        store.settleDataName('list', second);
        expect((store.draft?.lists as Record<string, { label: string }>)[second].label).toBe('untitled list (2)');
    });

    it('always selects something in Data mode: on entering, on a category switch, after a delete', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.setPanel('data');
        // Paths are listed by name: Fighter, Wizard.
        expect(store.selection).toEqual({ kind: 'path', index: 0 });
        store.setDataFilter('talent');
        expect(store.selection).toEqual({ kind: 'talent', index: 0 });
        store.setDataFilter('list');
        expect(store.selection).toBeNull();
        store.setDataFilter('path');
        store.selectPath(1);
        store.removePath(1);
        expect(store.selection).toEqual({ kind: 'path', index: 0 });
        store.removePath(0);
        expect(store.selection).toBeNull();
    });

    it('keeps a talent selected when its core flag changes, and renames a list without changing its id', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.setPanel('data');
        store.setDataFilter('talent');
        store.setTalentField(0, 'core', false);
        expect(store.dataFilter).toBe('talent');
        expect(store.selection).toEqual({ kind: 'talent', index: 0 });
        store.addData('list', 'Loot');
        const id = (store.selection as { id: string }).id;
        store.renameList(id, 'Spoils');
        expect((store.draft?.lists as Record<string, { label: string }>)[id].label).toBe('Spoils');
    });

    it('sets and removes path and talent fields', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.setPathField(0, 'tagline', 'Warrior');
        store.setTalentField(0, 'core', false);
        expect((store.draft?.paths as object[])[0]).toMatchObject({ tagline: 'Warrior' });
        expect((store.draft?.talents as object[])[0]).toMatchObject({ core: false });
        store.setPathField(0, 'tagline', undefined);
        expect('tagline' in (store.draft?.paths as object[])[0]).toBe(false);
    });

    it('edits, expands, reorders and removes list items', () => {
        const store = useDesignerStore();
        store.open('catalog');
        store.addData('list', 'Origins');
        const id = (store.selection as { id: string }).id;
        const items = () => (store.draft?.lists as Record<string, { items: unknown[] }>)[id].items;
        expect(items()).toEqual(['new item']);
        store.addListItem(id);
        store.addListItem(id);
        expect(items()).toEqual(['new item', 'new item 2', 'new item 3']);

        // A word stays a word while it only has a label.
        store.setListItem(id, 0, 'label', 'Forged');
        expect(items()[0]).toBe('Forged');

        // Text or a payload turns it into an object with a slug id; the id then stays when the label changes.
        store.setListItem(id, 0, 'text', 'Hammered out of a star.');
        store.setListItem(id, 0, 'payload', { 'weapon.origin': ['star'] });
        store.setListItem(id, 0, 'label', 'Star-forged');
        expect(items()[0]).toEqual({
            id: 'forged',
            label: 'Star-forged',
            text: 'Hammered out of a star.',
            payload: { 'weapon.origin': ['star'] }
        });
        store.setListItem(id, 0, 'payload', undefined);
        expect(items()[0]).toEqual({ id: 'forged', label: 'Star-forged', text: 'Hammered out of a star.' });

        store.moveListItem(id, 0, 2);
        expect(items().map((item) => (typeof item === 'string' ? item : (item as { id: string }).id))).toEqual([
            'new item 2',
            'new item 3',
            'forged'
        ]);
        store.moveListItem(id, 2, 0);
        store.removeListItem(id, 1);
        expect(items()).toHaveLength(2);
        expect(items()[1]).toBe('new item 3');
    });
});
