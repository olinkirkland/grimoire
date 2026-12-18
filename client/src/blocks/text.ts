import { gameTextSchema, idSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** The colour families a text block's badge can take; `surface` is the default. */
export const BADGE_COLORS = ['primary', 'secondary', 'surface'] as const;
export type BadgeColor = (typeof BADGE_COLORS)[number];

/** Instructions, advice, an example or a growth note, with an optional badge ("Guide") in one of the colours. */
export const textConfig = z.strictObject({
    type: z.literal('text'),
    id: idSchema.optional(),
    body: gameTextSchema,
    /** The ribbon's text, game text the designer types. Missing or empty: no ribbon. */
    badge: z.string().optional(),
    badgeColor: z.enum(BADGE_COLORS).optional()
});

export type TextBlock = z.infer<typeof textConfig>;

export const textBlock = {
    type: 'text',
    config: textConfig,
    refs: () => ({})
} satisfies BlockType<TextBlock>;
