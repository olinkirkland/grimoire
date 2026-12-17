import { PageName } from '@/router';
import type { CreationPage } from '@/utils/creation-pages';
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
