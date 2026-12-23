import { blockSchema } from '@/blocks/registry';
import { trackerConfig } from '@/blocks/tracker';
import { THEME_IDS } from '@/utils/ui/theme';
import { z } from 'zod';
import { bindPathSchema, dataIdSchema, gameTextSchema, idSchema } from './primitives';
import { listSchema } from './list';
import { sheetSchema } from './sheet';

export const stepSchema = z.strictObject({
    id: idSchema,
    label: gameTextSchema,
    blocks: z.array(blockSchema)
});

/** One thing a path or talent adds to the answers of a character who has it. It is worked out live, never saved. */
export const effectSchema = z.discriminatedUnion('kind', [
    /** Adds `amount` (it may be negative) to a stat of the Stats block at `bind`: free, and past its max if need be. */
    z.strictObject({ kind: z.literal('stat'), bind: bindPathSchema, stat: idSchema, amount: z.int() }),
    /** Adds entries to the Input Text List at `bind`, after the player's own and not counted against its limit. */
    z.strictObject({ kind: z.literal('list'), bind: bindPathSchema, entries: z.array(gameTextSchema).min(1) })
]);

export const pathSchema = z.strictObject({
    id: dataIdSchema,
    name: gameTextSchema,
    /** Other names for the path, e.g. "Blademaster, Warrior, Sergeant". */
    tagline: gameTextSchema.optional(),
    description: gameTextSchema,
    /** The core talent the path is based on: a talent with `core: true`. Several paths may share one. Optional. */
    coreTalent: dataIdSchema.optional(),
    /** Non-core talents tied to the path: `path-only` pickers offer only these. */
    talents: z.array(dataIdSchema).optional(),
    /** What following this path gives, e.g. `spellcaster`; `tag` prerequisites read it. */
    tags: z.array(idSchema).optional(),
    /** What following this path adds to the character's answers. */
    effects: z.array(effectSchema).optional()
});

export const trackerSchema = trackerConfig;

const ruleFields = {
    /** Turns the rule around: the character must not follow this path, hold this talent or have this tag. */
    not: z.boolean().optional(),
    /** Game text shown instead of the generated message ("Needs Spellcraft"). */
    message: gameTextSchema.optional()
};

/** One talent prerequisite: a path the character follows, a talent they hold, or a tag they have. */
export const prerequisiteSchema = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('path'), path: dataIdSchema, ...ruleFields }),
    z.strictObject({ kind: z.literal('talent'), talent: dataIdSchema, ...ruleFields }),
    z.strictObject({ kind: z.literal('tag'), tag: idSchema, ...ruleFields })
]);

export const talentSchema = z.strictObject({
    id: dataIdSchema,
    name: gameTextSchema,
    /** A core talent is given by the paths that name it in `coreTalent`, never picked. */
    core: z.boolean(),
    text: gameTextSchema,
    growth: gameTextSchema.nullable().optional(),
    /** What holding this talent gives, e.g. `spellcaster`; `tag` prerequisites read it. */
    tags: z.array(idSchema).optional(),
    /** Rules that must all hold for the talent to be picked. None means always available. */
    prerequisites: z.array(prerequisiteSchema).optional(),
    /** What holding this talent adds to the character's answers. */
    effects: z.array(effectSchema).optional(),
    trackers: z.array(trackerSchema).optional(),
    /** A talent with blocks gets its own page right after the step holding the talent picker. */
    blocks: z.array(blockSchema).optional()
});

export const worldSchema = z.strictObject({
    schemaVersion: z.literal(1),
    id: idSchema,
    name: gameTextSchema,
    version: z.string().optional(),
    description: gameTextSchema.optional(),
    /** The theme this world's own pages (creation, sheet) show. None means Grimwild Light. */
    theme: z.enum(THEME_IDS).optional(),
    lists: z.record(dataIdSchema, listSchema),
    paths: z.array(pathSchema),
    talents: z.array(talentSchema),
    steps: z.array(stepSchema),
    /** The printed character sheet. A world without one has no sheet to show. */
    sheet: sheetSchema.optional()
});

export type Step = z.infer<typeof stepSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type Path = z.infer<typeof pathSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type Talent = z.infer<typeof talentSchema>;
export type Prerequisite = z.infer<typeof prerequisiteSchema>;
export type World = z.infer<typeof worldSchema>;
