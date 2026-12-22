import { describe, expect, it } from 'vitest';
import { focusSlot, ownFocusables, reorderStep, reorderTarget, restoreFocus } from './keyboard-reorder';

const key = (key: string, modifiers: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> = {}) => ({
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...modifiers
});

describe('keyboard-reorder', () => {
    it('moves earlier with Alt+Up/Left and later with Alt+Down/Right', () => {
        expect(reorderStep(key('ArrowUp', { altKey: true }))).toBe(-1);
        expect(reorderStep(key('ArrowLeft', { altKey: true }))).toBe(-1);
        expect(reorderStep(key('ArrowDown', { altKey: true }))).toBe(1);
        expect(reorderStep(key('ArrowRight', { altKey: true }))).toBe(1);
    });

    it('ignores arrows without Alt, other keys and extra modifiers', () => {
        expect(reorderStep(key('ArrowUp'))).toBe(0);
        expect(reorderStep(key('Enter', { altKey: true }))).toBe(0);
        expect(reorderStep(key('ArrowUp', { altKey: true, shiftKey: true }))).toBe(0);
        expect(reorderStep(key('ArrowDown', { altKey: true, ctrlKey: true }))).toBe(0);
        expect(reorderStep(key('ArrowDown', { altKey: true, metaKey: true }))).toBe(0);
    });

    it('finds the new place, or none at the ends', () => {
        expect(reorderTarget(1, -1, 3)).toBe(0);
        expect(reorderTarget(1, 1, 3)).toBe(2);
        expect(reorderTarget(0, -1, 3)).toBeNull();
        expect(reorderTarget(2, 1, 3)).toBeNull();
        expect(reorderTarget(0, 1, 1)).toBeNull();
        expect(reorderTarget(-1, 1, 3)).toBeNull();
        expect(reorderTarget(1, 0, 3)).toBeNull();
    });

    it('remembers and restores where focus is in a row, skipping rows nested in it', () => {
        document.body.innerHTML = `
            <div data-row id="outer" tabindex="0">
                <button id="grip"></button>
                <div data-row id="inner"><button id="nested"></button></div>
                <input id="field" />
            </div>
            <div data-row id="other" tabindex="0"><button></button><div data-row><button></button></div><input /></div>`;
        const outer = document.getElementById('outer') as HTMLElement;
        const other = document.getElementById('other') as HTMLElement;
        expect(ownFocusables(outer, '[data-row]').map((el) => el.id)).toEqual(['grip', 'field']);
        expect(focusSlot(outer, '[data-row]', outer)).toBe(-1);
        expect(focusSlot(outer, '[data-row]', document.getElementById('field'))).toBe(1);
        expect(focusSlot(outer, '[data-row]', document.getElementById('nested'))).toBeNull();
        restoreFocus(other, '[data-row]', 1);
        expect(document.activeElement).toBe(other.querySelector('input'));
        restoreFocus(other, '[data-row]', -1);
        expect(document.activeElement).toBe(other);
        document.body.innerHTML = '';
    });
});
