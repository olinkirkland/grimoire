import type { Block } from '@/blocks/registry';
import type { JsonPathSegment } from '@/utils/json-path';
import type { World } from './world';

export interface BlockSite {
    block: Block;
    path: JsonPathSegment[];
}

/** Every block in a world: step blocks, talent blocks, talent trackers and sheet-only blocks. */
export function* walkBlocks(world: World): Generator<BlockSite> {
    for (const [s, step] of world.steps.entries()) {
        for (const [b, block] of step.blocks.entries()) yield { block, path: ['steps', s, 'blocks', b] };
    }
    for (const [t, talent] of world.talents.entries()) {
        for (const [b, block] of (talent.blocks ?? []).entries()) yield { block, path: ['talents', t, 'blocks', b] };
        for (const [k, tracker] of (talent.trackers ?? []).entries())
            yield { block: tracker, path: ['talents', t, 'trackers', k] };
    }
    for (const [region, items] of Object.entries(world.sheet.regions)) {
        for (const [i, item] of (items ?? []).entries()) {
            if (typeof item !== 'string') yield { block: item, path: ['sheet', 'regions', region, i] };
        }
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
