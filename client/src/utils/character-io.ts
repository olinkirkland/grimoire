import { characterSchema, parseCharacter, type Character } from '@/schema/character';
import type { World } from '@/schema/world';
import { validFields } from './character-fields';
import { buildSnapshot, snapshotWorld } from './world-snapshot';

/** Why an imported file or shared link couldn't be read. Each has an app text under `CharacterIO`. */
export type CharacterReadError = 'bad-json' | 'bad-shape' | 'no-world' | 'invalid';

export type CharacterRead =
    | {
          ok: true;
          character: Character;
          /** The world to show it with: the live one, or one rebuilt from the snapshot. */
          world: World;
          /** True when the live world is a different one and the snapshot was used. */
          fromSnapshot: boolean;
      }
    | { ok: false; error: CharacterReadError };

/**
 * Validates a character from outside the app (an imported file, a share link). A character of the
 * live world is checked against it; one of another world is checked against its own snapshot.
 */
export function readCharacter(input: unknown, liveWorld: World | null): CharacterRead {
    const shape = characterSchema.safeParse(input);
    if (!shape.success) return { ok: false, error: 'bad-shape' };
    const fromSnapshot = liveWorld?.id !== shape.data.worldId;
    const world = fromSnapshot ? snapshotWorld(shape.data) : liveWorld;
    if (!world) return { ok: false, error: 'no-world' };
    const result = parseCharacter(input, world);
    if (!result.ok) {
        console.warn('Rejected a character', result.errors);
        return { ok: false, error: 'invalid' };
    }
    return { ok: true, character: result.value, world, fromSnapshot };
}

/** Like `readCharacter`, from the text of a file. */
export function readCharacterText(text: string, liveWorld: World | null): CharacterRead {
    let input: unknown;
    try {
        input = JSON.parse(text);
    } catch {
        return { ok: false, error: 'bad-json' };
    }
    return readCharacter(input, liveWorld);
}

/** The character as it leaves the app (saved, exported, shared): valid answers and a fresh snapshot. */
export function withSnapshot(character: Character, world: World): Character {
    const fields = validFields(character.fields, world);
    return { ...character, fields, worldSnapshot: buildSnapshot({ fields }, world) };
}

/** `<name>.grimoire.json`, with the name made safe for a file system. */
export function exportFileName(name: unknown): string {
    const base = typeof name === 'string' ? name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').trim() : '';
    return `${base || 'character'}.grimoire.json`;
}
