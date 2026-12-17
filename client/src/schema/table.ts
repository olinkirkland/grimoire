import { z } from 'zod';
import { bindPathSchema, gameTextSchema, idSchema, payloadValueSchema } from './primitives';

const entryObjectSchema = z.strictObject({
    id: idSchema,
    label: gameTextSchema,
    text: gameTextSchema.optional(),
    /** Values a `filterBy` can match. An entry without tags always shows. */
    tags: z.array(z.string().min(1)).optional(),
    /** Picking this entry writes these values to other binds (e.g. a background's wises). */
    payload: z.record(bindPathSchema, payloadValueSchema).optional()
});

/** A table entry: a plain word (its own id and label) or an object with an id. */
export const tableEntrySchema = z.union([z.string().min(1), entryObjectSchema]);

export const tableSchema = z
    .strictObject({
        label: gameTextSchema.optional(),
        entries: z.array(tableEntrySchema).min(1)
    })
    .superRefine((table, ctx) => {
        const seen = new Set<string>();
        table.entries.forEach((entry, index) => {
            const id = entryId(entry);
            if (seen.has(id)) {
                const path = typeof entry === 'string' ? ['entries', index] : ['entries', index, 'id'];
                ctx.addIssue({ code: 'custom', path, message: `Duplicate entry id "${id}"` });
            }
            seen.add(id);
        });
    });

export type TableEntry = z.infer<typeof tableEntrySchema>;
export type TableEntryObject = z.infer<typeof entryObjectSchema>;
export type Table = z.infer<typeof tableSchema>;

export function entryId(entry: TableEntry): string {
    return typeof entry === 'string' ? entry : entry.id;
}

export function entryLabel(entry: TableEntry): string {
    return typeof entry === 'string' ? entry : entry.label;
}
