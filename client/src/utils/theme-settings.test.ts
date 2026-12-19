import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, formatBytes, parseStoredSettings } from './theme-settings';

describe('parseStoredSettings', () => {
    it('gives the defaults for empty storage, without a notice', () => {
        expect(parseStoredSettings({ status: 'empty' })).toEqual({ settings: DEFAULT_SETTINGS, dropped: false });
    });

    it('reads valid settings', () => {
        const read = parseStoredSettings({ status: 'ok', value: { theme: 'woodland', alwaysUseTheme: true } });
        expect(read).toEqual({ settings: { theme: 'woodland', alwaysUseTheme: true }, dropped: false });
    });

    it('treats missing fields as defaults', () => {
        expect(parseStoredSettings({ status: 'ok', value: {} })).toEqual({
            settings: DEFAULT_SETTINGS,
            dropped: false
        });
    });

    it('resets each bad field on its own and says something was dropped', () => {
        const read = parseStoredSettings({ status: 'ok', value: { theme: 'neon', alwaysUseTheme: true } });
        expect(read).toEqual({ settings: { theme: 'grimwild-light', alwaysUseTheme: true }, dropped: true });
        const other = parseStoredSettings({ status: 'ok', value: { theme: 'woodland', alwaysUseTheme: 'yes' } });
        expect(other).toEqual({ settings: { theme: 'woodland', alwaysUseTheme: false }, dropped: true });
    });

    it('drops unreadable JSON and values that are not objects', () => {
        for (const read of [
            { status: 'unreadable' as const },
            { status: 'ok' as const, value: [] },
            { status: 'ok' as const, value: 'woodland' },
            { status: 'ok' as const, value: null }
        ])
            expect(parseStoredSettings(read)).toEqual({ settings: DEFAULT_SETTINGS, dropped: true });
    });
});

describe('formatBytes', () => {
    it('writes bytes, kilobytes and megabytes', () => {
        expect(formatBytes(0)).toBe('0 B');
        expect(formatBytes(1023)).toBe('1023 B');
        expect(formatBytes(2048)).toBe('2.0 KB');
        expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
    });
});
