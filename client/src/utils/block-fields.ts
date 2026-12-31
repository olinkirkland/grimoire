import type { DraftRefs } from '@/blocks/default-refs';
import { unknownImages } from '@/blocks/image-picker';
import { blockSchema, getBlockType } from '@/blocks/registry';
import { formatJsonPath } from './json-path';
import { isVariablePath } from './markdown-edit';
import { record } from './record';

/**
 * Pure helpers the designer block forms use to read and write a stored block, which may be unfinished or wrong:
 * a block that isn't an object reads as empty, and a field of the wrong type reads as missing (or, for text, as
 * its JSON) so the form can show it and the user can fix it.
 */

export type BlockRecord = Record<string, unknown>;

/** A stored block as an object: `{}` when it isn't one. */
export function blockRecord(block: unknown): BlockRecord {
    return record(block) ?? {};
}

/** Sets one field of a block and returns the new block; `undefined` removes the key. Unknown keys are kept. */
export function setField(block: unknown, key: string, value: unknown): BlockRecord {
    const { [key]: _old, ...rest } = blockRecord(block);
    return value === undefined ? rest : { ...blockRecord(block), [key]: value };
}

/** A value as text for an input: strings as they are, nothing as '', anything else as its JSON. */
export function textValue(value: unknown): string {
    if (typeof value === 'string') return value;
    if (value === undefined) return '';
    return JSON.stringify(value) ?? '';
}

/** A value as a number for an input, or null when it isn't a finite number. */
export function numberValue(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** A value as a list: the list itself, or `[]` when it isn't one. */
export function listValue(value: unknown): unknown[] {
    return Array.isArray(value) ? (value as unknown[]) : [];
}

/** A `string | string[]` field as a list of strings: one string, a list, or nothing. Non-strings show as text. */
export function stringsValue(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    return listValue(value).map(textValue);
}

/** One problem of a block's own config, with the key path inside the block. */
export interface BlockIssue {
    path: string;
    message: string;
}

/** The problems the block's own schema finds (not links to the rest of the world). */
export function blockIssues(block: unknown): BlockIssue[] {
    const type = blockRecord(block).type;
    const schema = (typeof type === 'string' && getBlockType(type)?.config) || blockSchema;
    const result = schema.safeParse(block);
    if (result.success) {
        if (result.data.type !== 'image-picker') return [];
        // Built-in images aren't part of the world, so an unknown one is the block's own problem.
        return unknownImages(result.data.images).map(({ index, id }) => ({
            path: formatJsonPath(['images', index]),
            message: `"${id}" is not a built-in image`
        }));
    }
    return result.error.issues.map((issue) => ({ path: formatJsonPath(issue.path), message: issue.message }));
}

/** The stored blocks with a bind, those inside frames included. */
function boundBlocks(blocks: unknown): (Record<string, unknown> & { bind: string })[] {
    return listValue(blocks).flatMap((block) => {
        const item = blockRecord(block);
        if (item.type === 'frame') return boundBlocks(item.blocks);
        return typeof item.bind === 'string' && item.bind ? [{ ...item, bind: item.bind }] : [];
    });
}

/** Every block with a bind in a stored world document: the steps', then the talents'. */
function worldBoundBlocks(world: Record<string, unknown>) {
    return [
        ...listValue(world.steps).flatMap((step) => boundBlocks(blockRecord(step).blocks)),
        ...listValue(world.talents).flatMap((talent) => boundBlocks(blockRecord(talent).blocks))
    ];
}

/** The lists and binds of a stored world document, read leniently so an unfinished world still offers them. */
export function draftRefs(document: unknown): DraftRefs {
    const world = blockRecord(document);
    const binds = worldBoundBlocks(world).map((block) => block.bind);
    return { lists: Object.keys(blockRecord(world.lists)), binds: [...new Set(binds)] };
}

/**
 * What `{{…}}` in a text can show in a stored world document: every bind, and the parts of an answer that has them (a
 * stat of a Stats block, the sides of a Pick and Reject block).
 */
export function draftVariables(document: unknown): string[] {
    const paths = worldBoundBlocks(blockRecord(document)).flatMap(({ type, bind, stats }) => {
        const parts =
            type === 'stats'
                ? listValue(stats).map((stat) => textValue(blockRecord(stat).id))
                : type === 'plus-minus'
                  ? ['plus', 'minus']
                  : [];
        return [bind, ...parts.map((part) => `${bind}.${part}`)];
    });
    return [...new Set(paths)].filter(isVariablePath);
}
