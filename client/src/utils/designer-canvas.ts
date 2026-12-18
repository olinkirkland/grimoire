import { blockSchema, type Block } from '@/blocks/registry';
import type { Step, World } from '@/schema';
import { rawStepBlocks, rawStepId, rawSteps } from './designer-draft';
import type { WorldDocument } from './world-library';

/** One block of a draft step as the designer canvas shows it in Edit mode. */
export interface CanvasBlock {
    /** Its place in the step's stored `blocks`, which the properties drawer edits. */
    index: number;
    /** The block as stored. */
    raw: unknown;
    /** Its type when it names one as a string, else null. */
    type: string | null;
    /** The block as the player sees it, or null when the lenient world leaves it out (it has problems). */
    block: Block | null;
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

/**
 * Every stored block of the draft step at `index`, paired with what the player would see. The lenient
 * world keeps a step's usable blocks in their stored order, so each stored block that passes its check is
 * matched, in order, against the next kept block with the same content; one with no match was left out.
 */
export function canvasBlocks(document: WorldDocument, world: World, index: number): CanvasBlock[] {
    const kept = loadedStep(document, world, index)?.blocks ?? [];
    let next = 0;
    return rawStepBlocks(rawSteps(document)[index]).map((raw, blockIndex) => {
        const parsed = blockSchema.safeParse(raw);
        let block: Block | null = null;
        if (parsed.success && next < kept.length && JSON.stringify(kept[next]) === JSON.stringify(parsed.data)) {
            block = kept[next];
            next++;
        }
        return { index: blockIndex, raw, type: blockType(raw), block };
    });
}
