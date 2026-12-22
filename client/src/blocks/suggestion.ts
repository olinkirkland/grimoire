import { gameTextSchema, idSchema } from '@/schema/primitives';
import type { JsonPathSegment } from '@/utils/json-path';
import { templateListIds } from '@/utils/suggestion';
import { z } from 'zod';

/**
 * A suggestion under a text input (Input Text, Input Text List): words drawn from World Data lists, optionally
 * shaped by templates such as `"{weapon-styles} of {weapon-origins}"`, whose braces name assigned lists.
 */
export const suggestionSchema = z
    .strictObject({
        enabled: z.boolean(),
        /** The prompt shown to players above the buttons. */
        text: gameTextSchema.optional(),
        /** World Data list ids the words come from. */
        lists: z.array(idSchema),
        templates: z.array(z.string().min(1)).optional()
    })
    .superRefine((suggestion, ctx) => {
        if (suggestion.enabled && !suggestion.lists.length)
            ctx.addIssue({ code: 'custom', path: ['lists'], message: 'A suggestion needs at least one list' });
        suggestion.templates?.forEach((template, index) => {
            for (const id of templateListIds(template)) {
                if (suggestion.lists.includes(id)) continue;
                ctx.addIssue({
                    code: 'custom',
                    path: ['templates', index],
                    message: `Template names "{${id}}", which is not one of the suggestion's lists`
                });
            }
        });
    });

export type Suggestion = z.infer<typeof suggestionSchema>;

/** The suggestion's lists that World Data doesn't have, as problems at `path` (the block's path). */
export function suggestionListIssues(
    suggestion: Suggestion | undefined,
    lists: Readonly<Record<string, unknown>>,
    path: JsonPathSegment[]
): { path: JsonPathSegment[]; message: string }[] {
    return (suggestion?.lists ?? [])
        .map((id, index) => ({ id, index }))
        .filter(({ id }) => !(id in lists))
        .map(({ id, index }) => ({
            path: [...path, 'suggestion', 'lists', index],
            message: `Suggestion list "${id}" is not in World Data`
        }));
}
