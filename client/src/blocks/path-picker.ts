import { bindPathSchema, requiredSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';
import { optionIdSchema } from './options';

/** All the world's paths, to pick one from. The value is a path id. */
export const pathPickerConfig = z.strictObject({
    type: z.literal('path-picker'),
    required: requiredSchema,
    bind: bindPathSchema
});

export type PathPickerBlock = z.infer<typeof pathPickerConfig>;

export const pathPickerBlock = {
    type: 'path-picker',
    config: pathPickerConfig,
    defaultBlock: (refs) => ({ type: 'path-picker', bind: freshBind('path', refs.binds) }),
    refs: (config) => ({ bind: config.bind }),
    value: (_config, ctx) => optionIdSchema(ctx.world.paths.map((path) => path.id))
} satisfies BlockType<PathPickerBlock>;
