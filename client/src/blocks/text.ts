import { gameTextSchema, idSchema, pageSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** Instructions, a badge (advice / optional / example), a growth note or a page reference. */
export const textConfig = z.strictObject({
    type: z.literal('text'),
    id: idSchema.optional(),
    title: gameTextSchema.optional(),
    body: gameTextSchema,
    variant: z.enum(['plain', 'advice', 'optional', 'example', 'growth']).optional(),
    page: pageSchema.optional()
});

export type TextBlock = z.infer<typeof textConfig>;

export const textBlock = {
    type: 'text',
    config: textConfig,
    refs: () => ({})
} satisfies BlockType<TextBlock>;
