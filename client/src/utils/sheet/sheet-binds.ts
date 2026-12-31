import type { Block, BlockTypeName } from '@/blocks/registry';
import type { StatsBlock } from '@/blocks/stats';
import type { SheetContentKind } from '@/schema/sheet';
import type { World } from '@/schema/world';
import { indexBinds } from '@/schema/world-index';
import { parseMarkup, plainText } from '@/utils/markup';

/** One answer a box can show: the bind (or a part of it, like `stats.brawn`) and what it is called. */
export interface BindOption {
    value: string;
    label: string;
}

/** The block types whose answers a kind of box can show; an answer box takes any. Kinds not listed have no bind. */
const FITTING: Partial<Record<SheetContentKind, BlockTypeName[]>> = {
    choices: ['choice', 'plus-minus', 'path-picker'],
    stats: ['stats'],
    image: ['image-picker']
};

const plain = (text: string) => plainText(parseMarkup(text)).trim();

/** A block's name for a list: its label as plain text, else its bind. */
function nameOf(block: Block, bind: string): string {
    const label = 'label' in block && typeof block.label === 'string' ? plain(block.label) : '';
    return label || bind;
}

/** A whole answer as an option, with the bind when its name differs. */
function bindOption(block: Block, bind: string): BindOption {
    const name = nameOf(block, bind);
    return { value: bind, label: name === bind ? bind : `${name} (${bind})` };
}

/** Every stat of a Stats block, as the part of its answer: `stats.brawn`, called "stats: Brawn (stats.brawn)". */
function statParts(block: StatsBlock): BindOption[] {
    return block.stats.map((stat) => ({
        value: `${block.bind}.${stat.id}`,
        label: `${nameOf(block, block.bind)}: ${plain(stat.label) || stat.id} (${block.bind}.${stat.id})`
    }));
}

/** The stats an effect can add to: those of every Stats block of the world. */
export function statOptions(world: World): BindOption[] {
    return [...indexBinds(world).values()].flatMap(({ block }) => (block.type === 'stats' ? statParts(block) : []));
}

/** The lists an effect can add entries to: every Text Input List of the world. */
export function listOptions(world: World): BindOption[] {
    return [...indexBinds(world)].flatMap(([bind, { block }]) =>
        block.type === 'text-list' ? [bindOption(block, bind)] : []
    );
}

/**
 * The answers of the world a box of this kind can be bound to, in the order of the steps, each named by its question
 * (and the bind when that differs). An answer box also offers the parts of a stats or plus-minus answer.
 */
export function sheetBindOptions(world: World, kind: SheetContentKind): BindOption[] {
    const types = FITTING[kind];
    const options: BindOption[] = [];
    for (const [bind, { block }] of indexBinds(world)) {
        if (types && !types.includes(block.type)) continue;
        const name = nameOf(block, bind);
        options.push(bindOption(block, bind));
        if (kind !== 'answer') continue;
        if (block.type === 'stats') options.push(...statParts(block));
        if (block.type === 'plus-minus')
            for (const side of ['plus', 'minus'] as const)
                options.push({ value: `${bind}.${side}`, label: `${name}: ${side} (${bind}.${side})` });
    }
    return options;
}
