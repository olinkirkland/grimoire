import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTextHistory } from './use-text-history';

const at = (text: string) => ({ text, start: text.length, end: text.length });

describe('useTextHistory', () => {
    beforeEach(() => void vi.useFakeTimers({ toFake: ['performance'] }));
    afterEach(() => void vi.useRealTimers());

    it('makes typing without a pause one step, and a pause or another change a new one', () => {
        const history = useTextHistory();
        history.record(at(''), true);
        vi.advanceTimersByTime(100);
        history.record(at('a'), true);
        vi.advanceTimersByTime(1000);
        history.record(at('ab'), true);
        history.record(at('abc'), false);
        expect(history.undo(at('**abc**'))?.text).toBe('abc');
        expect(history.undo(at('abc'))?.text).toBe('ab');
        expect(history.undo(at('ab'))?.text).toBe('');
        expect(history.undo(at(''))).toBeNull();
        expect(history.redo(at(''))?.text).toBe('ab');
    });

    it('drops what was undone once something else changes, and everything on reset', () => {
        const history = useTextHistory();
        history.record(at(''), false);
        history.undo(at('a'));
        expect(history.canRedo.value).toBe(true);
        history.record(at(''), false);
        expect(history.canRedo.value).toBe(false);
        history.reset();
        expect(history.canUndo.value).toBe(false);
    });
});
