import { z } from 'zod';
import type { BlockType } from './block-type';
import { choiceBlock } from './choice';
import { crucibleBlock } from './crucible';
import { frameBlock, type FrameBlock } from './frame';
import { inputType, leafBlockTypes, type LeafBlock } from './leaf-blocks';
import { plusMinusBlock } from './plus-minus';
import { statsBlock } from './stats';
import { talentPickerBlock } from './talent-picker';
import { textBlock } from './text';
import { textFieldBlock } from './text-field';
import { textListBlock } from './text-list';
import { trackerBlock } from './tracker';

export type { LeafBlock } from './leaf-blocks';

/**
 * Every block type. Adding a type means writing its module and listing it here and in `blockSchema` (and, unless it
 * holds other blocks, in `leaf-blocks.ts`, so frames can hold it).
 */
export const blockTypes = [...leafBlockTypes, frameBlock] as const;

const knownTypes = blockTypes.map((blockType) => blockType.type);

export const blockSchema = z.discriminatedUnion(
    'type',
    [
        textBlock.config,
        textFieldBlock.config,
        textListBlock.config,
        choiceBlock.config,
        plusMinusBlock.config,
        crucibleBlock.config,
        statsBlock.config,
        talentPickerBlock.config,
        trackerBlock.config,
        frameBlock.config
    ],
    {
        error: (issue) => {
            if (issue.code !== 'invalid_union') return undefined;
            const type = inputType(issue.input);
            return `Unknown block type ${JSON.stringify(type)}; expected one of: ${knownTypes.join(', ')}`;
        }
    }
);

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

/** The blocks of a list with each frame replaced by the blocks inside it, in order. */
export function flatBlocks(blocks: readonly Block[]): LeafBlock[] {
    return blocks.flatMap((block) => (isFrame(block) ? block.blocks : [block]));
}
