import type { DraftRefs } from '@/blocks/default-refs';
import { getBlockType, type Block, type BlockTypeName } from '@/blocks/registry';

/** The block the palette adds for a type (see `BlockType.defaultBlock`). */
export function defaultBlock(type: BlockTypeName, refs: DraftRefs): Block {
    const blockType = getBlockType(type);
    if (!blockType) throw new Error(`Unknown block type "${type}"`);
    return blockType.defaultBlock(refs);
}
