import { bindPathSchema, gameTextSchema, requiredSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';
import { suggestionSchema } from './suggestion';

/** One labeled input. */
export const textFieldConfig = z.strictObject({
    type: z.literal('text-field'),
    label: gameTextSchema,
    placeholder: gameTextSchema.optional(),
    suggestion: suggestionSchema.optional(),
    required: requiredSchema,
    bind: bindPathSchema
});

export type TextFieldBlock = z.infer<typeof textFieldConfig>;

export const textFieldBlock = {
    type: 'text-field',
    config: textFieldConfig,
    defaultBlock: (refs) => ({ type: 'text-field', label: 'Name', bind: freshBind('name', refs.binds) }),
    refs: (config) => ({ bind: config.bind }),
    value: () => z.string()
} satisfies BlockType<TextFieldBlock>;
