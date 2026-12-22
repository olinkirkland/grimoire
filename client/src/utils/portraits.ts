/**
 * The built-in portraits, served from `public/portraits/<category>/<name>.jpg`. A portrait's id is
 * `<category>.<name>` ("high-fantasy.tiefling-bard"); its label is made from the name ("Half-Orc Barbarian").
 * Anonymous (`public/portraits/anonymous.jpg`) is the stand-in for a missing or broken portrait; it is no pickable
 * portrait and has no category.
 */

export interface PortraitCategory {
    id: string;
    label: string;
}

export interface Portrait {
    id: string;
    file: string;
    label: string;
    category: string;
}

/** The categories in catalog order. */
export const PORTRAIT_CATEGORIES: readonly PortraitCategory[] = [
    { id: 'high-fantasy', label: 'High Fantasy' },
    { id: 'doskvol', label: 'Doskvol' },
    { id: 'woodland', label: 'Woodland' }
];

/** Each category's portrait names, in catalog order. */
const NAMES: Record<string, readonly string[]> = {
    'high-fantasy': [
        'tiefling-bard',
        'dragonborn-paladin',
        'gnome-wizard',
        'half-orc-barbarian',
        'high-elf-monk',
        'goliath-fighter',
        'aasimar-warlock',
        'firbolg-druid',
        'dwarf-cleric',
        'tabaxi-ranger'
    ],
    doskvol: ['tycherosi-whisper', 'skovlander-cutter'],
    woodland: ['badger-lord', 'mouse-chronicler']
};

/** The file of the Anonymous stand-in, at the root of the portraits folder. */
export const ANONYMOUS_FILE = 'anonymous.jpg';

/** Words that keep their hyphen to the next word, as in "Half-Orc". */
const JOINED_PREFIXES = new Set(['half']);

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The label of a portrait name: each word capitalized, words split by spaces except after a joined prefix. */
export function portraitLabel(name: string): string {
    const words = name.split('-').filter(Boolean);
    return words.reduce((label, word, i) => {
        const separator = i === 0 ? '' : JOINED_PREFIXES.has(words[i - 1] ?? '') ? '-' : ' ';
        return label + separator + capitalize(word);
    }, '');
}

export const PORTRAITS: readonly Portrait[] = PORTRAIT_CATEGORIES.flatMap((category) =>
    (NAMES[category.id] ?? []).map((name) => ({
        id: `${category.id}.${name}`,
        file: `${category.id}/${name}.jpg`,
        label: portraitLabel(name),
        category: category.id
    }))
);

export const PORTRAIT_IDS: readonly string[] = PORTRAITS.map((portrait) => portrait.id);

const byId = new Map(PORTRAITS.map((portrait) => [portrait.id, portrait]));

export function getPortrait(id: string): Portrait | undefined {
    return byId.get(id);
}

export interface PortraitGroup {
    category: PortraitCategory;
    portraits: Portrait[];
}

/** The built-in portraits among `ids`, grouped by category in catalog order; categories with none are left out. */
export function groupPortraits(ids: readonly string[]): PortraitGroup[] {
    const wanted = new Set(ids);
    return PORTRAIT_CATEGORIES.flatMap((category) => {
        const portraits = PORTRAITS.filter((portrait) => portrait.category === category.id && wanted.has(portrait.id));
        return portraits.length ? [{ category, portraits }] : [];
    });
}

/** How many of a group's ids are among `ticked`: all, none or some (a tri-state checkbox). */
export type TriState = 'all' | 'none' | 'some';

export function triState(groupIds: readonly string[], ticked: readonly string[]): TriState {
    const count = groupIds.filter((id) => ticked.includes(id)).length;
    if (count === 0) return 'none';
    return count === groupIds.length ? 'all' : 'some';
}

/** `ticked` with every id of a group added (`on`) or removed, in catalog order. */
export function setGroup(groupIds: readonly string[], ticked: readonly string[], on: boolean): string[] {
    const next = new Set(ticked);
    for (const id of groupIds) {
        if (on) next.add(id);
        else next.delete(id);
    }
    return PORTRAIT_IDS.filter((id) => next.has(id));
}

/** The path of a portrait file under the app's `base`, which may or may not end in a slash (`/grimoire` does not). */
export function portraitPath(base: string, file: string): string {
    return `${base.replace(/\/+$/, '')}/portraits/${file}`;
}

/** The URL a portrait file is served at. */
export function portraitUrl(portrait: Portrait): string {
    return portraitPath(import.meta.env.BASE_URL, portrait.file);
}

/** The URL of the Anonymous stand-in. */
export function anonymousUrl(): string {
    return portraitPath(import.meta.env.BASE_URL, ANONYMOUS_FILE);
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
 * anything else gives null (show Anonymous).
 */
export function portraitSrc(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const portrait = getPortrait(value);
    if (portrait) return portraitUrl(portrait);
    return isHttpsUrl(value) ? value : null;
}
