import { getBlockType } from '@/blocks/registry';
import { withEffects } from '@/utils/character/effects';
import { formatJsonPath } from '@/utils/json-path';
import { z } from 'zod';
import { zodErrors, type ParseResult, type ValidationError } from './result';
import { indexBinds } from './world-index';
import type { World } from './world';

/** Any value a block can bind. */
export type FieldValue =
    string | number | boolean | string[] | Record<string, number | undefined> | { plus: string[]; minus: string[] };

export const characterSchema = z.strictObject({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    worldId: z.string().min(1),
    /** The definitions this character uses. Its exact shape is decided with save/share (#62). */
    worldSnapshot: z.record(z.string(), z.unknown()),
    /** Answers keyed by bind path, e.g. `heritage.name`. */
    fields: z.record(z.string(), z.unknown()),
    /** When the character was last changed, as an ISO time. Older characters don't have it. */
    editedAt: z.iso.datetime().optional()
});

export type Character = Omit<z.infer<typeof characterSchema>, 'fields'> & { fields: Record<string, FieldValue> };

/**
 * Parses a character and checks each field against the block that binds it in `world`. An invalid answer of a block
 * type marked `dropInvalid` (an Image Picker) is left out instead of failing the character.
 */
export function parseCharacter(input: unknown, world: World): ParseResult<Character> {
    const shape = characterSchema.safeParse(input);
    if (!shape.success) return { ok: false, errors: zodErrors(shape.error) };

    const character = shape.data;
    const errors: ValidationError[] = [];
    if (character.worldId !== world.id)
        errors.push({ path: 'worldId', message: `Expected world "${world.id}", got "${character.worldId}"` });

    const binds = indexBinds(world);
    const fields: Record<string, FieldValue> = {};
    // A pick may be an entry an effect adds to its source. Effects read unchecked answers safely.
    const context = { world, fields: withEffects(world, character.fields as Record<string, FieldValue>, binds) };
    for (const [bind, value] of Object.entries(character.fields)) {
        const site = binds.get(bind);
        const blockType = site && getBlockType(site.block.type);
        const schema = site && blockType?.value?.(site.block, context);
        if (!schema) {
            errors.push({ path: formatJsonPath(['fields', bind]), message: `No block in this world binds "${bind}"` });
            continue;
        }
        const result = schema.safeParse(value);
        if (result.success) fields[bind] = result.data as FieldValue;
        else if (blockType?.dropInvalid) continue;
        else errors.push(...zodErrors(result.error, ['fields', bind]));
    }

    return errors.length ? { ok: false, errors } : { ok: true, value: { ...character, fields } };
}
