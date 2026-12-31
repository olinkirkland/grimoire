import type { FieldValue } from '@/schema/character';
import type { Talent, World } from '@/schema/world';
import { indexBinds, type BlockSite } from '@/schema/world-index';
import { sourceOptions } from '@/utils/character/block-options';
import { withEffects } from '@/utils/character/effects';
import { isRecord } from '@/utils/record';
import { heldTalentIds } from '@/utils/character/talent-answers';
import { orderChosen } from '@/utils/character/talent-list';
import { variableText } from '@/utils/character/text-variables';

/** What every view of the sheet reads: the system and one character's answers, effects applied (none when blank). */
export interface SheetContext {
    world: World;
    fields: Readonly<Record<string, FieldValue>>;
    binds: ReadonlyMap<string, BlockSite>;
}

export function sheetContext(world: World, fields: Readonly<Record<string, FieldValue>> = {}): SheetContext {
    const binds = indexBinds(world);
    return { world, fields: withEffects(world, fields, binds), binds };
}

/** An answer as text, as `{{path}}` shows it; '' without one. */
export function answerText({ world, fields, binds }: SheetContext, path: string): string {
    return variableText(world, fields, path, binds);
}

export type ChoiceState = 'open' | 'picked' | 'rejected';

export interface SheetChoice {
    id: string;
    label: string;
    state: ChoiceState;
}

function ids(value: unknown): string[] {
    const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
    return list.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
}

/**
 * Every option of the Choice, Pick and Reject or Path Picker block at `bind`, and last the player's own answer when
 * they typed one in the Text Input that shares it.
 */
export function sheetChoices({ world, fields, binds }: SheetContext, bind: string): SheetChoice[] {
    const site = binds.get(bind);
    const block = site?.block;
    if (block?.type !== 'choice' && block?.type !== 'plus-minus' && block?.type !== 'path-picker') return [];
    const value = fields[bind];
    const sides = isRecord(value) ? value : { plus: value, minus: [] };
    const picked = ids(sides.plus);
    const rejected = ids(sides.minus);
    const options =
        block.type === 'path-picker'
            ? world.paths.map(({ id, name }) => ({ id, label: name }))
            : sourceOptions(block.source, world, fields);
    const own = site?.typed ? picked.filter((id) => !options.some((option) => option.id === id)) : [];
    return [...options, ...own.map((id) => ({ id, label: id }))].map(({ id, label }) => ({
        id,
        label,
        state: picked.includes(id) ? 'picked' : rejected.includes(id) ? 'rejected' : 'open'
    }));
}

export interface SheetStat {
    id: string;
    label: string;
    value: number | null;
}

/** The stats of the Stats block at `bind`. One the player left alone is at its base; all are blank without an answer. */
export function sheetStats({ fields, binds }: SheetContext, bind: string): SheetStat[] {
    const block = binds.get(bind)?.block;
    if (block?.type !== 'stats') return [];
    const ratings = isRecord(fields[bind]) ? (fields[bind] as Record<string, unknown>) : null;
    return block.stats.map(({ id, label }) => {
        const rating = ratings?.[id];
        return { id, label, value: ratings ? (typeof rating === 'number' ? rating : block.base) : null };
    });
}

/** The talents the character holds, core talents first. None on a blank sheet. */
export function sheetTalents({ world, fields }: SheetContext): Talent[] {
    return orderChosen(world, [...(heldTalentIds(world, fields) ?? [])]);
}
