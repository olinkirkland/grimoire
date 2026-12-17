import { bindPathSchema, gameTextSchema, idSchema, sourceRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType, RefSite } from './block-type';
import { optionIdSchema, resolveOptionIds, uniqueArray } from './options';

/**
 * Pick `pick` options from `source`. Options may carry a payload that fills other fields.
 * The value is one option id when `pick` is 1, otherwise an array of ids.
 */
export const choiceConfig = z.strictObject({
    type: z.literal('choice'),
    id: idSchema.optional(),
    label: gameTextSchema.optional(),
    /** One source, or several whose options are offered together (Mastered Theorem reads every theorem list). */
    source: z.union([sourceRefSchema, z.array(sourceRefSchema).min(1)]),
    pick: z.int().min(1).default(1),
    /** Show only options whose tags include the value at this bind. */
    filterBy: bindPathSchema.optional(),
    /** Let the player write their own answer instead. */
    allowCustom: z.boolean().optional(),
    bind: bindPathSchema
});

export type ChoiceBlock = z.infer<typeof choiceConfig>;

export const choiceBlock = {
    type: 'choice',
    config: choiceConfig,
    refs: (config) => {
        const binds: RefSite[] = config.filterBy ? [{ key: ['filterBy'], ref: config.filterBy }] : [];
        const sources: RefSite[] = Array.isArray(config.source)
            ? config.source.map((ref, i) => ({ key: ['source', i], ref }))
            : [{ key: ['source'], ref: config.source }];
        return { bind: config.bind, sources, binds };
    },
    value: (config, ctx) => {
        const option = optionIdSchema(resolveOptionIds(config.source, ctx), config.allowCustom);
        return config.pick === 1 ? option : uniqueArray(option, config.pick);
    }
} satisfies BlockType<ChoiceBlock>;
