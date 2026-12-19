/**
 * The app's themes (colours and fonts live in assets/scss/variables.scss and themes.scss) and which one is shown.
 * A theme is applied as a `data-theme` attribute on <html>.
 */

export const THEME_IDS = ['grimwild-light', 'grimwild-dark', 'high-fantasy', 'woodland'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

/** The theme when nothing picks one. */
export const DEFAULT_THEME: ThemeId = 'grimwild-light';

export function isThemeId(value: unknown): value is ThemeId {
    return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

/** What decides the shown theme. */
export interface ThemeChoice {
    /** The theme picked in app Settings. */
    appTheme: ThemeId;
    /** "Always use this theme, whatever the world picks". */
    alwaysUseAppTheme: boolean;
    /** The active world's `theme`, as its document has it (anything, or nothing). */
    worldTheme: unknown;
}

/** The app theme when "always use" is on, else the world's theme when it names one, else Grimwild Light. */
export function resolveTheme(choice: ThemeChoice): ThemeId {
    if (choice.alwaysUseAppTheme) return choice.appTheme;
    return isThemeId(choice.worldTheme) ? choice.worldTheme : DEFAULT_THEME;
}

/** Shows `theme` app-wide. */
export function applyTheme(theme: ThemeId, root: HTMLElement = document.documentElement) {
    root.dataset.theme = theme;
}

/** A world document's theme: the one it names, else Grimwild Light. */
export function documentTheme(document: Record<string, unknown>): ThemeId {
    return isThemeId(document.theme) ? document.theme : DEFAULT_THEME;
}

/** A copy of a world document that names `theme`. */
export function withDocumentTheme<T extends Record<string, unknown>>(document: T, theme: ThemeId): T {
    return { ...document, theme };
}
