import { frameConfig } from '@/blocks/frame';
import { leafBlockSchema } from '@/blocks/leaf-blocks';
import { blockSchema, isFrame, type Block } from '@/blocks/registry';
import type { Step, Talent, World } from '@/schema';
import type { z } from 'zod';
import { ownerBlocks, rawStepBlocks, rawStepId, rawSteps, type BlockOwner } from './designer-draft';
import type { WorldDocument } from './world-library';

/** One block of a draft step as the designer canvas shows it in Edit mode. */
export interface CanvasBlock {
    /** Its place in the step's stored `blocks`, which the properties drawer edits; for a block inside a frame, the frame's. */
    index: number;
    /** For a block inside a frame: its place in the frame's stored `blocks`. */
    inner?: number;
    /** The block as stored. */
    raw: unknown;
    /** Its type when it names one as a string, else null. */
    type: string | null;
    /** The block as the player sees it, or null when the lenient world leaves it out (it has problems). */
    block: Block | null;
    /** For a frame: the blocks stored inside it, paired the same way. */
    children?: CanvasBlock[];
}

function blockType(raw: unknown): string | null {
    if (typeof raw !== 'object' || raw === null) return null;
    const type = (raw as { type?: unknown }).type;
    return typeof type === 'string' ? type : null;
}

/**
 * The lenient world's version of the draft step at `index`, or null when it left the step out. A step is
 * matched by id, and only the first stored step with that id counts (the lenient world keeps the first).
 */
export function loadedStep(document: WorldDocument, world: World, index: number): Step | null {
    const steps = rawSteps(document);
    const id = rawStepId(steps[index]);
    if (id === null || steps.findIndex((step) => rawStepId(step) === id) !== index) return null;
    return world.steps.find((step) => step.id === id) ?? null;
}

/** The lenient world's version of the draft talent at `index` (matched by id, like steps), or null when it left it out. */
export function loadedTalent(document: WorldDocument, world: World, index: number): Talent | null {
    const talents = Array.isArray(document.talents) ? (document.talents as unknown[]) : [];
    const id = rawStepId(talents[index]);
    if (id === null || talents.findIndex((talent) => rawStepId(talent) === id) !== index) return null;
    return world.talents.find((talent) => talent.id === id) ?? null;
}

/** A frame without its blocks, as comparable text: how a stored frame is matched with the one the player sees. */
function frameShell(raw: unknown): string | null {
    if (typeof raw !== 'object' || raw === null) return null;
    const shell = frameConfig.safeParse({ ...raw, blocks: [] });
    return shell.success ? JSON.stringify(shell.data) : null;
}

/**
 * Pairs stored blocks with the blocks the lenient world kept, which come in their stored order: each stored block
 * that passes its check is matched, in order, against the next kept block with the same content (a frame by its
 * own fields, then its blocks the same way); one with no match was left out. `frame` is the frame's place when
 * the blocks are inside one.
 */
function pairBlocks(raws: unknown[], kept: readonly Block[], schema: z.ZodType, frame?: number): CanvasBlock[] {
    let next = 0;
    return raws.map((raw, i) => {
        const type = blockType(raw);
        const place = frame === undefined ? { index: i } : { index: frame, inner: i };
        if (type === 'frame' && frame === undefined) {
            const candidate = kept[next];
            const shell = frameShell(raw);
            const match =
                shell !== null && candidate && isFrame(candidate) && frameShell(candidate) === shell ? candidate : null;
            if (match) next++;
            const children = pairBlocks(rawStepBlocks(raw), match?.blocks ?? [], leafBlockSchema, i);
            return { ...place, raw, type, block: match, children };
        }
        const parsed = schema.safeParse(raw);
        let block: Block | null = null;
        if (parsed.success && next < kept.length && JSON.stringify(kept[next]) === JSON.stringify(parsed.data)) {
            block = kept[next];
            next++;
        }
        return { ...place, raw, type, block };
    });
}

/**
 * Every stored block of a draft step or talent page, paired with what the player would see (see `pairBlocks`).
 * A frame carries the blocks inside it as `children`.
 */
export function canvasBlocks(document: WorldDocument, world: World, owner: BlockOwner): CanvasBlock[] {
    const kept =
        (owner.kind === 'step'
            ? loadedStep(document, world, owner.index)?.blocks
            : loadedTalent(document, world, owner.index)?.blocks) ?? [];
    return pairBlocks(ownerBlocks(document, owner), kept, blockSchema);
}

/** The canvas block at a place: a block of the owner, or (with `inner`) a block inside the frame at `index`. */
export function canvasBlockAt(blocks: readonly CanvasBlock[], index: number, inner?: number): CanvasBlock | null {
    const block = blocks[index] ?? null;
    if (inner === undefined) return block;
    return block?.children?.[inner] ?? null;
}

/** A frame's number on its page ("Frame 2"): how many frames come up to and including the block at `index`. */
export function frameNumber(blocks: readonly CanvasBlock[], index: number): number {
    return blocks.slice(0, index + 1).filter((block) => block.type === 'frame').length;
}
