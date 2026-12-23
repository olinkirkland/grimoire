import { flatBlocks, type Block } from '@/blocks/registry';
import type { Step, Talent, World } from '@/schema/world';

/** One page of the creation flow: a world step, or the page of a chosen talent that has blocks. */
export type CreationPage =
    | { kind: 'step'; id: string; label: string; step: Step; blocks: Block[] }
    | { kind: 'talent'; id: string; label: string; talent: Talent; blocks: Block[] };

/** The talent ids a picker has written, in order. */
function chosenTalents(fields: Readonly<Record<string, unknown>>, bind: string): string[] {
    const value = fields[bind];
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

/**
 * The flow: the world's steps in order. Right after a step holding a talent picker come the pages of
 * the talents it picked that have blocks, each talent once.
 */
export function creationPages(world: World, fields: Readonly<Record<string, unknown>>): CreationPage[] {
    const pages: CreationPage[] = [];
    const shown = new Set<string>();
    for (const step of world.steps) {
        pages.push({ kind: 'step', id: step.id, label: step.label, step, blocks: step.blocks });
        for (const block of flatBlocks(step.blocks)) {
            if (block.type !== 'talent-picker') continue;
            for (const id of chosenTalents(fields, block.bind)) {
                const talent = world.talents.find((candidate) => candidate.id === id);
                if (!talent?.blocks?.length || shown.has(id)) continue;
                shown.add(id);
                pages.push({ kind: 'talent', id, label: talent.name, talent, blocks: talent.blocks });
            }
        }
    }
    return pages;
}
