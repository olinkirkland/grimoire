import { bindPathSchema, gameTextSchema, idSchema, listRefSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** Click or roll a word from one or more lists into the field at `target`. Stores nothing itself. */
export const crucibleConfig = z.strictObject({
    type: z.literal('crucible'),
    id: idSchema.optional(),
    label: gameTextSchema.optional(),
    lists: z.array(listRefSchema).min(1),
    target: bindPathSchema
});

export type CrucibleBlock = z.infer<typeof crucibleConfig>;

export const crucibleBlock = {
    type: 'crucible',
    config: crucibleConfig,
    refs: (config) => ({
        lists: config.lists.map((ref, index) => ({ key: ['lists', index], ref })),
        binds: [{ key: ['target'], ref: config.target }]
    })
} satisfies BlockType<CrucibleBlock>;
