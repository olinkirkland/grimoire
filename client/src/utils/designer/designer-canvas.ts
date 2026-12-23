import { frameConfig, MAX_FRAME_DEPTH } from '@/blocks/frame';
import { leafBlockSchema } from '@/blocks/leaf-blocks';
import { blockSchema, isFrame, type Block } from '@/blocks/registry';
import type { Step, Talent, World } from '@/schema';
import { ownerBlocks, rawStepBlocks, rawStepId, rawSteps, type BlockOwner } from './designer-draft';
import type { WorldDocument } from '@/utils/world/world-library';

/** One block of a draft step as the designer canvas shows it in Edit mode. */
export interface CanvasBlock {
    /** Its place (see `BlockPlace`): its index in the step's stored `blocks`, then in each frame down to it. */
    path: number[];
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

/** Keys the lenient loader may trim from a block it keeps (see `lenient-trim.ts`): it is still the same block. */
const TRIMMABLE = ['payloadTarget', 'suggestion', 'source'] as const;

function withoutTrimmable(block: unknown): string {
    const rest: Record<string, unknown> = { ...(block as Record<string, unknown>) };
    for (const key of TRIMMABLE) delete rest[key];
    return JSON.stringify(rest);
}

function sources(block: unknown): string[] {
    const source = (block as { source?: unknown }).source;
    return typeof source === 'string' ? [source] : Array.isArray(source) ? source.map(String) : [];
}

/**
 * Whether `kept` is the lenient world's version of the stored block `parsed`: the same, or the same with a broken
 * `payloadTarget` dropped, a broken suggestion dropped or cleared, or some of several sources dropped.
 */
function isKeptVersion(kept: Block, parsed: unknown): boolean {
    if (JSON.stringify(kept) === JSON.stringify(parsed)) return true;
    if (withoutTrimmable(kept) !== withoutTrimmable(parsed)) return false;
    const own = parsed as Record<string, unknown>;
    const trimmed = kept as Record<string, unknown>;
    if ('payloadTarget' in trimmed && trimmed.payloadTarget !== own.payloadTarget) return false;
    // A suggestion may come back whole, cleared or with some entries cleared; the rest of the block decides.
    if ('suggestion' in trimmed && !('suggestion' in own)) return false;
    const stored = sources(parsed);
    const left = sources(kept);
    return left.length === stored.length
        ? JSON.stringify(trimmed.source) === JSON.stringify(own.source)
        : left.length > 0 && left.every((ref) => stored.includes(ref));
}

/**
 * Pairs stored blocks with the blocks the lenient world kept, which come in their stored order: each stored block
 * that passes its check is matched, in order, against the next kept block with the same content, give or take the
 * parts the loader trims (a frame by its own fields, then its blocks the same way, frames in frames too); one with no
 * match was left out. `list` is the place of the list (`[]` for the owner's own blocks).
 */
function pairBlocks(raws: unknown[], kept: readonly Block[], list: number[] = []): CanvasBlock[] {
    let next = 0;
    return raws.map((raw, i) => {
        const type = blockType(raw);
        const path = [...list, i];
        if (type === 'frame') {
            const candidate = kept[next];
            const shell = path.length <= MAX_FRAME_DEPTH ? frameShell(raw) : null;
            const match =
                shell !== null && candidate && isFrame(candidate) && frameShell(candidate) === shell ? candidate : null;
            if (match) next++;
            const children = pairBlocks(rawStepBlocks(raw), match?.blocks ?? [], path);
            return { path, raw, type, block: match, children };
        }
        const parsed = (list.length ? leafBlockSchema : blockSchema).safeParse(raw);
        let block: Block | null = null;
        if (parsed.success && next < kept.length && isKeptVersion(kept[next], parsed.data)) {
            block = kept[next];
            next++;
        }
        return { path, raw, type, block };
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
    return pairBlocks(ownerBlocks(document, owner), kept);
}

/** The canvas block at a place (see `BlockPlace`), or null when there is none. */
export function canvasBlockAt(blocks: readonly CanvasBlock[], path: readonly number[]): CanvasBlock | null {
    let list: readonly CanvasBlock[] | undefined = blocks;
    let block: CanvasBlock | null = null;
    for (const index of path) {
        block = list?.[index] ?? null;
        if (!block) return null;
        list = block.children;
    }
    return block;
}

/** Every canvas block in page order: each frame, then the blocks inside it. */
export function allCanvasBlocks(blocks: readonly CanvasBlock[]): CanvasBlock[] {
    return blocks.flatMap((block) => [block, ...allCanvasBlocks(block.children ?? [])]);
}

/** A frame's number on its page ("Frame 2"): how many frames come, in page order, up to and including the one at `path`. */
export function frameNumber(blocks: readonly CanvasBlock[], path: readonly number[]): number {
    const key = path.join('.');
    let count = 0;
    for (const block of allCanvasBlocks(blocks)) {
        if (block.type === 'frame') count++;
        if (block.path.join('.') === key) return count;
    }
    return count;
}

/** Whether two block places are the same. */
export function samePlace(a: readonly number[], b: readonly number[]): boolean {
    return a.length === b.length && a.every((value, i) => b[i] === value);
}
