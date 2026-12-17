import { bindPathSchema, gameTextSchema, idSchema, sourceRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { optionIdSchema, resolveOptionIds, uniqueArray } from './options';

/** Pick `plus` options "you are" and `minus` "you aren't" from one list. */
export const plusMinusConfig = z.strictObject({
    type: z.literal('plus-minus'),
    id: idSchema.optional(),
    label: gameTextSchema.optional(),
    source: sourceRefSchema,
    plus: z.int().min(0),
    minus: z.int().min(0),
    plusLabel: gameTextSchema.optional(),
    minusLabel: gameTextSchema.optional(),
    bind: bindPathSchema
});

export type PlusMinusBlock = z.infer<typeof plusMinusConfig>;

export const plusMinusBlock = {
    type: 'plus-minus',
    config: plusMinusConfig,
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
