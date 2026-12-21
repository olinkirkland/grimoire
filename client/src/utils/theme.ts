/**
 * The app's themes (colors and fonts live in assets/scss/variables.scss and themes.scss) and which one is shown.
 * A theme is a `data-theme` attribute: it themes the element that carries it and everything inside it.
 * <html> always carries Grimwild Light, so Home, the app chrome and every modal (modals are teleported to <body>)
 * show it. A world's theme shows only on that world's own pages: the creation page and the character sheet set
 * `data-theme` on their root from the world of the character in hand. Popovers stay inside the page, so they
 * show the page's theme.
 */

export const THEME_IDS = ['grimwild-light', 'grimwild-dark', 'high-fantasy', 'woodland'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

/** The theme when nothing picks one. */
export const DEFAULT_THEME: ThemeId = 'grimwild-light';

export function isThemeId(value: unknown): value is ThemeId {
    return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

/** The theme a world's pages show: the world's `theme` (as its document has it, anything or nothing) when it names one, else Grimwild Light. */
export function resolveTheme(worldTheme: unknown): ThemeId {
    return isThemeId(worldTheme) ? worldTheme : DEFAULT_THEME;
}

/** Puts `theme` on an element (by default <html>, where the app always shows Grimwild Light). */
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
