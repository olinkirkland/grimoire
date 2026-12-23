import { z } from 'zod';
import type { BlockType } from './block-type';
import { frameBlock, type FrameBlock } from './frame';
import { inputType, leafBlockConfigs, leafBlockTypes, type LeafBlock } from './leaf-blocks';

export type { LeafBlock } from './leaf-blocks';

/**
 * Every block type. Adding a type that holds no other blocks means writing its module, listing it in `leafBlockTypes`
 * (`leaf-blocks.ts`), and giving it a player view, a designer form and its translations (`Designer.Blocks.<type>`).
 * `blockSchema` and frames pick it up from the list.
 */
export const blockTypes = [...leafBlockTypes, frameBlock] as const;

const knownTypes = blockTypes.map((blockType) => blockType.type);

export const blockSchema = z.discriminatedUnion('type', [...leafBlockConfigs, frameBlock.config], {
    error: (issue) => {
        if (issue.code !== 'invalid_union') return undefined;
        const type = inputType(issue.input);
        return `Unknown block type ${JSON.stringify(type)}; expected one of: ${knownTypes.join(', ')}`;
    }
});

export type Block = z.infer<typeof blockSchema>;
export type BlockTypeName = Block['type'];

const byType = new Map<string, BlockType<Block>>(
    blockTypes.map((blockType) => [blockType.type, blockType as unknown as BlockType<Block>])
);

export function getBlockType(type: string): BlockType<Block> | undefined {
    return byType.get(type);
}

/** Whether a block is a frame. */
export function isFrame(block: Block): block is FrameBlock {
    return block.type === 'frame';
}

/** The blocks of a list with each frame replaced by the blocks inside it (frames in frames too), in order. */
export function flatBlocks(blocks: readonly Block[]): LeafBlock[] {
    return blocks.flatMap((block) => (isFrame(block) ? flatBlocks(block.blocks) : [block]));
}
