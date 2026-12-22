import type { Character } from '@/schema/character';
import type { World } from '@/schema/world';
import { portraitSrc } from './portraits';

/** What a Home character card shows about one saved character. */
export interface CharacterSummary {
    id: string;
    path: string;
    name: string;
    /** The image to show for the character (a built-in portrait or an https URL), or null for a placeholder. */
    portrait: string | null;
    /** The name of the world the character was made in. */
    world: string;
    /** When the character was last changed (ISO time), if known. */
    editedAt?: string;
}

/**
 * The bind paths a card reads. A world doesn't say which of its answers are "the name" or "the
 * wises" yet, so these follow the test world; this is the one place to change them.
 */
export const SUMMARY_BINDS = {
    name: 'identity.name',
    path: 'path',
    portrait: 'identity.portrait'
} as const;

function strings(value: unknown): string[] {
    const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
    return list
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean);
}

/**
 * Builds a card summary. Labels come from the world: an answer picked from a list or the paths
 * shows that option's label; anything typed shows as written. `unnamed` is shown without a name.
 */
export function characterSummary(character: Character, world: World, unnamed: string): CharacterSummary {
    const fields = character.fields;
    const pathId = strings(fields[SUMMARY_BINDS.path])[0];
    const pathIndex = world.paths.findIndex((path) => path.id === pathId);
    const path = pathIndex >= 0 ? world.paths[pathIndex] : undefined;

    return {
        id: character.id,
        path: path ? path.name : '',
        name: strings(fields[SUMMARY_BINDS.name])[0] ?? unnamed,
        portrait: portraitSrc(fields[SUMMARY_BINDS.portrait]),
        world: world.name,
        ...(character.editedAt ? { editedAt: character.editedAt } : {})
    };
}
