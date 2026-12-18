import type { WorldDocument } from './world-library';

/**
 * Pure helpers for the World Designer's Paths & Talents: the draft's `paths` and `talents` as stored, which may be
 * unfinished (an item that isn't an object, a missing id, a path whose core talent is gone). Like `designer-draft`,
 * each change returns a new document and leaves the one it was given alone.
 */

/** The name of a path or talent the designer adds. World content, not app text (like `NEW_STEP_LABEL`). */
export const NEW_PATH_NAME = 'New path';
export const NEW_PATH_DESCRIPTION = 'What following this path means.';
export const NEW_TALENT_NAME = 'New talent';
export const NEW_TALENT_TEXT = 'What this talent lets the character do.';

export type CatalogKey = 'paths' | 'talents';

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The draft's paths or talents as stored: whatever the key holds when it is a list, else none. */
export function rawItems(document: WorldDocument, key: CatalogKey): unknown[] {
    const list = document[key];
    return Array.isArray(list) ? (list as unknown[]) : [];
}

/** A stored path or talent as an object: `{}` when it isn't one. */
export function itemRecord(item: unknown): Record<string, unknown> {
    return record(item) ?? {};
}

function text(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** A stored item's id, or '' when it has none that is a string. */
export function rawItemId(item: unknown): string {
    return text(record(item)?.id);
}

/** What the designer shows for a stored path or talent: its name, else its id, else '' (the caller shows a fallback). */
export function rawItemName(item: unknown): string {
    const name = text(record(item)?.name);
    return name.trim() ? name : rawItemId(item);
}

/** Whether a stored talent is marked core. */
export function rawTalentCore(item: unknown): boolean {
    return record(item)?.core === true;
}

/** Whether a stored talent has a page: a `blocks` list, even an empty one. */
export function hasTalentPage(item: unknown): boolean {
    return Array.isArray(record(item)?.blocks);
}

/** The ids the draft's paths or talents have, each once, in order. */
export function itemIds(document: WorldDocument, key: CatalogKey): string[] {
    return [...new Set(rawItems(document, key).map(rawItemId).filter(Boolean))];
}

/** Every tag a stored path or talent gives, each once, in order. */
export function draftTags(document: WorldDocument): string[] {
    const tags = [...rawItems(document, 'paths'), ...rawItems(document, 'talents')].flatMap((item) => {
        const list = record(item)?.tags;
        return Array.isArray(list) ? list.filter((tag): tag is string => typeof tag === 'string' && !!tag) : [];
    });
    return [...new Set(tags)];
}

/** The ids of the draft's core talents (or, with `core` false, its other talents), each once, in order. */
export function talentIdsByCore(document: WorldDocument, core: boolean): string[] {
    const ids = rawItems(document, 'talents')
        .filter((talent) => rawTalentCore(talent) === core)
        .map(rawItemId);
    return [...new Set(ids.filter(Boolean))];
}

/** `base`, else `base-2`, `base-3`… : the first one not in `taken`. */
export function freshId(taken: readonly string[], base: string): string {
    if (!taken.includes(base)) return base;
    let n = 2;
    while (taken.includes(`${base}-${n}`)) n++;
    return `${base}-${n}`;
}

function withItems(document: WorldDocument, key: CatalogKey, items: unknown[]): WorldDocument {
    return { ...document, [key]: items };
}

/**
 * Adds a path named "New path" with a fresh id at the end, based on the draft's first core talent when it has one.
 * Returns the new document and the path's index.
 */
export function addPath(document: WorldDocument): { document: WorldDocument; index: number } {
    const paths = rawItems(document, 'paths');
    const core = talentIdsByCore(document, true)[0];
    const path = {
        id: freshId(itemIds(document, 'paths'), 'new-path'),
        name: NEW_PATH_NAME,
        description: NEW_PATH_DESCRIPTION,
        ...(core ? { coreTalent: core } : {})
    };
    return { document: withItems(document, 'paths', [...paths, path]), index: paths.length };
}

/**
 * Adds a talent named "New talent" with a fresh id at the end: a core talent (which paths can then name as their
 * `coreTalent`) or, with `core` false, a talent. Returns the new document and the talent's index.
 */
export function addTalent(document: WorldDocument, core: boolean): { document: WorldDocument; index: number } {
    const talents = rawItems(document, 'talents');
    const talent = {
        id: freshId(itemIds(document, 'talents'), 'new-talent'),
        name: NEW_TALENT_NAME,
        core,
        text: NEW_TALENT_TEXT
    };
    return { document: withItems(document, 'talents', [...talents, talent]), index: talents.length };
}

/** Moves the path or talent at `index` by `delta` places. Returns the document unchanged when it can't move. */
export function moveItem(document: WorldDocument, key: CatalogKey, index: number, delta: number): WorldDocument {
    const items = [...rawItems(document, key)];
    const target = index + delta;
    if (index < 0 || index >= items.length || target < 0 || target >= items.length) return document;
    const [item] = items.splice(index, 1);
    items.splice(target, 0, item);
    return withItems(document, key, items);
}

/** Removes the path or talent at `index`. A path's talents stay; paths that name a removed talent show a problem. */
export function removeItem(document: WorldDocument, key: CatalogKey, index: number): WorldDocument {
    const items = rawItems(document, key);
    if (index < 0 || index >= items.length) return document;
    return withItems(
        document,
        key,
        items.filter((_item, i) => i !== index)
    );
}

/**
 * Sets one field of the path or talent at `index`; `undefined` removes the key. An item that isn't an object is
 * left alone. Other items that point at it by id are not changed, so a renamed id shows up as problems.
 */
export function setItemField(
    document: WorldDocument,
    key: CatalogKey,
    index: number,
    field: string,
    value: unknown
): WorldDocument {
    const items = rawItems(document, key);
    const item = record(items[index]);
    if (!item) return document;
    const { [field]: _old, ...rest } = item;
    const next = value === undefined ? rest : { ...item, [field]: value };
    return withItems(
        document,
        key,
        items.map((entry, i) => (i === index ? next : entry))
    );
}

/** Starts the page of the talent at `index`: an empty `blocks` list. A talent that already has one is left alone. */
export function startTalentPage(document: WorldDocument, index: number): WorldDocument {
    const talent = record(rawItems(document, 'talents')[index]);
    if (!talent || Array.isArray(talent.blocks)) return document;
    return setItemField(document, 'talents', index, 'blocks', []);
}

/** The kinds of talent prerequisite, each naming its target in the key of the same name. */
export const RULE_KINDS = ['path', 'talent', 'tag'] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

/** A stored prerequisite's kind, or null when it has none the designer knows. */
export function ruleKind(rule: unknown): RuleKind | null {
    const kind = record(rule)?.kind;
    return RULE_KINDS.find((known) => known === kind) ?? null;
}

/**
 * A stored prerequisite turned into another kind: its old target is dropped and the new one starts as `target`;
 * `not`, `message` and anything else are kept.
 */
export function withRuleKind(rule: unknown, kind: RuleKind, target = ''): Record<string, unknown> {
    const rest = Object.fromEntries(
        Object.entries(record(rule) ?? {}).filter(([key]) => !(RULE_KINDS as readonly string[]).includes(key))
    );
    return { ...rest, kind, [kind]: target };
}
