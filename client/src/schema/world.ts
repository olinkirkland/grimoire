import { blockSchema } from '@/blocks/registry';
import { textConfig } from '@/blocks/text';
import { trackerConfig } from '@/blocks/tracker';
import { z } from 'zod';
import { gameTextSchema, idSchema, pageSchema } from './primitives';
import { tableSchema } from './table';

export const stepSchema = z.strictObject({
    id: idSchema,
    label: gameTextSchema,
    blocks: z.array(blockSchema)
});

export const pathSchema = z.strictObject({
    id: idSchema,
    name: gameTextSchema,
    /** Other names for the path, e.g. "Blademaster, Warrior, Sergeant". */
    also: gameTextSchema.optional(),
    description: gameTextSchema,
    page: pageSchema.optional()
});

export const trackerSchema = trackerConfig;

export const talentSchema = z.strictObject({
    id: idSchema,
    name: gameTextSchema,
    path: idSchema,
    core: z.boolean(),
    page: pageSchema.optional(),
    text: gameTextSchema,
    growth: gameTextSchema.nullable().optional(),
    trackers: z.array(trackerSchema).optional(),
    /** A talent with blocks gets its own page right after the step holding the talent picker. */
    blocks: z.array(blockSchema).optional()
});

/** The sheet's fixed regions. A world only says what goes in each. */
export const SHEET_REGIONS = ['identity', 'stats', 'conditions', 'background', 'path', 'experience', 'notes'] as const;

export const CHOSEN_TALENTS = 'chosen-talents';

/** A bind path, `"chosen-talents"`, or a sheet-only text or tracker block (e.g. Spark). */
export const sheetItemSchema = z.union([z.string().min(1), z.discriminatedUnion('type', [textConfig, trackerConfig])]);

const regionsShape = Object.fromEntries(
    SHEET_REGIONS.map((region) => [region, z.array(sheetItemSchema).optional()])
) as Record<(typeof SHEET_REGIONS)[number], z.ZodOptional<z.ZodArray<typeof sheetItemSchema>>>;

export const sheetSchema = z.strictObject({
    regions: z.strictObject(regionsShape)
});

export const worldSchema = z.strictObject({
    schemaVersion: z.literal(1),
    id: idSchema,
    name: gameTextSchema,
    version: z.string().optional(),
    description: gameTextSchema.optional(),
    tables: z.record(idSchema, tableSchema),
    paths: z.array(pathSchema),
    talents: z.array(talentSchema),
    steps: z.array(stepSchema),
    sheet: sheetSchema
});

export type Step = z.infer<typeof stepSchema>;
export type Path = z.infer<typeof pathSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type Talent = z.infer<typeof talentSchema>;
export type SheetRegion = (typeof SHEET_REGIONS)[number];
export type SheetItem = z.infer<typeof sheetItemSchema>;
export type Sheet = z.infer<typeof sheetSchema>;
export type World = z.infer<typeof worldSchema>;
