import { describe, expect, it } from 'vitest';
import { isTopModal, isTopModalFor, pushModal, removeModal } from './modal-stack';

describe('modal stack', () => {
    it('puts the last pushed dialog on top, and a dialog pushed twice keeps its place', () => {
        const a = Symbol('a');
        const b = Symbol('b');
        pushModal(a);
        pushModal(b);
        pushModal(a);
        expect(isTopModal(b)).toBe(true);
        expect(isTopModal(a)).toBe(false);
        removeModal(b);
        expect(isTopModal(a)).toBe(true);
        removeModal(a);
    });

    it('removes a dialog from anywhere in the stack', () => {
        const a = Symbol('a');
        const b = Symbol('b');
        pushModal(a);
        pushModal(b);
        removeModal(a);
        expect(isTopModal(b)).toBe(true);
        removeModal(b);
        expect(isTopModal(b)).toBe(false);
    });

    it('answers one key event the same way for every dialog, even when the top leaves during it', () => {
        const a = Symbol('a');
        const b = Symbol('b');
        pushModal(a);
        pushModal(b);
        const event = new KeyboardEvent('keydown', { key: 'Escape' });
        expect(isTopModalFor(b, event)).toBe(true);
        // The top closes on this event and leaves the stack; the one beneath still gets no answer from it.
        removeModal(b);
        expect(isTopModalFor(a, event)).toBe(false);
        // The next event sees the new top.
        expect(isTopModalFor(a, new KeyboardEvent('keydown', { key: 'Escape' }))).toBe(true);
        removeModal(a);
    });
});
