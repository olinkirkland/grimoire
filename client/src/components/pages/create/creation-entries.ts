import { flatBlocks } from '@/blocks/registry';
import { PageName } from '@/router/page-name';
import { PATHS_SOURCE } from '@/schema/primitives';
import type { World } from '@/schema/world';
import type { CreationPage } from '@/utils/character/creation-pages';
import type { RouteLocationRaw } from 'vue-router';

/** A place in the flow: a creation page or the final Done state. */
export type CreationEntry = CreationPage | { kind: 'done'; id: 'done'; label: string };

export function entryLocation(entry: CreationEntry): RouteLocationRaw {
    if (entry.kind === 'step') return { name: PageName.CREATE_STEP, params: { stepId: entry.id } };
    if (entry.kind === 'talent') return { name: PageName.CREATE_TALENT, params: { talentId: entry.id } };
    return { name: PageName.CREATE_DONE };
}

/** The entry a route names, or -1. */
export function entryIndex(
    entries: readonly CreationEntry[],
    routeName: unknown,
    params: Record<string, unknown>
): number {
    if (routeName === PageName.CREATE_DONE) return entries.findIndex((entry) => entry.kind === 'done');
    if (routeName === PageName.CREATE_STEP)
        return entries.findIndex((entry) => entry.kind === 'step' && entry.id === params.stepId);
    if (routeName === PageName.CREATE_TALENT)
        return entries.findIndex((entry) => entry.kind === 'talent' && entry.id === params.talentId);
    return -1;
}

/**
 * The name of the path picked on a step that offers the world's paths (one pick), or undefined.
 * The step row then reads "Path of the Wizard" instead of the step's own label.
 */
export function pickedPathName(entry: CreationEntry, world: World, fields: Readonly<Record<string, unknown>>) {
    if (entry.kind !== 'step') return undefined;
    for (const block of flatBlocks(entry.blocks)) {
        if (block.type !== 'choice' || block.pick !== 1) continue;
        const sources = Array.isArray(block.source) ? block.source : [block.source];
        if (!sources.includes(PATHS_SOURCE)) continue;
        const value = fields[block.bind];
        const path = typeof value === 'string' ? world.paths.find((candidate) => candidate.id === value) : undefined;
        if (path) return path.name;
    }
    return undefined;
}
