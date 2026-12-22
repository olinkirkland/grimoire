import { bindPathSchema, gameTextSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { suggestionSchema } from './suggestion';

/** N inputs, fixed or growable up to `max`. */
export const textListConfig = z
    .strictObject({
        type: z.literal('text-list'),
        count: z.int().min(1),
        growable: z.boolean().optional(),
        max: z.int().min(1).optional(),
        placeholders: z.array(gameTextSchema).optional(),
        suggestion: suggestionSchema.optional(),
        bind: bindPathSchema
    })
    .refine((config) => config.max === undefined || config.max >= config.count, {
        path: ['max'],
        error: 'max must be at least count'
    });

export type TextListBlock = z.infer<typeof textListConfig>;

export function textListLimit(config: TextListBlock): number {
    if (!config.growable) return config.count;
    return config.max ?? Number.MAX_SAFE_INTEGER;
}

export const textListBlock = {
    type: 'text-list',
    config: textListConfig,
    refs: (config) => ({ bind: config.bind }),
    value: (config) => z.array(z.string()).max(textListLimit(config))
} satisfies BlockType<TextListBlock>;
