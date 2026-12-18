import { describe, expect, it } from 'vitest';
import {
    addPath,
    addTalent,
    coreCount,
    draftTags,
    freshId,
    itemIds,
    moveItem,
    NEW_PATH_NAME,
    NEW_TALENT_NAME,
    rawItemName,
    removeItem,
    ruleKind,
    setItemField,
    startTalentPage,
    talentsOfPath,
    withRuleKind
} from './designer-catalog';
import { insertBlock, moveBlock, ownerBlocks, removeBlock, replaceBlock } from './designer-draft';
import type { WorldDocument } from './world-library';

const doc = (paths: unknown, talents: unknown): WorldDocument => ({ id: 'w', name: 'W', paths, talents });
const ids = (document: WorldDocument, key: 'paths' | 'talents') =>
    (document[key] as { id?: string }[]).map((item) => item?.id ?? '?');

const ORIGINAL = doc(
    [
        { id: 'fighter', name: 'Fighter', tags: ['martial'] },
        { id: 'wizard', name: '' }
    ],
    [
        { id: 'mastery', path: 'fighter', core: true, tags: ['martial', 'weapons'] },
        { id: 'spellcraft', path: 'wizard', core: true },
        { id: 'bulwark', path: 'fighter', core: false },
        'junk'
    ]
);

describe('designer catalog helpers', () => {
    it('reads names, ids, tags and core counts leniently', () => {
        expect(rawItemName({ id: 'wizard', name: '' })).toBe('wizard');
        expect(rawItemName('junk')).toBe('');
        expect(itemIds(ORIGINAL, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark']);
        expect(itemIds(doc('none', 'none'), 'paths')).toEqual([]);
        expect(draftTags(ORIGINAL)).toEqual(['martial', 'weapons']);
        expect(coreCount(ORIGINAL, 'fighter')).toBe(1);
        expect(talentsOfPath(ORIGINAL, 'fighter')).toBe(2);
        expect(talentsOfPath(ORIGINAL, '')).toBe(0);
    });

    it('makes fresh ids', () => {
        expect(freshId([], 'new-path')).toBe('new-path');
        expect(freshId(['new-path', 'new-path-2'], 'new-path')).toBe('new-path-3');
    });

    it('adds a path with a fresh id at the end, leaving the original alone', () => {
        const once = addPath(ORIGINAL);
        expect(once.index).toBe(2);
        expect((once.document.paths as unknown[])[2]).toMatchObject({ id: 'new-path', name: NEW_PATH_NAME });
        expect(ids(addPath(once.document).document, 'paths')).toEqual(['fighter', 'wizard', 'new-path', 'new-path-2']);
        expect(ids(ORIGINAL, 'paths')).toEqual(['fighter', 'wizard']);
        expect(addPath(doc('none', [])).index).toBe(0);
    });

    it('adds a talent after its path’s last talent, core only when the path has none', () => {
        const fighter = addTalent(ORIGINAL, 'fighter');
        expect(fighter.index).toBe(3);
        expect(ids(fighter.document, 'talents')).toEqual(['mastery', 'spellcraft', 'bulwark', 'new-talent', '?']);
        expect((fighter.document.talents as unknown[])[3]).toMatchObject({
            name: NEW_TALENT_NAME,
            path: 'fighter',
            core: false
        });
        const fresh = addTalent(ORIGINAL, 'rogue');
        expect(fresh.index).toBe(4);
        expect((fresh.document.talents as unknown[])[4]).toMatchObject({ path: 'rogue', core: true });
    });

    it('moves and removes paths and talents', () => {
        expect(ids(moveItem(ORIGINAL, 'paths', 0, 1), 'paths')).toEqual(['wizard', 'fighter']);
        expect(moveItem(ORIGINAL, 'paths', 0, -1)).toBe(ORIGINAL);
        expect(moveItem(ORIGINAL, 'talents', 3, 1)).toBe(ORIGINAL);
        // A removed path's talents stay.
        const removed = removeItem(ORIGINAL, 'paths', 0);
        expect(ids(removed, 'paths')).toEqual(['wizard']);
        expect(ids(removed, 'talents')).toEqual(ids(ORIGINAL, 'talents'));
        expect(removeItem(ORIGINAL, 'talents', 9)).toBe(ORIGINAL);
    });

    it('sets and removes one field, leaving references to an old id alone', () => {
        const renamed = setItemField(ORIGINAL, 'paths', 0, 'id', 'warrior');
        expect(ids(renamed, 'paths')).toEqual(['warrior', 'wizard']);
        expect((renamed.talents as { path?: string }[])[0].path).toBe('fighter');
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
