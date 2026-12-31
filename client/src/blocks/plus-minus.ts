import { bindPathSchema, gameTextSchema, requiredSchema, sourceRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { defaultSource, freshBind } from './default-refs';
import { optionIdSchema, resolveOptionIds, uniqueArray } from './options';

/**
 * "Pick and Reject": pick `plus` options and reject `minus` from one list. `prompt` sits above the options and
 * `example` follows it in muted italics.
 */
export const plusMinusConfig = z.strictObject({
    type: z.literal('plus-minus'),
    prompt: gameTextSchema.optional(),
    example: gameTextSchema.optional(),
    source: sourceRefSchema,
    plus: z.int().min(0),
    minus: z.int().min(0),
    plusLabel: gameTextSchema.optional(),
    minusLabel: gameTextSchema.optional(),
    required: requiredSchema,
    bind: bindPathSchema
});

export type PlusMinusBlock = z.infer<typeof plusMinusConfig>;

export const plusMinusBlock = {
    type: 'plus-minus',
    config: plusMinusConfig,
    defaultBlock: (refs) => ({
        type: 'plus-minus',
        source: defaultSource(refs),
        plus: 2,
        minus: 1,
        bind: freshBind('traits', refs.binds)
    }),
    refs: (config) => ({ bind: config.bind, sources: [{ key: ['source'], ref: config.source }] }),
    value: (config, ctx) => {
        const option = optionIdSchema(resolveOptionIds(config.source, ctx));
        return z
            .strictObject({ plus: uniqueArray(option, config.plus), minus: uniqueArray(option, config.minus) })
            .refine((value) => !value.plus.some((id) => value.minus.includes(id)), {
                error: 'An option cannot be both "plus" and "minus"'
            });
    }
} satisfies BlockType<PlusMinusBlock>;
