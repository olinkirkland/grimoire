import { z } from 'zod';
import { bindPathSchema, gameTextSchema, idSchema, payloadValueSchema } from './primitives';

const itemObjectSchema = z.strictObject({
    id: idSchema,
    label: gameTextSchema,
    text: gameTextSchema.optional(),
    /** Picking this item writes these values to other binds (e.g. a background's wises). */
    payload: z.record(bindPathSchema, payloadValueSchema).optional()
});

/** A list item: a plain word (its own id and label) or an object with an id. */
export const listItemSchema = z.union([z.string().min(1), itemObjectSchema]);

export const listSchema = z
    .strictObject({
        label: gameTextSchema.optional(),
        /** Editor-only labels that help find the list; they never count for `tag` prerequisites. */
        tags: z.array(idSchema).optional(),
        items: z.array(listItemSchema).min(1)
    })
    .superRefine((list, ctx) => {
        const seen = new Set<string>();
        list.items.forEach((item, index) => {
            const id = itemId(item);
            if (seen.has(id)) {
                const path = typeof item === 'string' ? ['items', index] : ['items', index, 'id'];
                ctx.addIssue({ code: 'custom', path, message: `Duplicate item id "${id}"` });
            }
            seen.add(id);
        });
    });

export type ListItem = z.infer<typeof listItemSchema>;
export type ListItemObject = z.infer<typeof itemObjectSchema>;
export type List = z.infer<typeof listSchema>;

export function itemId(item: ListItem): string {
    return typeof item === 'string' ? item : item.id;
}

export function itemLabel(item: ListItem): string {
    return typeof item === 'string' ? item : item.label;
}
