import { bindPathSchema, gameTextSchema, idSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { optionIdSchema, uniqueArray } from './options';

const pickSchema = z.strictObject({
    count: z.int().min(1),
    /** own-path: non-core talents of your path; other-paths: non-core talents of other paths. */
    scopes: z.array(z.enum(['own-path', 'other-paths', 'any'])).min(1)
});

/**
 * The core talent of the path at `pathFrom` is given automatically; then the player makes `picks`.
 * The value is the list of talent ids, core included.
 */
export const talentPickerConfig = z.strictObject({
    type: z.literal('talent-picker'),
    id: idSchema.optional(),
    label: gameTextSchema.optional(),
    pathFrom: bindPathSchema,
    picks: z.array(pickSchema),
    bind: bindPathSchema
});

export type TalentPickerBlock = z.infer<typeof talentPickerConfig>;

export const talentPickerBlock = {
    type: 'talent-picker',
    config: talentPickerConfig,
    refs: (config) => ({ bind: config.bind, binds: [{ key: ['pathFrom'], ref: config.pathFrom }] }),
    value: (config, ctx) => {
        const ids = ctx.world.talents.map((talent) => talent.id);
        const max = 1 + config.picks.reduce((sum, pick) => sum + pick.count, 0);
        return uniqueArray(optionIdSchema(ids), max);
    }
} satisfies BlockType<TalentPickerBlock>;
