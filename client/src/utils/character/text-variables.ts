import type { Block } from '@/blocks/registry';
import { indexBinds, type BlockSite } from '@/schema/world-index';
import type { World } from '@/schema/world';
import { sourceOptions } from './block-options';
import { isRecord } from '@/utils/record';

/**
 * `{{bind.path}}` variables in a Text block's body: what each one shows for a character, and whether the world
 * has an answer at that path at all.
 *
 * A variable names a bind (`{{heritage.name}}`), or one part of a bind whose answer has parts: a stat of a stats
 * block (`{{stats.brawn}}`) or the `plus` / `minus` side of a plus-minus block.
 */

type Fields = Readonly<Record<string, unknown>>;

/** The block a variable reads and, for a part of its answer, the part's key. */
export interface VariableTarget {
    site: BlockSite;
    bind: string;
    key?: string;
}

/** The block binding `path`, or binding the path's parent (`stats` for `stats.brawn`). */
export function variableTarget(binds: ReadonlyMap<string, BlockSite>, path: string): VariableTarget | null {
    const exact = binds.get(path);
    if (exact) return { site: exact, bind: path };
    const dot = path.lastIndexOf('.');
    if (dot < 0) return null;
    const parent = binds.get(path.slice(0, dot));
    return parent ? { site: parent, bind: path.slice(0, dot), key: path.slice(dot + 1) } : null;
}

/** The parts a block's answer has, for `{{bind.part}}`; none for a block whose answer is one value or a list. */
function partKeys(block: Block): string[] {
    if (block.type === 'stats') return block.stats.map((stat) => stat.id);
    if (block.type === 'plus-minus') return ['plus', 'minus'];
    return [];
}

/** Why `path` shows nothing in this world, or `null` when some block answers it. */
export function variableProblem(
    world: World,
    path: string,
    binds: ReadonlyMap<string, BlockSite> = indexBinds(world)
): string | null {
    const target = variableTarget(binds, path);
    if (!target) return `"{{${path}}}" shows nothing: no block binds "${path}"`;
    if (target.key === undefined) return null;
    const keys = partKeys(target.site.block);
    if (keys.includes(target.key)) return null;
    const parts = keys.length ? `; use one of: ${keys.join(', ')}` : '';
    return `"{{${path}}}" shows nothing: the ${target.site.block.type} block at "${target.bind}" has no part "${target.key}"${parts}`;
}

function strings(value: unknown): string[] {
    const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
    return list.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
}

/** A value of no known block: text as typed, a list comma-separated, a number as written. */
function plainValue(value: unknown): string {
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (isRecord(value))
        return Object.entries(value)
            .map(([key, part]) => `${key} ${plainValue(part)}`)
            .join(', ');
    return strings(value).join(', ');
}

/** Option ids as their names; an id the options don't list (a custom answer) shows as typed. */
function optionNames(ids: string[], source: string | readonly string[], world: World, fields: Fields): string[] {
    const labels = new Map(sourceOptions(source, world, fields).map((option) => [option.id, option.label]));
    return ids.map((id) => labels.get(id) ?? id);
}

function blockValue(target: VariableTarget, world: World, fields: Fields): string {
    const { block } = target.site;
    const value = fields[target.bind];
    if (block.type === 'choice') return optionNames(strings(value), block.source, world, fields).join(', ');
    if (block.type === 'talent-picker' || block.type === 'path-picker') {
        const named = block.type === 'path-picker' ? world.paths : world.talents;
        const names = new Map(named.map(({ id, name }) => [id, name]));
        return strings(value)
            .map((id) => names.get(id) ?? id)
            .join(', ');
    }
    if (block.type === 'plus-minus') {
        const sides = isRecord(value) ? value : {};
        const side = (key: 'plus' | 'minus') => optionNames(strings(sides[key]), block.source, world, fields);
        if (target.key === 'plus' || target.key === 'minus') return side(target.key).join(', ');
        return [...side('plus').map((name) => `+${name}`), ...side('minus').map((name) => `−${name}`)].join(', ');
    }
    if (block.type === 'stats') {
        const ratings = isRecord(value) ? value : {};
        if (target.key !== undefined) return plainValue(ratings[target.key]);
        return block.stats
            .filter((stat) => typeof ratings[stat.id] === 'number')
            .map((stat) => `${stat.label} ${String(ratings[stat.id])}`)
            .join(', ');
    }
    if (target.key !== undefined) return isRecord(value) ? plainValue(value[target.key]) : '';
    return plainValue(value);
}

/**
 * What `{{path}}` shows for a character: text as typed, a list comma-separated, a picked option by its name, a
 * number as written, stats as "Brawn 2, Wits 1" and a plus-minus answer as "+Brave, −Patient". `''` when there is
 * no answer yet or no block answers the path. The result is plain text, never markup.
 */
export function variableText(
    world: World,
    fields: Fields,
    path: string,
    binds: ReadonlyMap<string, BlockSite> = indexBinds(world)
): string {
    const target = variableTarget(binds, path);
    return target ? blockValue(target, world, fields).trim() : '';
}
