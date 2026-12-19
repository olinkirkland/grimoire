import type { StoredRead } from './storage-util';
import { DEFAULT_THEME, isThemeId, type ThemeId } from './theme';

/** The app-wide settings, kept in localStorage. */
export interface AppSettings {
    theme: ThemeId;
    /** Show `theme` whatever the active world picks. */
    alwaysUseTheme: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = { theme: DEFAULT_THEME, alwaysUseTheme: false };

/**
 * The settings from what storage holds. Each field that is missing or wrong falls back to its default on its own;
 * `dropped` says something stored couldn't be used, so the caller can tell the player and save the clean copy.
 */
export function parseStoredSettings(read: StoredRead): { settings: AppSettings; dropped: boolean } {
    if (read.status === 'empty') return { settings: { ...DEFAULT_SETTINGS }, dropped: false };
    const value = read.status === 'ok' ? read.value : null;
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return { settings: { ...DEFAULT_SETTINGS }, dropped: true };
    const stored = value as Record<string, unknown>;
    const themeOk = stored.theme === undefined || isThemeId(stored.theme);
    const alwaysOk = stored.alwaysUseTheme === undefined || typeof stored.alwaysUseTheme === 'boolean';
    return {
        settings: {
            theme: isThemeId(stored.theme) ? stored.theme : DEFAULT_SETTINGS.theme,
            alwaysUseTheme: stored.alwaysUseTheme === true
        },
        dropped: !themeOk || !alwaysOk
    };
}

/** "12 B", "3.4 KB", "1.2 MB": a byte count for people. */
export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
