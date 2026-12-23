import { loadWorldLeniently, parseWorld, type ValidationError, type World } from '@/schema';
import { idSchema } from '@/schema/primitives';
import { v4 as uuid } from 'uuid';
import { isRecord, record } from '@/utils/record';
import type { StoredItem } from '@/utils/storage/storage-util';
import { stripBookPages } from './strip-book-pages';

/** A world document as the library keeps it: any JSON object with a usable id. The rest may be unfinished. */
export type WorldDocument = Record<string, unknown> & { id: string };

/** A world as the app uses it: the lenient world, and every problem the strict check finds in its document. */
export interface LoadedWorld {
    world: World;
    errors: ValidationError[];
}

/** The name of a new world, and the fallback name of a document without a usable one. World content, not app text. */
export const UNTITLED_WORLD = 'Untitled World';

/** Loads any document: valid ones as they are, others with what can't be used left out. */
export function loadDocument(document: unknown, fallbackId: string): LoadedWorld {
    const clean = stripBookPages(document);
    const result = parseWorld(clean);
    if (result.ok) return { world: result.value, errors: [] };
    return { world: loadWorldLeniently(clean, { id: fallbackId, name: UNTITLED_WORLD }), errors: result.errors };
}

function isDocument(value: unknown): value is WorldDocument {
    return isRecord(value) && idSchema.safeParse(value.id).success;
}

/**
 * A stored world, checked: it must be an object with a usable id, the one it is stored under and not that of the
 * default world. Null when it isn't.
 */
export function parseStoredWorld({ id, value }: StoredItem, reservedId: string): WorldDocument | null {
    return isDocument(value) && value.id === id && id !== reservedId ? stripBookPages(value) : null;
}

/** An id for a new world that `taken` doesn't have. */
export function freshWorldId(taken: (id: string) => boolean): string {
    let id: string;
    do id = `world-${uuid().slice(0, 8)}`;
    while (taken(id));
    return id;
}

/** A new, empty world called `name`: one empty step, nothing else. */
export function newWorldDocument(id: string, name = UNTITLED_WORLD): WorldDocument {
    return {
        schemaVersion: 1,
        id,
        name,
        lists: {},
        paths: [],
        talents: [],
        steps: [{ id: 'step-1', label: 'Step 1', blocks: [] }]
    };
}

/** A deep copy of `document` under a new id and name. */
export function duplicateDocument(document: unknown, name: string, id: string): WorldDocument {
    const copy = JSON.parse(JSON.stringify(document ?? {})) as unknown;
    return { ...record(copy), id, name };
}

/** Why a world file couldn't be imported. Each has an app text under `Worlds.import-error`. */
export type WorldImportError = 'bad-json' | 'invalid';

export type WorldImport =
    | { ok: true; document: WorldDocument; world: World }
    | { ok: false; error: WorldImportError; errors: ValidationError[] };

/** Reads an imported world file. Imports must pass the strict check. */
export function readWorldText(text: string): WorldImport {
    let input: unknown;
    try {
        input = stripBookPages(JSON.parse(text) as unknown);
    } catch {
        return { ok: false, error: 'bad-json', errors: [] };
    }
    const result = parseWorld(input);
    if (!result.ok) return { ok: false, error: 'invalid', errors: result.errors };
    return { ok: true, document: input as WorldDocument, world: result.value };
}
