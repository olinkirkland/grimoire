import { z } from 'zod';
import { choiceBlock } from './choice';
import { crucibleBlock } from './crucible';
import { plusMinusBlock } from './plus-minus';
import { statsBlock } from './stats';
import { talentPickerBlock } from './talent-picker';
import { textBlock } from './text';
import { textFieldBlock } from './text-field';
import { textListBlock } from './text-list';
import { trackerBlock } from './tracker';

/** Every block type a frame can hold: all of them but `frame` itself (frames are one level deep). */
export const leafBlockTypes = [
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

/** The type the input names, when it is an object. */
export function inputType(input: unknown): unknown {
    return typeof input === 'object' && input !== null ? (input as { type?: unknown }).type : undefined;
}

const leafTypes = leafBlockTypes.map((blockType) => blockType.type);

/** A block inside a frame: any block but another frame. */
export const leafBlockSchema = z.discriminatedUnion(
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
            const type = inputType(issue.input);
            if (type === 'frame') return "A frame can't hold another frame";
            return `Unknown block type ${JSON.stringify(type)}; expected one of: ${leafTypes.join(', ')}`;
        }
    }
);

export type LeafBlock = z.infer<typeof leafBlockSchema>;
