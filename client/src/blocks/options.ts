import { PATHS_SOURCE, TABLE_PREFIX } from '@/schema/primitives';
import { entryId } from '@/schema/table';
import { z } from 'zod';
import type { ValueContext } from './block-type';

/** A block's `source` as a list: one source or several. */
export function sourceList(source: string | readonly string[]): string[] {
    return typeof source === 'string' ? [source] : [...source];
}

/**
 * The option ids a `source` (or several, offered together) offers, or `null` when they can't be known yet
 * (a bind source the character hasn't filled in).
 */
export function resolveOptionIds(source: string | readonly string[], ctx: ValueContext): string[] | null {
    if (typeof source !== 'string') {
        const lists = source.map((one) => resolveOptionIds(one, ctx)).filter((ids) => ids !== null);
        return lists.length ? [...new Set(lists.flat())] : null;
    }
    if (source.startsWith(TABLE_PREFIX)) {
        const table = ctx.world.tables[source.slice(TABLE_PREFIX.length)];
        return table ? table.entries.map(entryId) : [];
    }
    if (source === PATHS_SOURCE) return ctx.world.paths.map((path) => path.id);
    const value = ctx.fields[source];
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
    return null;
}

/** A string that must be one of `ids` (unless custom answers are allowed or the ids are unknown). */
export function optionIdSchema(ids: string[] | null, allowCustom = false) {
    const base = z.string().min(1);
    if (ids === null || allowCustom) return base;
    return base.refine((value) => ids.includes(value), {
        error: (issue) => `"${String(issue.input)}" is not one of the options (${preview(ids)})`
    });
}

/** An array with no repeated entries. */
export function uniqueArray<T extends z.ZodType>(item: T, max: number) {
    return z
        .array(item)
        .max(max)
        .refine((values) => new Set(values).size === values.length, { error: 'Contains the same option twice' });
}

function preview(ids: string[]): string {
    const shown = ids.slice(0, 6).join(', ');
    return ids.length > 6 ? `${shown}, …` : shown;
}
