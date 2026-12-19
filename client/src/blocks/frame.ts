import { idSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { leafBlockSchema } from './leaf-blocks';

/** How a frame's panel looks: `plain` is the paper card, `glass` a translucent fill with a slight blur. */
export const FRAME_STYLES = ['plain', 'glass'] as const;
export type FrameStyle = (typeof FRAME_STYLES)[number];

/**
 * A panel around other blocks, which drop their own panel inside it. Frames have no name (the designer calls them
 * "Frame N" by their place) and are one level deep: a frame can't hold another frame.
 */
export const frameConfig = z.strictObject({
    type: z.literal('frame'),
    id: idSchema.optional(),
    style: z.enum(FRAME_STYLES),
    blocks: z.array(leafBlockSchema)
});

export type FrameBlock = z.infer<typeof frameConfig>;

/** A frame links to nothing itself; the blocks inside it are walked like any other block. */
export const frameBlock = {
    type: 'frame',
    config: frameConfig,
    refs: () => ({})
} satisfies BlockType<FrameBlock>;
