import { describe, expect, it } from 'vitest';
import { inspectorKeyAction } from './inspector-keys';

function press(init: KeyboardEventInit, target?: HTMLElement): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { bubbles: true, ...init });
    (target ?? document.body).dispatchEvent(event);
    return event;
}

const tilde = { key: '~', code: 'Backquote', shiftKey: true };

describe('inspectorKeyAction', () => {
    it('toggles on the Backquote key', () => {
        expect(inspectorKeyAction(press(tilde), false)).toBe('toggle');
        expect(inspectorKeyAction(press({ key: '`', code: 'Backquote' }), true)).toBe('toggle');
        expect(inspectorKeyAction(press({ key: 'a', code: 'KeyA' }), false)).toBeNull();
        expect(inspectorKeyAction(press({ ...tilde, ctrlKey: true }), false)).toBeNull();
    });

    it('is ignored while typing in an input, textarea or contenteditable', () => {
        const input = document.body.appendChild(document.createElement('input'));
        const textarea = document.body.appendChild(document.createElement('textarea'));
        const editable = document.body.appendChild(document.createElement('div'));
        editable.setAttribute('contenteditable', 'true');
        const inner = editable.appendChild(document.createElement('span'));
        for (const target of [input, textarea, inner])
            expect(inspectorKeyAction(press(tilde, target), true)).toBeNull();
        document.body.innerHTML = '';
    });

    it('closes on Escape only when open', () => {
        expect(inspectorKeyAction(press({ key: 'Escape', code: 'Escape' }), true)).toBe('close');
        expect(inspectorKeyAction(press({ key: 'Escape', code: 'Escape' }), false)).toBeNull();
        const input = document.body.appendChild(document.createElement('input'));
        expect(inspectorKeyAction(press({ key: 'Escape' }, input), true)).toBe('close');
        document.body.innerHTML = '';
    });
});
