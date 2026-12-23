import { isHttpsUrl } from '@/utils/ui/images';
import { z } from 'zod';
import { bindPathSchema, dataIdSchema, gameTextSchema } from './primitives';

/**
 * A system's printed character sheet: pages of boxes, filled in from a character's answers and printed in black and
 * white. The sheet only reads answers; nothing on it is stored with a character.
 */

/**
 * Cells along each side of a page. Positions and sizes are fractions of the page (0 to 1) that must land on this
 * grid, so every one is a multiple of 0.005: about 1.1 mm across and 1.4 mm down a portrait Letter page. Fractions
 * let one layout fit both US Letter and A4.
 */
export const SHEET_GRID = 200;

/** A fraction of the page as grid cells. */
export function toCells(fraction: number): number {
    return Math.round(fraction * SHEET_GRID);
}

/** Decimal fractions aren't exact in binary, so a value this close to a grid line is on it. */
const TOLERANCE = 1e-6;

const fractionSchema = z
    .number()
    .min(0)
    .max(1)
    .refine((value) => Math.abs(value * SHEET_GRID - toCells(value)) < TOLERANCE, {
        error: `Use a multiple of ${1 / SHEET_GRID} (a fraction of the page)`
    });

const sizeSchema = fractionSchema.refine((value) => toCells(value) > 0, { error: 'Must be more than 0' });

const textContent = z.strictObject({
    kind: z.literal('text'),
    /** Markup, with `{{bind.path}}` variables. */
    body: gameTextSchema
});

const answerContent = z.strictObject({
    kind: z.literal('answer'),
    /** A block's bind, or one part of its answer (`stats.brawn`), like a text variable. */
    bind: bindPathSchema
});

const writeInContent = z.strictObject({
    kind: z.literal('write-in'),
    /** Ruled lines, spread evenly over the box. Missing or 0: an empty area. */
    lines: z.int().min(0).max(60).optional()
});

const choicesContent = z.strictObject({
    kind: z.literal('choices'),
    /** The bind of a Choice or Pick and Reject block, whose options are listed. */
    bind: bindPathSchema,
    columns: z.int().min(1).max(8).optional()
});

const statsContent = z.strictObject({
    kind: z.literal('stats'),
    /** The bind of a Stats block. */
    bind: bindPathSchema
});

const markRowSchema = z.strictObject({
    label: gameTextSchema.optional(),
    /** Boxes unless it says circles. */
    shape: z.enum(['box', 'circle']).optional(),
    count: z.int().min(1).max(50)
});

const marksContent = z.strictObject({
    kind: z.literal('marks'),
    rows: z.array(markRowSchema).min(1)
});

const talentsContent = z.strictObject({ kind: z.literal('talents') });

const imageContent = z
    .strictObject({
        kind: z.literal('image'),
        /** The bind of an Image Picker block: the character's own image. */
        bind: bindPathSchema.optional(),
        /** A fixed image: a built-in image's id or an `https://` URL. */
        image: z
            .string()
            .refine((value) => isHttpsUrl(value) || dataIdSchema.safeParse(value).success, {
                error: 'Expected a built-in image id or an https:// image URL'
            })
            .optional()
    })
    .refine((content) => (content.bind === undefined) !== (content.image === undefined), {
        error: 'An image needs either "bind" (the character\'s image) or "image" (a fixed one)'
    });

export const sheetContentSchema = z.discriminatedUnion('kind', [
    textContent,
    answerContent,
    writeInContent,
    choicesContent,
    statsContent,
    marksContent,
    talentsContent,
    imageContent
]);

/** `bar`: a border and a solid black title bar. `outlined`: a border. `plain`: no border, only a heading. */
export const SHEET_BOX_STYLES = ['bar', 'outlined', 'plain'] as const;

export const sheetBoxSchema = z
    .strictObject({
        /** The left and top edges, then the width and height, as fractions of the whole page (margins included). */
        x: fractionSchema,
        y: fractionSchema,
        w: sizeSchema,
        h: sizeSchema,
        /** Markup, with `{{bind.path}}` variables ("{{path}}" heads the box with the character's path). */
        title: gameTextSchema.optional(),
        style: z.enum(SHEET_BOX_STYLES),
        /** A light gray background. */
        fill: z.boolean().optional(),
        content: sheetContentSchema
    })
    .superRefine((box, ctx) => {
        // Compared in whole cells, so 0.7 + 0.3 is never a hair more than the page.
        if (toCells(box.x) + toCells(box.w) > SHEET_GRID)
            ctx.addIssue({ code: 'custom', path: ['w'], message: 'The box goes past the right edge of the page' });
        if (toCells(box.y) + toCells(box.h) > SHEET_GRID)
            ctx.addIssue({ code: 'custom', path: ['h'], message: 'The box goes past the bottom edge of the page' });
    });

export const sheetOrientationSchema = z.enum(['portrait', 'landscape']);

/**
 * One full page of paper. A page has no size: the paper is chosen when printing. Half-size pages can later be an
 * optional field here without changing the sheets that exist.
 */
export const sheetPageSchema = z.strictObject({
    orientation: sheetOrientationSchema,
    /** Boxes may overlap; a later one is drawn over an earlier one. */
    boxes: z.array(sheetBoxSchema)
});

export const sheetSchema = z.strictObject({ pages: z.array(sheetPageSchema).min(1) });

export type SheetContent = z.infer<typeof sheetContentSchema>;
export type SheetContentKind = SheetContent['kind'];
/** The content of one kind, e.g. `SheetContentOf<'text'>`. */
export type SheetContentOf<K extends SheetContentKind> = Extract<SheetContent, { kind: K }>;
export type SheetBox = z.infer<typeof sheetBoxSchema>;
export type SheetOrientation = z.infer<typeof sheetOrientationSchema>;
export type SheetPage = z.infer<typeof sheetPageSchema>;
export type Sheet = z.infer<typeof sheetSchema>;
