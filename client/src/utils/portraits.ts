/**
 * The built-in portraits, served from `public/portraits/`. A portrait's id is its file name without the extension;
 * its label is made from the id ("half-orc-barbarian" → "Half-Orc Barbarian").
 */

export interface Portrait {
    id: string;
    file: string;
    label: string;
}

const FILES = [
    'aasimar-warlock.jpg',
    'badger-lord.jpg',
    'dragonborn-paladin.jpg',
    'dwarf-cleric.jpg',
    'firbolg-druid.jpg',
    'gnome-wizard.jpg',
    'goliath-fighter.jpg',
    'half-orc-barbarian.jpg',
    'high-elf-monk.jpg',
    'mouse-chronicler.jpg',
    'skovlander-cutter.jpg',
    'tabaxi-ranger.jpg',
    'tiefling-bard.jpg',
    'tycherosi-whisper.jpg'
] as const;

/** Words that keep their hyphen to the next word, as in "Half-Orc". */
const JOINED_PREFIXES = new Set(['half']);

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The label of a portrait id: each word capitalized, words split by spaces except after a joined prefix. */
export function portraitLabel(id: string): string {
    const words = id.split('-').filter(Boolean);
    return words.reduce((label, word, i) => {
        const separator = i === 0 ? '' : JOINED_PREFIXES.has(words[i - 1] ?? '') ? '-' : ' ';
        return label + separator + capitalize(word);
    }, '');
}

export const PORTRAITS: readonly Portrait[] = FILES.map((file) => {
    const id = file.replace(/\.[^.]+$/, '');
    return { id, file, label: portraitLabel(id) };
});

export const PORTRAIT_IDS: readonly string[] = PORTRAITS.map((portrait) => portrait.id);

const byId = new Map(PORTRAITS.map((portrait) => [portrait.id, portrait]));

export function getPortrait(id: string): Portrait | undefined {
    return byId.get(id);
}

/** The path of a portrait file under the app's `base`, which may or may not end in a slash (`/grimoire` does not). */
export function portraitPath(base: string, file: string): string {
    return `${base.replace(/\/+$/, '')}/portraits/${file}`;
}

/** The URL a portrait file is served at. */
export function portraitUrl(portrait: Portrait): string {
    return portraitPath(import.meta.env.BASE_URL, portrait.file);
}

/** The longest custom image URL kept. */
export const MAX_IMAGE_URL_LENGTH = 2048;

/** Whether `value` is an absolute `https://` URL short enough to keep. */
export function isHttpsUrl(value: string): boolean {
    if (value.length > MAX_IMAGE_URL_LENGTH || !value.startsWith('https://')) return false;
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * The image to show for a stored portrait value: a built-in portrait id gives its file, an `https://` URL itself;
 * anything else gives null (show a placeholder).
 */
export function portraitSrc(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const portrait = getPortrait(value);
    if (portrait) return portraitUrl(portrait);
    return isHttpsUrl(value) ? value : null;
}
