import type { Block } from '@/blocks/registry';
import { PATHS_SOURCE, TABLE_PREFIX } from '@/schema/primitives';
import { entryLabel, type TableEntry } from '@/schema/table';
import { indexBinds } from '@/schema/world-index';
import type { World } from '@/schema/world';

/** Game text with the `**` and `_` markers removed. The sheet's one text-cleaning step. */
export function stripMarkup(text: string): string {
    return text.replace(/\*\*(.+?)\*\*/gs, '$1').replace(/(^|[^\w])_(.+?)_(?![\w])/gs, '$1$2');
}

/** The block that writes `bind` in the world's steps, talents or sheet. */
export function findBlockByBind(world: World, bind: string): Block | undefined {
    return indexBinds(world).get(bind)?.block;
}

/** The label of the step that holds `block`; used when a block has no label of its own. */
export function stepLabelOf(world: World, block: Block): string | undefined {
    return world.steps.find((step) => step.blocks.includes(block))?.label;
}

/** A block's printed label: its own, else its step's, else its bind. */
export function blockLabel(world: World, block: Block): string {
    if ('label' in block && block.label) return block.label;
    const step = stepLabelOf(world, block);
    if (step) return step;
    return 'bind' in block && block.bind ? block.bind : '';
}

/** The name an option id prints as. Custom answers and ids from a bind source print as they are. */
export function optionLabel(world: World, source: string, id: string): string {
    if (source === PATHS_SOURCE) return world.paths.find((path) => path.id === id)?.name ?? id;
    if (source.startsWith(TABLE_PREFIX)) {
        const entries: readonly TableEntry[] = world.tables[source.slice(TABLE_PREFIX.length)]?.entries ?? [];
        const entry = entries.find((item) => (typeof item === 'string' ? item : item.id) === id);
        return entry === undefined ? id : entryLabel(entry);
    }
    return id;
}

/** A field value as a string list, ignoring anything of another shape. */
export function asStrings(value: unknown): string[] {
    if (typeof value === 'string') return value ? [value] : [];
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
