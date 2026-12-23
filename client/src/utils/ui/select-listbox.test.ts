import { describe, expect, it } from 'vitest';
import { LISTBOX_GAP, listboxEntries, placeListbox, stepIndex, typeaheadIndex } from './select-listbox';

const OPTIONS = [
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Banana' },
    { value: 'bb', label: 'Blueberry' }
];
const unknown = (value: string) => `${value}?`;

describe('listboxEntries', () => {
    it('adds none for an optional or empty field, and a marked unknown value', () => {
        expect(listboxEntries(OPTIONS, 'a', false, '-', unknown)).toEqual(OPTIONS);
        expect(listboxEntries(OPTIONS, 'a', true, '-', unknown)[0]).toEqual({ value: '', label: '-' });
        expect(listboxEntries(OPTIONS, '', false, '-', unknown)[0]).toEqual({ value: '', label: '-' });
        expect(listboxEntries(OPTIONS, 'z', true, '-', unknown).slice(0, 2)).toEqual([
            { value: '', label: '-' },
            { value: 'z', label: 'z?' }
        ]);
    });
});

describe('stepIndex', () => {
    it('moves and clamps', () => {
        expect(stepIndex(-1, 'ArrowDown', 3)).toBe(0);
        expect(stepIndex(-1, 'ArrowUp', 3)).toBe(2);
        expect(stepIndex(2, 'ArrowDown', 3)).toBe(2);
        expect(stepIndex(0, 'ArrowUp', 3)).toBe(0);
        expect(stepIndex(1, 'Home', 3)).toBe(0);
        expect(stepIndex(1, 'End', 3)).toBe(2);
        expect(stepIndex(0, 'PageDown', 3)).toBe(2);
        expect(stepIndex(1, 'x', 3)).toBeNull();
        expect(stepIndex(0, 'ArrowDown', 0)).toBeNull();
    });
});

describe('typeaheadIndex', () => {
    it('matches a prefix, cycles a repeated letter and wraps', () => {
        expect(typeaheadIndex(OPTIONS, 'b', 0)).toBe(1);
        expect(typeaheadIndex(OPTIONS, 'b', 1)).toBe(2);
        expect(typeaheadIndex(OPTIONS, 'bb', 1)).toBe(2);
        expect(typeaheadIndex(OPTIONS, 'bl', 1)).toBe(2);
        expect(typeaheadIndex(OPTIONS, 'b', 2)).toBe(1);
        expect(typeaheadIndex(OPTIONS, 'BAN', -1)).toBe(1);
        expect(typeaheadIndex(OPTIONS, 'z', 0)).toBe(-1);
    });
});

describe('placeListbox', () => {
    const viewport = { width: 1000, height: 800 };
    it('opens below when it fits', () => {
        const trigger = { top: 100, bottom: 130, left: 50, width: 200 };
        expect(placeListbox(trigger, 200, viewport)).toEqual({ left: 50, width: 200, top: 130 + LISTBOX_GAP });
    });

    it('opens above when there is no room below and more room above', () => {
        const trigger = { top: 700, bottom: 730, left: 50, width: 200 };
        expect(placeListbox(trigger, 200, viewport)).toEqual({ left: 50, width: 200, bottom: 100 + LISTBOX_GAP });
    });

    it('stays inside the viewport sideways', () => {
        const trigger = { top: 100, bottom: 130, left: 900, width: 200 };
        expect(placeListbox(trigger, 50, viewport).left).toBe(792);
    });
});
