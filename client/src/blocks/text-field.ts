import { bindPathSchema, gameTextSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** One labelled input. */
export const textFieldConfig = z.strictObject({
    type: z.literal('text-field'),
    label: gameTextSchema,
    placeholder: gameTextSchema.optional(),
    bind: bindPathSchema
});

export type TextFieldBlock = z.infer<typeof textFieldConfig>;

export const textFieldBlock = {
    type: 'text-field',
    config: textFieldConfig,
    refs: (config) => ({ bind: config.bind }),
    value: () => z.string()
} satisfies BlockType<TextFieldBlock>;
