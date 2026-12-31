import type { ValidationError, World } from '@/schema';
import { mergeStored } from '@/utils/storage/merge-stored';
import {
    deleteItem,
    onStoredChange,
    readItems,
    TEST_CHARACTERS_KEY,
    WORLDS_KEY,
    writeItem
} from '@/utils/storage/storage-util';
import { copyName, uniqueName } from '@/utils/unique-name';
import {
    duplicateDocument,
    freshWorldId,
    loadDocument,
    newWorldDocument,
    parseStoredWorld,
    readWorldText,
    UNTITLED_WORLD,
    type LoadedWorld,
    type WorldDocument,
    type WorldImportError
} from '@/utils/world/world-library';
import defaultWorld from '@/worlds/test-world.json';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

/** The world shipped with the app. Always in the library, never stored, never changed. */
export const DEFAULT_WORLD_ID = defaultWorld.id;

/** Something about the library the player should hear about. */
export type WorldNotice = 'invalid-library' | 'library-save-failed';

/** One world as the library lists it. */
export interface LibraryEntry {
    id: string;
    name: string;
    /** The world's description, as plain text; '' when it has none. */
    description: string;
    readOnly: boolean;
    /** How many problems the strict check finds; 0 for a valid world. */
    problems: number;
}

export type WorldImportResult =
    { ok: true; id: string } | { ok: false; error: WorldImportError; errors: ValidationError[] };

/**
 * The world library: the read-only default world and the worlds the player made or imported (kept in
 * IndexedDB). There is no active world: each character names its own. Every world is loaded leniently,
 * leaving out what can't be used, and its problems are kept for the inspector and the world picker.
 *
 * Each world is stored on its own, and those changed in another tab are taken over without saving. The same world
 * saved in two tabs: the last save wins.
 */
