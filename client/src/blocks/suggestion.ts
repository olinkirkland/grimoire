import { dataIdSchema, gameTextSchema } from '@/schema/primitives';
import type { JsonPathSegment } from '@/utils/json-path';
import { templateListIds } from '@/utils/suggestion';
import { z } from 'zod';

const sourceShape = {
    /** The prompt shown to players: above the buttons, or (per entry) as that entry's placeholder. */
    text: gameTextSchema.optional(),
    /** World Data list ids the words come from. */
    lists: z.array(dataIdSchema),
    templates: z.array(z.string().min(1)).optional()
};

interface SourceFields {
    lists: string[];
    templates?: string[];
}

/** Each template may only name lists the suggestion has. */
function checkTemplates(source: SourceFields, ctx: z.RefinementCtx, path: JsonPathSegment[] = []) {
    source.templates?.forEach((template, index) => {
        for (const id of templateListIds(template)) {
            if (source.lists.includes(id)) continue;
            ctx.addIssue({
                code: 'custom',
                path: [...path, 'templates', index],
                message: `Template names "{${id}}", which is not one of the suggestion's lists`
            });
        }
    });
}

function requireLists(source: SourceFields, ctx: z.RefinementCtx) {
    if (!source.lists.length)
        ctx.addIssue({ code: 'custom', path: ['lists'], message: 'A suggestion needs at least one list' });
}

/**
 * A suggestion under a text input (Input Text, Input Text List): words drawn from World Data lists, optionally
 * shaped by templates such as `"{weapon-styles} of {weapon-origins}"`, whose braces name assigned lists.
 */
export const suggestionSchema = z
    .strictObject({ enabled: z.boolean(), ...sourceShape })
    .superRefine((suggestion, ctx) => {
        if (suggestion.enabled) requireLists(suggestion, ctx);
        checkTemplates(suggestion, ctx);
    });

export type Suggestion = z.infer<typeof suggestionSchema>;

/** One entry's own suggestion in a "Different per entry" list: its prompt (the placeholder), lists and templates. */
export const suggestionEntrySchema = z
    .strictObject(sourceShape)
    .superRefine((entry, ctx) => checkTemplates(entry, ctx));

export type SuggestionEntry = z.infer<typeof suggestionEntrySchema>;

export const SUGGESTION_MODES = ['same', 'per-entry'] as const;
export type SuggestionMode = (typeof SUGGESTION_MODES)[number];

/**
 * An Input Text List's suggestion. "same" (the default): the top-level lists and templates serve every entry.
 * "per-entry": `entries[i]` serves entry i, one per fixed entry; the top-level prompt stays above the list. An entry
 * with no lists only lends its prompt, as the entry's placeholder.
 * Each mode's fields are kept while the other is chosen, so switching back loses nothing.
 */
export const textListSuggestionSchema = z
    .strictObject({
        enabled: z.boolean(),
        mode: z.enum(SUGGESTION_MODES).optional(),
        ...sourceShape,
        entries: z.array(suggestionEntrySchema).optional()
    })
    .superRefine((suggestion, ctx) => {
        checkTemplates(suggestion, ctx);
        if (suggestion.enabled && suggestion.mode !== 'per-entry') requireLists(suggestion, ctx);
    });

export type TextListSuggestion = z.infer<typeof textListSuggestionSchema>;

/** The suggestion's lists that World Data doesn't have, as problems at `path` (the block's path). */
export function suggestionListIssues(
    suggestion: Suggestion | TextListSuggestion | undefined,
    lists: Readonly<Record<string, unknown>>,
    path: JsonPathSegment[]
): { path: JsonPathSegment[]; message: string }[] {
    const missing = (ids: readonly string[], at: JsonPathSegment[]) =>
        ids
            .map((id, index) => ({ id, index }))
            .filter(({ id }) => !(id in lists))
            .map(({ id, index }) => ({
                path: [...at, 'lists', index],
                message: `Suggestion list "${id}" is not in World Data`
            }));
    if (!suggestion) return [];
    const base = [...path, 'suggestion'];
    const entries = 'entries' in suggestion ? (suggestion.entries ?? []) : [];
    return [
        ...missing(suggestion.lists, base),
        ...entries.flatMap((entry, index) => missing(entry.lists, [...base, 'entries', index]))
    ];
}
