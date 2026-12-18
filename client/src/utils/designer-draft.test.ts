import { describe, expect, it } from 'vitest';
import {
    addStep,
    copyDocument,
    freshStepId,
    moveStep,
    NEW_STEP_LABEL,
    rawStepLabel,
    removeStep,
    renameStep,
    replaceBlock,
    setWorldSetting,
    worldSetting
} from './designer-draft';
import type { WorldDocument } from './world-library';

const doc = (steps: unknown): WorldDocument => ({ id: 'w', name: 'W', steps });
const ids = (document: WorldDocument) => (document.steps as { id: string }[]).map((step) => step.id);

describe('designer draft helpers', () => {
    it('copies a document deeply', () => {
        const original = doc([{ id: 'a', label: 'A', blocks: [] }]);
        const copy = copyDocument(original);
        (copy.steps as { label: string }[])[0].label = 'Changed';
        expect((original.steps as { label: string }[])[0].label).toBe('A');
    });

    it('adds a "New step" with a free id and no blocks, leaving the original alone', () => {
        const original = doc([{ id: 'step-2', label: 'Two', blocks: [] }]);
        const { document, index } = addStep(original);
        expect(index).toBe(1);
        expect(document.steps).toEqual([
            { id: 'step-2', label: 'Two', blocks: [] },
            { id: 'step-3', label: NEW_STEP_LABEL, blocks: [] }
        ]);
        expect(original.steps).toHaveLength(1);
        expect(addStep(doc('broken')).document.steps).toEqual([{ id: 'step-1', label: NEW_STEP_LABEL, blocks: [] }]);
    });

    it('picks a step id no step has', () => {
        expect(freshStepId(doc([{ id: 'step-2' }, { id: 'step-3' }]))).toBe('step-4');
        expect(freshStepId(doc([]))).toBe('step-1');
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
        const next = replaceBlock(original, 0, 1, { type: 'y' });
        expect((next.steps as { blocks: unknown[] }[])[0].blocks).toEqual([{ type: 'text' }, { type: 'y' }]);
        expect(replaceBlock(original, 0, 4, {})).toBe(original);
    });
});
