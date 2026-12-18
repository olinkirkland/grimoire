import { rawItemId, rawItemName, rawItems, rawTalentCore, hasTalentPage } from './designer-catalog';
import { rawStepBlocks, rawSteps } from './designer-draft';
import type { WorldDocument } from './world-library';

/** One stored talent as the Paths & Talents view lists it. */
export interface CatalogTalent {
    /** Its place in the draft's stored `talents`. */
    index: number;
    raw: unknown;
    name: string;
    core: boolean;
    page: boolean;
}

/** A stored path with the talents it names, or (path null) the talents no path names. */
export interface CatalogGroup {
    path: { index: number; raw: unknown; id: string; name: string } | null;
    talents: CatalogTalent[];
}

function catalogTalent(raw: unknown, index: number): CatalogTalent {
    return { index, raw, name: rawItemName(raw), core: rawTalentCore(raw), page: hasTalentPage(raw) };
}

/** Core talents first, then the others, each in stored order. */
function coreFirst(talents: CatalogTalent[]): CatalogTalent[] {
    return [...talents.filter((talent) => talent.core), ...talents.filter((talent) => !talent.core)];
}

function stringList(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** The talent ids a stored path names: its `coreTalent` first, then its `talents`. */
function pathTalentIds(raw: unknown): string[] {
    const item = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    const core = typeof item.coreTalent === 'string' && item.coreTalent ? [item.coreTalent] : [];
    return [...core, ...stringList(item.talents)];
}

/**
 * The draft's paths in stored order, each with the talents it names (its core talent first, then its `talents`
 * in their order), then a "No path" group (path null) of the talents no path names (core first), when there are any. A talent
 * named by several paths (a shared core talent) is listed under the first; an id two talents share goes to the
 * first of them.
 */
export function catalogGroups(document: WorldDocument): CatalogGroup[] {
    const talents = rawItems(document, 'talents').map(catalogTalent);
    const listed = new Set<number>();
    const groups: CatalogGroup[] = rawItems(document, 'paths').map((raw, index) => {
        const own = pathTalentIds(raw).flatMap((id) => {
            const talent = talents.find((candidate) => rawItemId(candidate.raw) === id);
            if (!talent || listed.has(talent.index)) return [];
            listed.add(talent.index);
            return [talent];
        });
        return { path: { index, raw, id: rawItemId(raw), name: rawItemName(raw) }, talents: own };
    });
    const orphans = talents.filter((talent) => !listed.has(talent.index));
    if (orphans.length) groups.push({ path: null, talents: coreFirst(orphans) });
    return groups;
}

/** The talents that have a page, in the order the Paths & Talents view lists them. */
export function talentPages(document: WorldDocument): CatalogTalent[] {
    return catalogGroups(document).flatMap((group) => group.talents.filter((talent) => talent.page));
}

/** The first stored step holding a talent picker (talent pages follow it), or -1 when none does. */
export function pickerStepIndex(document: WorldDocument): number {
    return rawSteps(document).findIndex((step) =>
        rawStepBlocks(step).some(
            (block) =>
                typeof block === 'object' && block !== null && (block as { type?: unknown }).type === 'talent-picker'
        )
    );
}

/** Where a selected index goes when the item at `index` moves by `delta`: it follows the item or swaps with it. */
export function indexAfterMove(selected: number, index: number, delta: number): number {
    if (selected === index) return index + delta;
    if (selected === index + delta) return index;
    return selected;
}

/**
 * Where a selected index goes when the item at `from` is dragged to `to` (its place after the move): it follows the
 * item, or shifts a place to make room for it.
 */
export function indexAfterReorder(selected: number, from: number, to: number): number {
    if (selected === from) return to;
    if (from < selected && selected <= to) return selected - 1;
    if (to <= selected && selected < from) return selected + 1;
    return selected;
}

/** Where a selected index goes when the item at `index` is removed: null when it was that item. */
export function indexAfterRemove(selected: number, index: number): number | null {
    if (selected === index) return null;
    return selected > index ? selected - 1 : selected;
}
