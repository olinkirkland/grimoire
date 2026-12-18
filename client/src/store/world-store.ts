import type { ValidationError, World } from '@/schema';
import { readActiveWorldId, readWorlds, writeActiveWorldId, writeWorlds } from '@/utils/storage-util';
import {
    duplicateDocument,
    freshWorldId,
    loadDocument,
    newWorldDocument,
    parseStoredWorlds,
    readWorldText,
    type LoadedWorld,
    type WorldDocument,
    type WorldImportError
} from '@/utils/world-library';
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
    readOnly: boolean;
    /** How many problems the strict check finds; 0 for a valid world. */
    problems: number;
}

export type WorldImportResult =
    { ok: true; id: string } | { ok: false; error: WorldImportError; errors: ValidationError[] };

/**
 * The world library: the read-only default world and the worlds the player made or imported (kept in
 * localStorage), and which one is active. Any world can be active, even an unfinished one: it is loaded
 * leniently, leaving out what can't be used, and its problems are kept for the inspector.
 */
export const useWorldStore = defineStore('world', () => {
    const notice = ref<WorldNotice | null>(null);
    /** The player's worlds, as stored. Each document is replaced, never changed in place. */
    const userWorlds = shallowRef<WorldDocument[]>([]);
    const activeId = ref<string>(DEFAULT_WORLD_ID);

    const documents = computed((): WorldDocument[] => [defaultWorld as WorldDocument, ...userWorlds.value]);

    /** Every world, loaded. Rebuilt only when the library changes. */
    const loaded = computed(() => {
        const map = new Map<string, LoadedWorld>();
        for (const document of documents.value) map.set(document.id, loadDocument(document, document.id));
        return map;
    });

    const active = computed((): LoadedWorld => {
        const found = loaded.value.get(activeId.value) ?? loaded.value.get(DEFAULT_WORLD_ID);
        if (!found) throw new Error('The default world is missing');
        return found;
    });

    /** The active world's document as stored, valid or not, so the inspector shows what the errors point at. */
    const raw = computed((): unknown => documents.value.find((document) => document.id === activeId.value));
    /** The active world, with anything it can't use left out. */
    const world = computed((): World => active.value.world);
    /** Every problem the strict check finds in the active world's document. */
    const errors = computed((): ValidationError[] => active.value.errors);
    const isValid = computed(() => errors.value.length === 0);

    const entries = computed((): LibraryEntry[] =>
        documents.value.map((document) => {
            const item = loaded.value.get(document.id);
            return {
                id: document.id,
                name: item?.world.name ?? document.id,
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

    /**
     * A copy of a player's world document as stored, valid or not, for the World Designer to edit as a
     * draft. Null for the read-only default world and for an id the library doesn't have.
     */
    function editableDocument(id: string): WorldDocument | null {
        const document = userWorlds.value.find((candidate) => candidate.id === id);
        return document ? (JSON.parse(JSON.stringify(document)) as WorldDocument) : null;
    }

    function load() {
        const { worlds, dropped } = parseStoredWorlds(readWorlds(), DEFAULT_WORLD_ID);
        userWorlds.value = worlds;
        const savedId = readActiveWorldId();
        activeId.value = savedId !== null && has(savedId) ? savedId : DEFAULT_WORLD_ID;
        if (dropped) {
            notice.value = 'invalid-library';
            save();
        }
    }

    function save() {
        if (!writeWorlds(userWorlds.value)) notice.value = 'library-save-failed';
    }

    /** Makes a library world the active one. Returns false if there is none by that id. */
    function setActive(id: string): boolean {
        if (!has(id)) return false;
        activeId.value = id;
        writeActiveWorldId(id);
        return true;
    }

    function add(document: WorldDocument): string {
        userWorlds.value = [...userWorlds.value, document];
        save();
        return document.id;
    }

    /** Adds a new, empty world ("Untitled World", one empty step). Returns its id. */
    function create(): string {
        return add(newWorldDocument(freshWorldId(has)));
    }

    /** Adds a copy of a world under a new id, named "… (copy)". Returns its id, or null if there is none by that id. */
    function duplicate(id: string): string | null {
        const document = documents.value.find((candidate) => candidate.id === id);
        if (!document) return null;
        const name = worldById(id)?.name ?? id;
        return add(duplicateDocument(document, name, freshWorldId(has)));
    }

    /** Adds a world from the text of a `.json` file. It must be valid; one whose id is taken gets a new id. */
    function importText(text: string): WorldImportResult {
        const read = readWorldText(text);
        if (!read.ok) return read;
        const id = has(read.document.id) ? freshWorldId(has) : read.document.id;
        return { ok: true, id: add({ ...read.document, id }) };
    }

    /**
     * Replaces a world's document (for the World Designer). The document keeps the world's id. Refused for
     * the default world and for an id the library doesn't have; returns false then, or when storage fails.
     */
    function saveWorld(id: string, document: Record<string, unknown>): boolean {
        if (id === DEFAULT_WORLD_ID || !userWorlds.value.some((candidate) => candidate.id === id)) return false;
        userWorlds.value = userWorlds.value.map((candidate) => (candidate.id === id ? { ...document, id } : candidate));
        if (!writeWorlds(userWorlds.value)) {
            notice.value = 'library-save-failed';
            return false;
        }
        return true;
    }

    /** Deletes a player's world; the default world can't be. Deleting the active world makes the default active. */
    function remove(id: string): boolean {
        if (id === DEFAULT_WORLD_ID || !userWorlds.value.some((candidate) => candidate.id === id)) return false;
        userWorlds.value = userWorlds.value.filter((candidate) => candidate.id !== id);
        save();
        if (activeId.value === id) setActive(DEFAULT_WORLD_ID);
        return true;
    }

    function dismissNotice() {
        notice.value = null;
    }

    load();

    return {
        activeId,
        entries,
        raw,
        world,
        errors,
        isValid,
        notice,
        has,
        worldById,
        editableDocument,
        setActive,
        create,
        duplicate,
        importText,
        saveWorld,
        remove,
        dismissNotice
    };
});