export const useWorldStore = defineStore('world', () => {
    const notice = ref<WorldNotice | null>(null);
    /** The player's worlds, as stored. Each document is replaced, never changed in place. */
    const userWorlds = shallowRef<WorldDocument[]>([]);

    const documents = computed((): WorldDocument[] => [defaultWorld as WorldDocument, ...userWorlds.value]);

    /** Every world, loaded. Rebuilt only when the library changes. */
    const loaded = computed(() => {
        const map = new Map<string, LoadedWorld>();
        for (const document of documents.value) map.set(document.id, loadDocument(document, document.id));
        return map;
    });

    const entries = computed((): LibraryEntry[] =>
        documents.value.map((document) => {
            const item = loaded.value.get(document.id);
            return {
                id: document.id,
                name: item?.world.name ?? document.id,
                description: item?.world.description ?? '',
                readOnly: document.id === DEFAULT_WORLD_ID,
                problems: item?.errors.length ?? 0
            };
        })
    );

    function has(id: string): boolean {
        return loaded.value.has(id);
    }

    /** A library world by id, loaded leniently; null when the library has none by that id. */
    function worldById(id: string): World | null {
        return loaded.value.get(id)?.world ?? null;
    }

    /** Every problem the strict check finds in a library world's document; empty for a valid or unknown world. */
    function errorsOf(id: string): ValidationError[] {
        return loaded.value.get(id)?.errors ?? [];
    }

    /** A library world's document as stored, valid or not, so the inspector shows what the errors point at. */
    function rawOf(id: string): unknown {
        return documents.value.find((document) => document.id === id) ?? null;
    }

    /**
     * A copy of a player's world document as stored, valid or not, for the World Designer to edit as a
     * draft. Null for the read-only default world and for an id the library doesn't have.
     */
    function editableDocument(id: string): WorldDocument | null {
        const document = userWorlds.value.find((candidate) => candidate.id === id);
        return document ? (JSON.parse(JSON.stringify(document)) as WorldDocument) : null;
    }

    function load() {
        const items = readItems(WORLDS_KEY);
        // The database can't be read, so nothing will be saved either.
        if (!items) notice.value = 'library-save-failed';
        const worlds: WorldDocument[] = [];
        for (const item of items ?? []) {
            const document = parseStoredWorld(item, DEFAULT_WORLD_ID);
            if (document) worlds.push(document);
            else {
                notice.value = 'invalid-library';
                erase(item.id);
            }
        }
        userWorlds.value = worlds;
    }

    onStoredChange((list, ids) => {
        if (list !== WORLDS_KEY) return;
        userWorlds.value = mergeStored(userWorlds.value, list, ids, (item) => parseStoredWorld(item, DEFAULT_WORLD_ID));
    });

    /** Stores one world. Resolves false when that failed, or when another tab deleted the world (it is gone then). */
    async function store(document: WorldDocument): Promise<boolean> {
        const ok = await writeItem(WORLDS_KEY, document.id, document);
        if (!ok && has(document.id)) notice.value = 'library-save-failed';
        return ok;
    }

    /** Deletes a stored world, and its test character with it. */
    function erase(id: string) {
        void deleteItem(TEST_CHARACTERS_KEY, id);
        void deleteItem(WORLDS_KEY, id).then((ok) => {
            if (!ok) notice.value = 'library-save-failed';
        });
    }

    function add(document: WorldDocument): string {
        userWorlds.value = [...userWorlds.value, document];
        void store(document);
        return document.id;
    }

    /** The names in the library, leaving out the world `except`. */
    function worldNames(except?: string): string[] {
        return entries.value.filter((entry) => entry.id !== except).map((entry) => entry.name);
    }

    /** Adds a new, empty world ("Untitled World", numbered when that name is in use; one empty step). Returns its id. */
    function create(): string {
        return add(newWorldDocument(freshWorldId(has), uniqueName(UNTITLED_WORLD, worldNames())));
    }

    /**
     * Adds a copy of a world under a new id, named "… (copy)", or "… (copy 2)" and so on when that name is taken.
     * Returns its id, or null if there is none by that id.
     */
    function duplicate(id: string): string | null {
        const document = documents.value.find((candidate) => candidate.id === id);
        if (!document) return null;
        const name = copyName(worldById(id)?.name ?? id, worldNames());
        return add(duplicateDocument(document, name, freshWorldId(has)));
    }

    /** Adds a world from the text of a `.json` file. It must be valid; a taken id is replaced, a taken name numbered. */
    function importText(text: string): WorldImportResult {
        const read = readWorldText(text);
        if (!read.ok) return read;
        const id = has(read.document.id) ? freshWorldId(has) : read.document.id;
        return { ok: true, id: add({ ...read.document, id, name: uniqueName(read.world.name, worldNames()) }) };
    }

    /**
     * Replaces a world's document (for the World Designer). The document keeps the world's id. Resolves false when
     * refused (the default world, or an id the library doesn't have, such as a world deleted in another tab) or when
     * the write fails (then `notice` says so).
     */
    async function saveWorld(id: string, document: Record<string, unknown>): Promise<boolean> {
        if (id === DEFAULT_WORLD_ID || !userWorlds.value.some((candidate) => candidate.id === id)) return false;
        const saved = { ...document, id };
        userWorlds.value = userWorlds.value.map((candidate) => (candidate.id === id ? saved : candidate));
        return store(saved);
    }

    /** Deletes a player's world; the default world can't be. Its characters keep the copy of it they carry. */
    function remove(id: string): boolean {
        if (id === DEFAULT_WORLD_ID || !userWorlds.value.some((candidate) => candidate.id === id)) return false;
        userWorlds.value = userWorlds.value.filter((candidate) => candidate.id !== id);
        erase(id);
        return true;
    }

    function dismissNotice() {
        notice.value = null;
    }

    load();

    return {
        entries,
        worldNames,
        notice,
        has,
        worldById,
        errorsOf,
        rawOf,
        editableDocument,
        create,
        duplicate,
        importText,
        saveWorld,
        remove,
        dismissNotice
    };
});
