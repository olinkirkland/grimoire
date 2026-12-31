import type { ValueContext } from '@/blocks/block-type';
import { getBlockType, isFrame, type Block } from '@/blocks/registry';
import type { JsonPathSegment } from '@/utils/json-path';
import { z } from 'zod';
import type { World } from './world';

export interface BlockSite {
    block: Block;
    path: JsonPathSegment[];
    /** A Text Input writes this Choice block's bind too, so the answer may be any text. */
    typed?: boolean;
}

/** The blocks of one list and, right after each frame, the blocks inside it (frames in frames too). */
function* walkList(blocks: readonly Block[], path: JsonPathSegment[]): Generator<BlockSite> {
    for (const [b, block] of blocks.entries()) {
        yield { block, path: [...path, b] };
        if (isFrame(block)) yield* walkList(block.blocks, [...path, b, 'blocks']);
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

/** Whether two blocks may write the same bind: a one-pick Choice block and a Text Input for an answer of one's own. */
export function canShareBind(a: Block, b: Block): boolean {
    const [choice, text] = a.type === 'choice' ? [a, b] : [b, a];
    return choice.type === 'choice' && choice.pick === 1 && text.type === 'text-field';
}

/** Schema for the answer at a site's bind, or undefined for a block that stores nothing. */
export function answerSchema({ block, typed }: BlockSite, context: ValueContext): z.ZodType | undefined {
    return typed ? z.string() : getBlockType(block.type)?.value?.(block, context);
}

/**
 * Binds to the block that writes them. The first block wins if a bind is repeated, but a Choice block wins over the
 * Text Input that shares its bind, since only the Choice knows the options' names.
 */
export function indexBinds(world: World): Map<string, BlockSite> {
    const binds = new Map<string, BlockSite>();
    for (const site of walkBlocks(world)) {
        const bind = 'bind' in site.block ? site.block.bind : undefined;
        if (!bind) continue;
        const first = binds.get(bind);
        if (!first) binds.set(bind, site);
        else if (canShareBind(first.block, site.block))
            binds.set(bind, { ...(first.block.type === 'choice' ? first : site), typed: true });
    }
    return binds;
}
