import { characterSchema, parseCharacter, type Character } from '@/schema/character';
import type { World } from '@/schema/world';
import { validFields } from './character-fields';
import { buildSnapshot, snapshotWorld } from '@/utils/world/world-snapshot';

/** Why an imported file or shared link couldn't be read. Each has an app text under `CharacterIO`. */
export type CharacterReadError = 'bad-json' | 'bad-shape' | 'no-world' | 'invalid';

export type CharacterRead =
    | {
          ok: true;
          character: Character;
          /** The world to show it with: its library world, or one rebuilt from the snapshot. */
          world: World;
          /** True when its world isn't in the library and the snapshot was used. */
          fromSnapshot: boolean;
      }
    | { ok: false; error: CharacterReadError };

/** Finds a library world by id; null when the library has none. */
export type WorldLookup = (id: string) => World | null;

/**
 * Validates a character from outside the app (an imported file, a share link). A character whose world is
 * in the library is checked against that world; one whose world isn't is checked against its own snapshot.
 */
export function readCharacter(input: unknown, worldById: WorldLookup): CharacterRead {
    const shape = characterSchema.safeParse(input);
    if (!shape.success) return { ok: false, error: 'bad-shape' };
    const library = worldById(shape.data.worldId);
    const fromSnapshot = library === null;
    const world = library ?? snapshotWorld(shape.data);
    if (!world) return { ok: false, error: 'no-world' };
    const result = parseCharacter(input, world);
    if (!result.ok) {
        console.warn('Rejected a character', result.errors);
        return { ok: false, error: 'invalid' };
    }
    return { ok: true, character: result.value, world, fromSnapshot };
}

/** Like `readCharacter`, from the text of a file. */
export function readCharacterText(text: string, worldById: WorldLookup): CharacterRead {
    let input: unknown;
    try {
        input = JSON.parse(text);
    } catch {
        return { ok: false, error: 'bad-json' };
    }
    return readCharacter(input, worldById);
}

/** The character as it leaves the app (saved, exported, shared): valid answers and a fresh snapshot. */
export function withSnapshot(character: Character, world: World): Character {
    const fields = validFields(character.fields, world);
    return { ...character, fields, worldSnapshot: buildSnapshot({ fields }, world) };
}

/** `<name>.grimoire.json`, with the name made safe for a file system. */
export function exportFileName(name: unknown): string {
    // eslint-disable-next-line no-control-regex -- file names can't hold control characters
    const base = typeof name === 'string' ? name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').trim() : '';
    return `${base || 'character'}.grimoire.json`;
}
