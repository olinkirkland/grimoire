import { describe, expect, it } from 'vitest';
import {
    addStep,
    copyDocument,
    insertBlock,
    moveBlock,
    moveStep,
    rawStepLabel,
    removeBlock,
    removeStep,
    renameStep,
    replaceBlock,
    setWorldSetting,
    worldSetting
} from './designer-draft';
import type { WorldDocument } from '@/utils/world/world-library';

const doc = (steps: unknown): WorldDocument => ({ id: 'w', name: 'W', steps });
const step = (index: number) => ({ kind: 'step' as const, index });
const ids = (document: WorldDocument) => (document.steps as { id: string }[]).map((step) => step.id);

describe('designer draft helpers', () => {
    it('copies a document deeply', () => {
        const original = doc([{ id: 'a', label: 'A', blocks: [] }]);
        const copy = copyDocument(original);
        (copy.steps as { label: string }[])[0].label = 'Changed';
        expect((original.steps as { label: string }[])[0].label).toBe('A');
    });

    it('adds a step named as typed, with a slug id and no blocks, leaving the original alone', () => {
        const original = doc([{ id: 'step-2', label: 'Two', blocks: [] }]);
        const { document, index } = addStep(original, ' Your Origin ');
        expect(index).toBe(1);
        const steps = document.steps as { id: string; label: string; blocks: unknown[] }[];
        expect(steps[0]).toEqual({ id: 'step-2', label: 'Two', blocks: [] });
        expect(steps[1]).toMatchObject({ label: 'Your Origin', blocks: [] });
        expect(steps[1].id).toMatch(/^your-origin-[a-z0-9]{4}$/);
        expect(original.steps).toHaveLength(1);
        expect(addStep(doc('broken'), 'A').document.steps).toHaveLength(1);
    });

    it('gives every added step its own id, even with the same name', () => {
        let document = doc([]);
        for (let i = 0; i < 20; i++) document = addStep(document, 'Origin').document;
        const stepIds = (document.steps as { id: string }[]).map((step) => step.id);
        expect(new Set(stepIds).size).toBe(20);
    });

    it('renames a step without touching its id; a step that is not an object stays', () => {
        const original = doc([{ id: 'a', label: 'A', blocks: [] }, 'junk']);
        expect(renameStep(original, 0, 'Origin').steps).toEqual([{ id: 'a', label: 'Origin', blocks: [] }, 'junk']);
        expect(renameStep(original, 1, 'X')).toBe(original);
    });

    it('moves a step up and down, and not past either end', () => {
        const original = doc([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
        expect(ids(moveStep(original, 2, -1))).toEqual(['a', 'c', 'b']);
        expect(ids(moveStep(original, 0, 1))).toEqual(['b', 'a', 'c']);
        expect(moveStep(original, 0, -1)).toBe(original);
        expect(moveStep(original, 2, 1)).toBe(original);
    });

    it('removes a step', () => {
        const original = doc([{ id: 'a' }, { id: 'b' }]);
        expect(ids(removeStep(original, 0))).toEqual(['b']);
        expect(removeStep(original, 5)).toBe(original);
    });

    it('labels a step by its label, else its id', () => {
        expect(rawStepLabel({ id: 'a', label: 'A' })).toBe('A');
        expect(rawStepLabel({ id: 'a', label: '' })).toBe('a');
        expect(rawStepLabel(7)).toBe('');
    });

    it('sets the name and description; an empty description is removed', () => {
        const named = setWorldSetting(doc([]), 'name', 'Grim');
        expect(worldSetting(named, 'name')).toBe('Grim');
        const described = setWorldSetting(named, 'description', 'Dark');
        expect(described.description).toBe('Dark');
        expect('description' in setWorldSetting(described, 'description', '')).toBe(false);
        expect(setWorldSetting(named, 'name', '').name).toBe('');
    });

    it('replaces one block of a step', () => {
        const original = doc([{ id: 'a', blocks: [{ type: 'text' }, { type: 'x' }] }]);
        const next = replaceBlock(original, step(0), 1, { type: 'y' });
        expect((next.steps as { blocks: unknown[] }[])[0].blocks).toEqual([{ type: 'text' }, { type: 'y' }]);
        expect(replaceBlock(original, step(0), 4, {})).toBe(original);
    });
});

describe('designer draft block helpers', () => {
    const blocks = (document: WorldDocument, step = 0) =>
        (document.steps as { blocks: { n: number }[] }[])[step].blocks.map((block) => block.n);
    const original = doc([{ id: 'a', blocks: [{ n: 1 }, { n: 2 }, { n: 3 }] }, 'junk']);

    it('inserts a block at the end or after a block, leaving the original alone', () => {
        const atEnd = insertBlock(original, step(0), { n: 4 });
        expect(atEnd.index).toBe(3);
        expect(blocks(atEnd.document)).toEqual([1, 2, 3, 4]);
        const after = insertBlock(original, step(0), { n: 4 }, 0);
        expect(after.index).toBe(1);
        expect(blocks(after.document)).toEqual([1, 4, 2, 3]);
        expect(blocks(original)).toEqual([1, 2, 3]);
        expect(insertBlock(original, step(1), { n: 4 })).toEqual({ document: original, index: -1 });
        const noBlocks = insertBlock(doc([{ id: 'b', blocks: 'junk' }]), step(0), { n: 1 });
        expect(blocks(noBlocks.document)).toEqual([1]);
    });

    it('moves a block up and down, and not past either end', () => {
        expect(blocks(moveBlock(original, step(0), 2, -1))).toEqual([1, 3, 2]);
        expect(blocks(moveBlock(original, step(0), 0, 1))).toEqual([2, 1, 3]);
        expect(moveBlock(original, step(0), 0, -1)).toBe(original);
        expect(moveBlock(original, step(0), 2, 1)).toBe(original);
        expect(moveBlock(original, step(1), 0, 1)).toBe(original);
    });

    it('removes a block', () => {
        expect(blocks(removeBlock(original, step(0), 1))).toEqual([1, 3]);
        expect(removeBlock(original, step(0), 5)).toBe(original);
        expect(removeBlock(original, step(1), 0)).toBe(original);
    });
});
