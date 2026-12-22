/**
 * The built-in images an Image Picker offers, served from `public/portraits/<category>/<name>.jpg`. An image's id is
 * `<category>.<name>` ("high-fantasy.tiefling-bard"); it is shown by its file name ("tiefling-bard.jpg"). Anonymous
 * (`public/portraits/anonymous.jpg`) is the stand-in for a missing or broken image; it is not pickable and has no
 * category.
 */

export interface ImageCategory {
    id: string;
    label: string;
}

export interface BuiltInImage {
    id: string;
    /** The path under the images folder: `<category>/<name>.jpg`. */
    file: string;
    /** The file's own name: `<name>.jpg`. */
    fileName: string;
    category: string;
}

/** The categories in catalog order. */
export const IMAGE_CATEGORIES: readonly ImageCategory[] = [
    { id: 'high-fantasy', label: 'High Fantasy' },
    { id: 'doskvol', label: 'Doskvol' },
    { id: 'woodland', label: 'Woodland' }
];

/** Each category's image names (file names without `.jpg`), in catalog order. */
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

/** The folder the built-in images are served from, under the app's base. */
const IMAGES_FOLDER = 'portraits';

/** The file of the Anonymous stand-in, at the root of the images folder. */
export const ANONYMOUS_FILE = 'anonymous.jpg';

export const IMAGES: readonly BuiltInImage[] = IMAGE_CATEGORIES.flatMap((category) =>
    (NAMES[category.id] ?? []).map((name) => ({
        id: `${category.id}.${name}`,
        file: `${category.id}/${name}.jpg`,
        fileName: `${name}.jpg`,
        category: category.id
    }))
);

export const IMAGE_IDS: readonly string[] = IMAGES.map((image) => image.id);

const byId = new Map(IMAGES.map((image) => [image.id, image]));

export function getImage(id: string): BuiltInImage | undefined {
    return byId.get(id);
}

export interface ImageGroup {
    category: ImageCategory;
    images: BuiltInImage[];
}

/** The built-in images among `ids`, grouped by category in catalog order; categories with none are left out. */
export function groupImages(ids: readonly string[]): ImageGroup[] {
    const wanted = new Set(ids);
    return IMAGE_CATEGORIES.flatMap((category) => {
        const images = IMAGES.filter((image) => image.category === category.id && wanted.has(image.id));
        return images.length ? [{ category, images }] : [];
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
    return IMAGE_IDS.filter((id) => next.has(id));
}

/** The path of an image file under the app's `base`, which may or may not end in a slash (`/grimoire` does not). */
export function imagePath(base: string, file: string): string {
    return `${base.replace(/\/+$/, '')}/${IMAGES_FOLDER}/${file}`;
}

/** The URL a built-in image is served at. */
export function imageUrl(image: BuiltInImage): string {
    return imagePath(import.meta.env.BASE_URL, image.file);
}

/** The URL of the Anonymous stand-in. */
export function anonymousUrl(): string {
    return imagePath(import.meta.env.BASE_URL, ANONYMOUS_FILE);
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
 * The image to show for a stored image value: a built-in image id gives its file, an `https://` URL itself; anything
 * else gives null (show Anonymous).
 */
export function imageSrc(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const image = getImage(value);
    if (image) return imageUrl(image);
    return isHttpsUrl(value) ? value : null;
}
