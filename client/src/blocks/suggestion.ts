import { dataIdSchema, gameTextSchema } from '@/schema/primitives';
import type { JsonPathSegment } from '@/utils/json-path';
import { templateListIds } from '@/utils/character/suggestion';
import { z } from 'zod';

const sourceShape = {
    /** The prompt shown to players: at the top of the Suggestion dialog, or (per entry) as that entry's placeholder. */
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
 * An Input Text's List Suggestion: words drawn from World Data lists, optionally shaped by templates such as
 * `"{weapon.styles} of {weapon.origins}"`, whose braces name assigned lists.
 */
export const listSuggestionSchema = z
    .strictObject({ type: z.literal('list'), ...sourceShape })
    .superRefine((suggestion, ctx) => {
        requireLists(suggestion, ctx);
        checkTemplates(suggestion, ctx);
    });

export type ListSuggestion = z.infer<typeof listSuggestionSchema>;

/**
 * An Input Text's Markov Suggestion (a name generator): players tick some of `lists` (the designer's `ticked` start
 * ticked), then Generate a new name from a Markov chain over the ticked lists' item names, or Roll one of them.
 * `badge` is the ribbon and `text` the instructions (markup); either falls back to the app's default when unset.
 */
export const markovSuggestionSchema = z
    .strictObject({
        type: z.literal('markov'),
        badge: gameTextSchema.optional(),
        text: gameTextSchema.optional(),
        lists: z.array(dataIdSchema),
        ticked: z.array(dataIdSchema).optional()
    })
    .superRefine((suggestion, ctx) => {
        requireLists(suggestion, ctx);
        suggestion.ticked?.forEach((id, index) => {
            if (!suggestion.lists.includes(id))
                ctx.addIssue({
                    code: 'custom',
                    path: ['ticked', index],
                    message: `Ticked list "${id}" is not one of the suggestion's lists`
                });
        });
    });

export type MarkovSuggestion = z.infer<typeof markovSuggestionSchema>;

/** An Input Text's suggestion: one type at a time (no suggestion is no `suggestion` key). */
export const suggestionSchema = z.discriminatedUnion('type', [listSuggestionSchema, markovSuggestionSchema]);

export type Suggestion = z.infer<typeof suggestionSchema>;
export const SUGGESTION_TYPES = ['list', 'markov'] as const;
export type SuggestionType = (typeof SUGGESTION_TYPES)[number];

/** One entry's own suggestion in a "Different per entry" list: its prompt (the placeholder), lists and templates. */
export const suggestionEntrySchema = z
    .strictObject(sourceShape)
    .superRefine((entry, ctx) => checkTemplates(entry, ctx));

export type SuggestionEntry = z.infer<typeof suggestionEntrySchema>;

export const SUGGESTION_MODES = ['same', 'per-entry'] as const;
export type SuggestionMode = (typeof SUGGESTION_MODES)[number];

/**
 * An Input Text List's suggestion. "same" (the default): the top-level lists and templates serve every entry.
 * "per-entry": `entries[i]` serves entry i, one per fixed entry; the top-level prompt opens every entry's dialog. An entry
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
            .filter(({ id }) => !Object.prototype.hasOwnProperty.call(lists, id))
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
