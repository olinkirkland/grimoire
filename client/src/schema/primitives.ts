import { z } from 'zod';

/** A lowercase, hyphenated id such as `weapon-mastery`. */
export const idSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    error: 'Use lowercase letters, digits and hyphens (e.g. "weapon-mastery")'
});

const PATH_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const PATH_HINT = 'Use dot-separated ids (e.g. "talents.spellcraft.theorems")';

/**
 * The id of a path, talent or list: like `idSchema`, but dots may nest it (`spells.fire.bolt`), which the World
 * Designer's Data list shows as folders.
 */
export const dataIdSchema = z.string().regex(PATH_PATTERN, {
    error: 'Use lowercase letters, digits, hyphens and dots (e.g. "spells.fire-bolt")'
});

/** The reserved source that lists the world's paths. */
export const PATHS_SOURCE = 'paths';
export const LIST_PREFIX = 'lists.';

/** Where a block writes its answer on the character, e.g. `heritage.name`. */
export const bindPathSchema = z
    .string()
    .regex(PATH_PATTERN, { error: PATH_HINT })
    .refine((path) => !path.startsWith(LIST_PREFIX) && path !== PATHS_SOURCE, {
        error: 'A bind cannot start with "lists." or be "paths"'
    });

/** Where a block reads options from: `lists.<id>`, `paths`, or another block's bind. */
export const sourceRefSchema = z.string().regex(PATH_PATTERN, { error: PATH_HINT });

/** A reference to a world list: `lists.<id>`. */
export const listRefSchema = z
    .string()
    .regex(/^lists\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/, { error: 'Use "lists.<id>"' });

/** Values a list option may write into other fields when picked. */
export const payloadValueSchema = z.union([z.string(), z.array(z.string()), z.number(), z.boolean()]);

/** Game text. Plain English; `**bold**` and `_italic_` are the only markup and are never rendered as HTML. */
export const gameTextSchema = z.string().min(1);

export type Id = z.infer<typeof idSchema>;
export type BindPath = z.infer<typeof bindPathSchema>;
export type PayloadValue = z.infer<typeof payloadValueSchema>;
