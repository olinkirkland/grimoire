/**
 * The app's themes (colors and fonts live in assets/scss/variables.scss and themes.scss) and which one is shown.
 * A theme is a `data-theme` attribute: it themes the element that carries it and everything inside it.
 * <html> always carries Grimwild Light, so Home and the app chrome show it. A world's theme shows only on that
 * world's own pages: the creation page and the character sheet set `data-theme` on their root from the world of the
 * character in hand. Popovers stay inside the page, so they show the page's theme. Modals are teleported to <body>,
 * so each one copies the theme around its own place in the page (`themeAround`): a dialog in a themed page shows
 * that theme, one on Home or in the Designer's own chrome shows Grimwild Light.
 */

export const THEME_IDS = ['grimwild-light', 'haunted-city', 'high-fantasy', 'woodland'] as const;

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

/** The theme shown around an element (its own or its nearest themed parent's), for a part of it teleported to <body>. */
export function themeAround(element: Element | null): string | undefined {
    return element?.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined;
}

/** Dark themes, on whose pages Grimwild Light's dark tooltip would hardly show. */
const OWN_TOOLTIP_THEMES: readonly string[] = ['haunted-city'] satisfies ThemeId[];

/** The theme of a tooltip on `anchor`: the page's when it needs its own tooltips, else none (Grimwild Light). */
export function tooltipTheme(anchor: Element | null): string | undefined {
    const theme = themeAround(anchor);
    return theme && OWN_TOOLTIP_THEMES.includes(theme) ? theme : undefined;
}

/** A world document's theme: the one it names, else Grimwild Light. */
export function documentTheme(document: Record<string, unknown>): ThemeId {
    return isThemeId(document.theme) ? document.theme : DEFAULT_THEME;
}

/** A copy of a world document that names `theme`. */
export function withDocumentTheme<T extends Record<string, unknown>>(document: T, theme: ThemeId): T {
    return { ...document, theme };
}
