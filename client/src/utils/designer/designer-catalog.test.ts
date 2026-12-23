import { describe, expect, it } from 'vitest';
import {
    addPath,
    addTalent,
    draftTags,
    itemIds,
    moveCatalogItem,
    rawItemName,
    removeCatalogItem,
    ruleKind,
    setItemField,
    startTalentPage,
    talentIdsByCore,
    withRuleKind
} from './designer-catalog';
import { insertBlock, moveBlock, ownerBlocks, removeBlock, replaceBlock } from './designer-draft';
import type { WorldDocument } from '@/utils/world/world-library';

const doc = (paths: unknown, talents: unknown): WorldDocument => ({ id: 'w', name: 'W', paths, talents });
const ids = (document: WorldDocument, key: 'paths' | 'talents') =>
    (document[key] as { id?: string }[]).map((item) => item?.id ?? '?');

const ORIGINAL = doc(
    [
        { id: 'fighter', name: 'Fighter', coreTalent: 'mastery', talents: ['bulwark'], tags: ['martial'] },
        { id: 'wizard', name: '', coreTalent: 'spellcraft' }
    ],
    [
        { id: 'mastery', core: true, tags: ['martial', 'weapons'] },
        { id: 'spellcraft', core: true },
        { id: 'bulwark', core: false },
        'junk'
    ]
);

describe('designer catalog helpers', () => {
    it('reads names, ids, tags and core talent ids leniently', () => {
        expect(rawItemName({ id: 'wizard', name: '' })).toBe('wizard');
        expect(rawItemName('junk')).toBe('');
        expect(itemIds(ORIGINAL, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark']);
        expect(itemIds(doc('none', 'none'), 'paths')).toEqual([]);
        expect(draftTags(ORIGINAL)).toEqual(['martial', 'weapons']);
        expect(talentIdsByCore(ORIGINAL, true)).toEqual(['mastery', 'spellcraft']);
        expect(talentIdsByCore(ORIGINAL, false)).toEqual(['bulwark']);
        expect(talentIdsByCore(doc([], 'none'), true)).toEqual([]);
    });

    it('adds a path named as typed, with a uuid id, at the end, leaving the original alone', () => {
        const once = addPath(ORIGINAL, 'Rogue');
        expect(once.index).toBe(2);
        expect((once.document.paths as unknown[])[2]).toMatchObject({ name: 'Rogue' });
        expect((once.document.paths as object[])[2]).not.toHaveProperty('coreTalent');
        expect(ids(once.document, 'paths')[2]).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
        );
        expect(ids(ORIGINAL, 'paths')).toEqual(['fighter', 'wizard']);
        const bare = addPath(doc('none', []), 'Rogue');
        expect(bare.index).toBe(0);
        expect((bare.document.paths as object[])[0]).not.toHaveProperty('coreTalent');
    });

    it('adds a core talent or a talent at the end, naming no path', () => {
        const core = addTalent(ORIGINAL, true, 'Sneak');
        expect(core.index).toBe(4);
        expect(ids(core.document, 'talents').slice(0, 4)).toEqual(['mastery', 'spellcraft', 'bulwark', '?']);
        expect(ids(core.document, 'talents')[4]).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
        );
        const added = (core.document.talents as unknown[])[4];
        expect(added).toMatchObject({ name: 'Sneak', core: true });
        expect(added).not.toHaveProperty('path');
        const other = addTalent(core.document, false, 'Sneak');
        expect((other.document.talents as unknown[])[5]).toMatchObject({ name: 'Sneak', core: false });
        expect(ids(other.document, 'talents')[5]).not.toBe(ids(other.document, 'talents')[4]);
    });

    it('moves and removes paths and talents', () => {
        expect(ids(moveCatalogItem(ORIGINAL, 'paths', 0, 1), 'paths')).toEqual(['wizard', 'fighter']);
        expect(moveCatalogItem(ORIGINAL, 'paths', 0, -1)).toBe(ORIGINAL);
        expect(moveCatalogItem(ORIGINAL, 'talents', 3, 1)).toBe(ORIGINAL);
        // A removed path's talents stay.
        const removed = removeCatalogItem(ORIGINAL, 'paths', 0);
        expect(ids(removed, 'paths')).toEqual(['wizard']);
        expect(ids(removed, 'talents')).toEqual(ids(ORIGINAL, 'talents'));
        expect(removeCatalogItem(ORIGINAL, 'talents', 9)).toBe(ORIGINAL);
    });

    it('sets and removes one field, leaving references to an old id alone', () => {
        const renamed = setItemField(ORIGINAL, 'paths', 0, 'id', 'warrior');
        expect(ids(renamed, 'paths')).toEqual(['warrior', 'wizard']);
        const talentRenamed = setItemField(ORIGINAL, 'talents', 0, 'id', 'skill');
        expect((talentRenamed.paths as { coreTalent?: string }[])[0].coreTalent).toBe('mastery');
        const untagged = setItemField(ORIGINAL, 'paths', 0, 'tags', undefined);
        expect('tags' in (untagged.paths as object[])[0]).toBe(false);
        expect(setItemField(ORIGINAL, 'talents', 3, 'name', 'X')).toBe(ORIGINAL);
    });

    it('starts a talent page once, and edits its blocks like a step’s', () => {
        const started = startTalentPage(ORIGINAL, 1);
        expect((started.talents as { blocks?: unknown[] }[])[1].blocks).toEqual([]);
        expect(startTalentPage(started, 1)).toBe(started);
        expect(startTalentPage(ORIGINAL, 3)).toBe(ORIGINAL);
        const owner = { kind: 'talent' as const, index: 1 };
        const one = insertBlock(started, owner, { n: 1 });
        const two = insertBlock(one.document, owner, { n: 2 });
        expect(two.index).toBe(1);
        expect(ownerBlocks(moveBlock(two.document, owner, 0, 1), owner)).toEqual([{ n: 2 }, { n: 1 }]);
        expect(ownerBlocks(replaceBlock(two.document, owner, 0, { n: 9 }), owner)).toEqual([{ n: 9 }, { n: 2 }]);
        expect(ownerBlocks(removeBlock(two.document, owner, 0), owner)).toEqual([{ n: 2 }]);
        expect(insertBlock(started, { kind: 'talent', index: 3 }, {}).index).toBe(-1);
    });

    it('turns a prerequisite into another kind, keeping its flag and message', () => {
        expect(ruleKind({ kind: 'tag' })).toBe('tag');
        expect(ruleKind({ kind: 'level' })).toBeNull();
        expect(withRuleKind({ kind: 'path', path: 'fighter', not: true, message: 'M' }, 'talent')).toEqual({
            kind: 'talent',
            talent: '',
            not: true,
            message: 'M'
        });
        expect(withRuleKind('junk', 'path', 'wizard')).toEqual({ kind: 'path', path: 'wizard' });
    });
});
