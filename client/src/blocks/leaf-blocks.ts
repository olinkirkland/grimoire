import { z } from 'zod';
import { choiceBlock } from './choice';
import { imagePickerBlock } from './image-picker';
import { pathPickerBlock } from './path-picker';
import { plusMinusBlock } from './plus-minus';
import { statsBlock } from './stats';
import { talentPickerBlock } from './talent-picker';
import { textBlock } from './text';
import { textFieldBlock } from './text-field';
import { textListBlock } from './text-list';
import { trackerBlock } from './tracker';

/** Every block type that holds no other blocks: all of them but `frame`. The one list a new type is added to. */
export const leafBlockTypes = [
    textBlock,
    textFieldBlock,
    imagePickerBlock,
    textListBlock,
    choiceBlock,
    plusMinusBlock,
    statsBlock,
    pathPickerBlock,
    talentPickerBlock,
    trackerBlock
] as const;

/** The type the input names, when it is an object. */
export function inputType(input: unknown): unknown {
    return typeof input === 'object' && input !== null ? (input as { type?: unknown }).type : undefined;
}

const leafTypes = leafBlockTypes.map((blockType) => blockType.type);

const [firstConfig, ...otherConfigs] = leafBlockTypes.map((blockType) => blockType.config);

/** The config schemas of the leaf block types, for the unions that hold them (which need at least one). */
export const leafBlockConfigs = [firstConfig, ...otherConfigs] as const;

/**
 * The error of a union of blocks inside a frame: an unknown type names the known ones; with `frameError`, a frame
 * (where frames may not go any deeper) gets that message instead.
 */
export function leafUnionError(frameError?: string) {
    return (issue: { code?: string; input?: unknown }) => {
        if (issue.code !== 'invalid_union') return undefined;
        const type = inputType(issue.input);
        if (type === 'frame' && frameError) return frameError;
        const known = frameError ? leafTypes : [...leafTypes, 'frame'];
        return `Unknown block type ${JSON.stringify(type)}; expected one of: ${known.join(', ')}`;
    };
}

/** A block that holds no other blocks: any block but a frame. */
export const leafBlockSchema = z.discriminatedUnion('type', leafBlockConfigs, { error: leafUnionError() });

export type LeafBlock = z.infer<typeof leafBlockSchema>;
