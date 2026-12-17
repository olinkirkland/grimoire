import { z } from 'zod';
import type { BlockType } from './block-type';
import { choiceBlock } from './choice';
import { crucibleBlock } from './crucible';
import { plusMinusBlock } from './plus-minus';
import { statsBlock } from './stats';
import { talentPickerBlock } from './talent-picker';
import { textBlock } from './text';
import { textFieldBlock } from './text-field';
import { textListBlock } from './text-list';
import { trackerBlock } from './tracker';

/** Every block type. Adding a type means writing its module and listing it here and in `blockSchema`. */
export const blockTypes = [
    textBlock,
    textFieldBlock,
    textListBlock,
    choiceBlock,
    plusMinusBlock,
    crucibleBlock,
    statsBlock,
    talentPickerBlock,
    trackerBlock
] as const;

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
        trackerBlock.config
    ],
    {
        error: (issue) => {
            if (issue.code !== 'invalid_union') return undefined;
            const input: unknown = issue.input;
            const type = typeof input === 'object' && input !== null ? (input as { type?: unknown }).type : undefined;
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
