import { gameTextSchema, idSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** Instructions, a badge (advice / optional / example) or a growth note. */
export const textConfig = z.strictObject({
    type: z.literal('text'),
    id: idSchema.optional(),
    title: gameTextSchema.optional(),
    body: gameTextSchema,
    variant: z.enum(['plain', 'advice', 'optional', 'example', 'growth']).optional()
});

export type TextBlock = z.infer<typeof textConfig>;

export const textBlock = {
    type: 'text',
    config: textConfig,
    refs: () => ({})
} satisfies BlockType<TextBlock>;
