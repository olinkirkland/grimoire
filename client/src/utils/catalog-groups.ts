import { rawItemId, rawItemName, rawItems, rawTalentCore, rawTalentPath, hasTalentPage } from './designer-catalog';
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

/** A stored path with its talents, or (path null) the talents whose path is missing. */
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

/**
 * The draft's paths in stored order, each with its talents (core first), then a "No path" group (path null) of
 * the talents whose path no stored path has, when there are any. Talents of an id two paths share go to the first.
 */
export function catalogGroups(document: WorldDocument): CatalogGroup[] {
    const talents = rawItems(document, 'talents').map(catalogTalent);
    const claimed = new Set<string>();
    const groups: CatalogGroup[] = rawItems(document, 'paths').map((raw, index) => {
        const id = rawItemId(raw);
        const own = id && !claimed.has(id) ? talents.filter((talent) => rawTalentPath(talent.raw) === id) : [];
        if (id) claimed.add(id);
        return { path: { index, raw, id, name: rawItemName(raw) }, talents: coreFirst(own) };
    });
    const orphans = talents.filter((talent) => !claimed.has(rawTalentPath(talent.raw)));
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
