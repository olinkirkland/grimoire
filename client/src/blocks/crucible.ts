import { bindPathSchema, gameTextSchema, idSchema, tableRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** Click or roll a word from one or more tables into the field at `target`. Stores nothing itself. */
export const crucibleConfig = z.strictObject({
    type: z.literal('crucible'),
    id: idSchema.optional(),
    label: gameTextSchema.optional(),
    tables: z.array(tableRefSchema).min(1),
    target: bindPathSchema
});

export type CrucibleBlock = z.infer<typeof crucibleConfig>;

export const crucibleBlock = {
    type: 'crucible',
    config: crucibleConfig,
    refs: (config) => ({
        tables: config.tables.map((ref, index) => ({ key: ['tables', index], ref })),
        binds: [{ key: ['target'], ref: config.target }]
    })
} satisfies BlockType<CrucibleBlock>;
