import { blockSchema } from '@/blocks/registry';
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

export const worldSchema = z.strictObject({
    schemaVersion: z.literal(1),
    id: idSchema,
    name: gameTextSchema,
    version: z.string().optional(),
    description: gameTextSchema.optional(),
    tables: z.record(idSchema, tableSchema),
    paths: z.array(pathSchema),
    talents: z.array(talentSchema),
    steps: z.array(stepSchema)
});

export type Step = z.infer<typeof stepSchema>;
export type Path = z.infer<typeof pathSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type Talent = z.infer<typeof talentSchema>;
export type World = z.infer<typeof worldSchema>;
