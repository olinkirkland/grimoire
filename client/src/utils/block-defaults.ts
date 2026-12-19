import type { Block, BlockTypeName } from '@/blocks/registry';
import { PATHS_SOURCE, LIST_PREFIX } from '@/schema/primitives';
import type { DraftRefs } from './block-fields';

/**
 * The block the palette adds for each type: valid by its own schema, with a bind no other block of the draft
 * uses, and references to the draft's first list or bind where it has one. The texts are world content (like
 * `NEW_STEP_LABEL`), written into the world, not app text.
 */

/** `base`, or `base-2`, `base-3`… whichever no bind of `taken` is. */
export function freshBind(base: string, taken: readonly string[]): string {
    if (!taken.includes(base)) return base;
    let n = 2;
    while (taken.includes(`${base}-${n}`)) n++;
    return `${base}-${n}`;
}

export function defaultBlock(type: BlockTypeName, refs: DraftRefs): Block {
    const bind = (base: string) => freshBind(base, refs.binds);
    const list = `${LIST_PREFIX}${refs.lists[0] ?? 'words'}`;
    const source = refs.lists.length ? list : PATHS_SOURCE;
    switch (type) {
        case 'text':
            return { type, badge: 'Guide', body: 'Tell the player what to do here.' };
        case 'text-field':
            return { type, label: 'Name', bind: bind('name') };
        case 'text-list':
            return { type, label: 'List', count: 3, bind: bind('list') };
        case 'choice':
            return { type, label: 'Choose one', source, pick: 1, bind: bind('choice') };
        case 'plus-minus':
            return { type, label: 'Traits', source, plus: 2, minus: 1, bind: bind('traits') };
        case 'crucible':
            return { type, label: 'Roll a word', lists: [list], target: refs.binds[0] ?? 'name' };
        case 'stats':
            return {
                type,
                stats: [
                    { id: 'strength', label: 'Strength' },
                    { id: 'wits', label: 'Wits' }
                ],
                base: 1,
                points: 2,
                max: 3,
                bind: bind('stats')
            };
        case 'talent-picker':
            return {
                type,
                label: 'Talents',
                pathFrom: refs.binds.includes('path') ? 'path' : (refs.binds[0] ?? 'path'),
                mode: 'path-only',
                picks: 2,
                bind: bind('talents')
            };
        case 'tracker':
            return { type, label: 'Tracker', kind: 'boxes', count: 3 };
        case 'frame':
            return { type, style: 'plain', blocks: [] };
    }
}
