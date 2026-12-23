import { z } from 'zod';
import type { BlockType } from './block-type';
import { leafBlockConfigs, leafUnionError, type LeafBlock } from './leaf-blocks';

/**
 * How a frame's panel looks: `none` draws no panel (the blocks inside keep their own), `plain` is the paper card,
 * `glass` a translucent fill with a slight blur.
 */
export const FRAME_STYLES = ['none', 'plain', 'glass'] as const;
export type FrameStyle = (typeof FRAME_STYLES)[number];

/** How a frame lays out its blocks: one under another, or side by side in equal columns. */
export const FRAME_LAYOUTS = ['vertical', 'horizontal'] as const;
export type FrameLayout = (typeof FRAME_LAYOUTS)[number];

/** How deep frames nest: a frame at this level holds no more frames. */
export const MAX_FRAME_DEPTH = 3;

/** A panel around other blocks, which may be frames too (up to `MAX_FRAME_DEPTH` levels). */
export interface FrameBlock {
    type: 'frame';
    style: FrameStyle;
    layout: FrameLayout;
    blocks: FrameChild[];
}

/** A block inside a frame: any block, frames included. */
export type FrameChild = LeafBlock | FrameBlock;

const tooDeep = `Frames nest at most ${MAX_FRAME_DEPTH} levels deep`;

/** A frame's schema around `child`, the schema of the blocks it may hold. */
function frameObject(child: z.ZodType<FrameChild>) {
    return z.strictObject({
        type: z.literal('frame'),
        style: z.enum(FRAME_STYLES).default('none'),
        layout: z.enum(FRAME_LAYOUTS).default('vertical'),
        blocks: z.array(child)
    });
}

/** The deepest frame holds only leaf blocks; each level up may hold the level below it too. */
function buildFrameConfig() {
    let level = frameObject(
        z.discriminatedUnion('type', leafBlockConfigs, { error: leafUnionError(tooDeep) }) as z.ZodType<FrameChild>
    );
    for (let depth = 2; depth <= MAX_FRAME_DEPTH; depth++)
        level = frameObject(
            z.discriminatedUnion('type', [...leafBlockConfigs, level], {
                error: leafUnionError()
            }) as z.ZodType<FrameChild>
        );
    return level;
}

/**
 * A panel around other blocks. Frames have no name (the designer calls them "Frame N" by their place). A frame with
 * a panel (`plain` or `glass`) makes the blocks inside drop their own panel; `none` leaves them as they are.
 */
export const frameConfig = buildFrameConfig();

/** A frame links to nothing itself; the blocks inside it are walked like any other block. */
export const frameBlock = {
    type: 'frame',
    config: frameConfig,
    defaultBlock: () => ({ type: 'frame', style: 'none', layout: 'vertical', blocks: [] }),
    refs: () => ({})
} satisfies BlockType<FrameBlock>;

/** Whether a frame child is a frame. */
export function isFrameChild(block: FrameChild): block is FrameBlock {
    return block.type === 'frame';
}

/** How many levels of frames a stored block holds, itself included: 0 for a block that isn't a frame. */
export function rawFrameHeight(block: unknown): number {
    if (typeof block !== 'object' || block === null || (block as { type?: unknown }).type !== 'frame') return 0;
    const inner = (block as { blocks?: unknown }).blocks;
    return 1 + (Array.isArray(inner) ? Math.max(0, ...inner.map(rawFrameHeight)) : 0);
}
