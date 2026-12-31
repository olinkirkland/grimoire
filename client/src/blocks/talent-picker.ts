import { bindPathSchema, requiredSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';
import { optionIdSchema, uniqueArray } from './options';

/**
 * How the world's talent list works:
 * - `path-only`: only non-core talents of your path (their prerequisites still apply);
 * - `open`: any non-core talent, prerequisites ignored;
 * - `open-with-prerequisites`: any non-core talent whose prerequisites hold.
 */
export const talentModeSchema = z.enum(['path-only', 'open-with-prerequisites', 'open']);

export type TalentMode = z.infer<typeof talentModeSchema>;

/**
 * The core talent of the path at `pathFrom` is given automatically; then the player picks `picks`
 * more talents. The value is the list of talent ids, core included.
 */
export const talentPickerConfig = z.strictObject({
    type: z.literal('talent-picker'),
    pathFrom: bindPathSchema,
    mode: talentModeSchema,
    picks: z.int().min(0),
    required: requiredSchema,
    bind: bindPathSchema
});

export type TalentPickerBlock = z.infer<typeof talentPickerConfig>;

export const talentPickerBlock = {
    type: 'talent-picker',
    config: talentPickerConfig,
    defaultBlock: (refs) => ({
        type: 'talent-picker',
        pathFrom: refs.binds.includes('path') ? 'path' : (refs.binds[0] ?? 'path'),
        mode: 'path-only',
        picks: 2,
        bind: freshBind('talents', refs.binds)
    }),
    refs: (config) => ({ bind: config.bind, binds: [{ key: ['pathFrom'], ref: config.pathFrom }] }),
    value: (config, ctx) => {
        const ids = ctx.world.talents.map((talent) => talent.id);
        return uniqueArray(optionIdSchema(ids), 1 + config.picks);
    }
} satisfies BlockType<TalentPickerBlock>;
