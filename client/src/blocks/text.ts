import { gameTextSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/** The color families a text block's badge can take; `surface` is the default. */
export const BADGE_COLORS = ['primary', 'secondary', 'surface'] as const;
export type BadgeColor = (typeof BADGE_COLORS)[number];

/** Instructions, advice, an example or a growth note, with an optional badge ("Guide") in one of the colors. */
export const textConfig = z.strictObject({
    type: z.literal('text'),
    body: gameTextSchema,
    /** The ribbon's text, game text the designer types. Missing or empty: no ribbon. */
    badge: z.string().optional(),
    badgeColor: z.enum(BADGE_COLORS).optional()
});

export type TextBlock = z.infer<typeof textConfig>;

export const textBlock = {
    type: 'text',
    config: textConfig,
    defaultBlock: () => ({ type: 'text', badge: 'Guide', body: 'Tell the player what to do here.' }),
    refs: () => ({})
} satisfies BlockType<TextBlock>;
