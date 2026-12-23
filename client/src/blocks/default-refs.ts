import { LIST_PREFIX, PATHS_SOURCE } from '@/schema/primitives';
import { nextFreeName } from '@/utils/unique-name';

/** What a draft world offers to a new block and to the reference fields of the block forms. */
export interface DraftRefs {
    /** List ids (without `lists.`). */
    lists: string[];
    /** Every bind a block of the draft writes, in steps and talent pages (inside frames too), without repeats. */
    binds: string[];
}

/** `base`, or `base-2`, `base-3`… whichever no bind of `taken` is. */
export function freshBind(base: string, taken: readonly string[]): string {
    return nextFreeName(base, taken, '-');
}

/** Where a new block's options come from: the draft's first list, or the paths when it has none. */
export function defaultSource(refs: DraftRefs): string {
    return refs.lists.length ? `${LIST_PREFIX}${refs.lists[0]}` : PATHS_SOURCE;
}
