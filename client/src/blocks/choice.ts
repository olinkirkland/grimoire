import { bindPathSchema, sourceRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType, RefSite } from './block-type';
import { defaultSource, freshBind } from './default-refs';
import { optionIdSchema, resolveOptionIds, uniqueArray } from './options';

/** How the options look: `tiles` in columns (when not set), or a `list` with one option per row. */
export const CHOICE_DESIGNS = ['tiles', 'list'] as const;

/**
 * Pick up to `pick` options from `source`. A picked list item's payload is written to `payloadTarget`, when set.
 * The value is one option id when `pick` is 1, otherwise an array of ids.
 */
export const choiceConfig = z.strictObject({
    type: z.literal('choice'),
    /** One source, or several whose options are offered together (Mastered Theorem reads every theorem list). */
    source: z.union([sourceRefSchema, z.array(sourceRefSchema).min(1)]),
    pick: z.int().min(1).default(1),
    /** Remind the player of the picks they still have to make. */
    required: z.boolean().optional(),
    design: z.enum(CHOICE_DESIGNS).optional(),
    bind: bindPathSchema,
    /** Where a picked item's payload goes (e.g. a background's wises); without it, payloads are ignored. */
    payloadTarget: bindPathSchema.optional()
});

export type ChoiceBlock = z.infer<typeof choiceConfig>;

export const choiceBlock = {
    type: 'choice',
    config: choiceConfig,
    defaultBlock: (refs) => ({
        type: 'choice',
        source: defaultSource(refs),
        pick: 1,
        bind: freshBind('choice', refs.binds)
    }),
    refs: (config) => {
        const sources: RefSite[] = Array.isArray(config.source)
            ? config.source.map((ref, i) => ({ key: ['source', i], ref }))
            : [{ key: ['source'], ref: config.source }];
        return { bind: config.bind, sources };
    },
    value: (config, ctx) => {
        const option = optionIdSchema(resolveOptionIds(config.source, ctx));
        return config.pick === 1 ? option : uniqueArray(option, config.pick);
    }
} satisfies BlockType<ChoiceBlock>;
