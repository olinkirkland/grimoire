import { isFrame, type Block } from '@/blocks/registry';
import type { JsonPathSegment } from '@/utils/json-path';
import type { World } from './world';

export interface BlockSite {
    block: Block;
    path: JsonPathSegment[];
}

/** The blocks of one list and, right after each frame, the blocks inside it. */
function* walkList(blocks: readonly Block[], path: JsonPathSegment[]): Generator<BlockSite> {
    for (const [b, block] of blocks.entries()) {
        yield { block, path: [...path, b] };
        if (isFrame(block))
            for (const [i, inner] of block.blocks.entries()) yield { block: inner, path: [...path, b, 'blocks', i] };
    }
}

/** Every block in a world: step blocks, talent blocks (frames and the blocks inside them) and talent trackers. */
export function* walkBlocks(world: World): Generator<BlockSite> {
    for (const [s, step] of world.steps.entries()) yield* walkList(step.blocks, ['steps', s, 'blocks']);
    for (const [t, talent] of world.talents.entries()) {
        yield* walkList(talent.blocks ?? [], ['talents', t, 'blocks']);
        for (const [k, tracker] of (talent.trackers ?? []).entries())
            yield { block: tracker, path: ['talents', t, 'trackers', k] };
    }
}

/** Binds to the block that writes them. The first block wins if a bind is repeated. */
export function indexBinds(world: World): Map<string, BlockSite> {
    const binds = new Map<string, BlockSite>();
    for (const site of walkBlocks(world)) {
        const bind = 'bind' in site.block ? site.block.bind : undefined;
        if (bind && !binds.has(bind)) binds.set(bind, site);
    }
    return binds;
}
