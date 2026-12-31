import { bindPathSchema, gameTextSchema, requiredSchema } from '@/schema/primitives';
import type { SuggestionSource } from '@/utils/character/suggestion';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';
import { textListSuggestionSchema } from './suggestion';

/** N inputs, fixed or growable up to `max`. */
export const textListConfig = z
    .strictObject({
        type: z.literal('text-list'),
        count: z.int().min(1),
        growable: z.boolean().optional(),
        max: z.int().min(1).optional(),
        placeholders: z.array(gameTextSchema).optional(),
        suggestion: textListSuggestionSchema.optional(),
        required: requiredSchema,
        bind: bindPathSchema
    })
    .superRefine((config, ctx) => {
        if (config.max !== undefined && config.max < config.count)
            ctx.addIssue({ code: 'custom', path: ['max'], message: 'max must be at least count' });
        const suggestion = config.suggestion;
        if (!suggestion?.enabled || suggestion.mode !== 'per-entry') return;
        if (config.growable)
            ctx.addIssue({
                code: 'custom',
                path: ['suggestion', 'mode'],
                message: 'A list players can add entries to needs the same suggestion for every entry'
            });
        if ((suggestion.entries ?? []).length !== config.count)
            ctx.addIssue({
                code: 'custom',
                path: ['suggestion', 'entries'],
                message: `A different suggestion per entry needs one per entry (${config.count})`
            });
    });

export type TextListBlock = z.infer<typeof textListConfig>;

export function textListLimit(config: TextListBlock): number {
    if (!config.growable) return config.count;
    return config.max ?? Number.MAX_SAFE_INTEGER;
}

/** What entry `index`'s buttons draw from: the shared suggestion, or (per entry) that entry's own; none when off. */
export function entrySuggestion(config: TextListBlock, index: number): SuggestionSource | undefined {
    const suggestion = config.suggestion;
    if (!suggestion?.enabled) return undefined;
    if (suggestion.mode !== 'per-entry') return suggestion;
    return suggestion.entries?.[index];
}

/** Entry `index`'s placeholder: its own suggestion's prompt (per entry), else the block's placeholder. */
export function entryPlaceholder(config: TextListBlock, index: number): string | undefined {
    const suggestion = config.suggestion;
    const prompt =
        suggestion?.enabled && suggestion.mode === 'per-entry' ? suggestion.entries?.[index]?.text : undefined;
    return prompt || config.placeholders?.[index];
}

export const textListBlock = {
    type: 'text-list',
    config: textListConfig,
    defaultBlock: (refs) => ({ type: 'text-list', count: 3, bind: freshBind('list', refs.binds) }),
    refs: (config) => ({ bind: config.bind }),
    value: (config) => z.array(z.string()).max(textListLimit(config))
} satisfies BlockType<TextListBlock>;
