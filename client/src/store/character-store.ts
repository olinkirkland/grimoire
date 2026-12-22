import { characterSchema, parseCharacter, type Character, type FieldValue, type World } from '@/schema';
import { zodErrors } from '@/schema/result';
import { withSnapshot } from '@/utils/character-io';
import { snapshotWorld } from '@/utils/world-snapshot';
import { validFields } from '@/utils/character-fields';
import {
    clearDraftCharacter,
    readCharacters,
    readCurrentCharacterId,
    readDraftCharacter,
    readLastPages,
    writeCharacters,
    writeCurrentCharacterId,
    writeLastPages,
    type StoredRead
} from '@/utils/storage-util';
import { defineStore } from 'pinia';
import { v4 as uuid } from 'uuid';
import { computed, ref, watch } from 'vue';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

/** Something about saving the player should hear about. */
export type CharacterNotice = 'invalid-save' | 'save-failed';

/** A creation page a character was last on. `done` has no id of its own. */
export type LastPage = { kind: 'step' | 'talent' | 'done'; id: string };

function parseLastPages(stored: StoredRead): Record<string, LastPage> {
    const pages: Record<string, LastPage> = {};
    if (stored.status !== 'ok' || typeof stored.value !== 'object' || stored.value === null) return pages;
    for (const [characterId, page] of Object.entries(stored.value)) {
        if (typeof page !== 'object' || page === null) continue;
        const { kind, id } = page as Record<string, unknown>;
        if ((kind === 'step' || kind === 'talent' || kind === 'done') && typeof id === 'string')
            pages[characterId] = { kind, id };
    }
    return pages;
}

/**
 * The saved characters, kept in IndexedDB (read at startup: utils/storage-util.ts), and the one being made or
 * edited. A new character joins the list with its first answer, so an untouched one never leaves an empty card behind.
 * Each character names its own world; the creation flow runs the world of the character in hand.
 */
export const useCharacterStore = defineStore('character', () => {
    const worldStore = useWorldStore();

    const notice = ref<CharacterNotice | null>(null);
    const characters = ref<Character[]>([]);
    const currentId = ref<string | null>(null);
    /** The new character, until its first answer puts it in the list. */
    const fresh = ref<Character>(blank(DEFAULT_WORLD_ID));

    /** The character the creation flow edits. */
    const character = computed<Character>(
        () => characters.value.find((entry) => entry.id === currentId.value) ?? fresh.value
    );

    /** A new, empty character of a world. */
    function blank(worldId: string): Character {
        return {
            schemaVersion: 1,
            id: uuid(),
            worldId,
            worldSnapshot: {},
            fields: {}
        };
    }

    /** The world a character is read with: its library world, else the copy it carries. */
    function worldOf(character: Pick<Character, 'worldId' | 'worldSnapshot'>): World | null {
        return worldStore.worldById(character.worldId) ?? snapshotWorld(character);
    }

    /** The world of the character the creation flow edits (always a library world: see `select`). */
    const world = computed((): World | null => worldOf(character.value));

    /**
     * Checks a stored character against its own world. One that no longer fits its library world (the world
     * changed) is kept as long as it fits the copy it carries; editing it later drops the answers that don't fit.
     */
    function parseStored(entry: unknown) {
        const shape = characterSchema.safeParse(entry);
        if (!shape.success) return { ok: false as const, errors: zodErrors(shape.error) };
        const world = worldStore.worldById(shape.data.worldId);
        const result = world ? parseCharacter(entry, world) : null;
        if (result?.ok) return result;
        const copy = snapshotWorld(shape.data);
        return copy ? parseCharacter(entry, copy) : (result ?? { ok: false as const, errors: [] });
    }

    /** Valid entries of a stored list; `dropped` is true when anything had to be thrown away. */
    function parseList(stored: StoredRead): { list: Character[]; dropped: boolean } {
        if (stored.status === 'empty') return { list: [], dropped: false };
        if (stored.status === 'unreadable' || !Array.isArray(stored.value)) return { list: [], dropped: true };
        const list: Character[] = [];
        let dropped = false;
        for (const entry of stored.value as unknown[]) {
            const result = parseStored(entry);
            if (result.ok && !list.some((kept) => kept.id === result.value.id)) list.push(result.value);
            else {
                if (!result.ok) console.warn('Dropped an invalid saved character', result.errors);
                dropped = true;
            }
        }
        return { list, dropped };
    }

    /** The one-off move of the old single draft into the list. */
    function migrateDraft(): { list: Character[]; dropped: boolean } {
        const stored = readDraftCharacter();
        if (stored.status === 'empty') return { list: [], dropped: false };
        const result = stored.status === 'ok' ? parseStored(stored.value) : null;
        if (result?.ok) return { list: Object.keys(result.value.fields).length ? [result.value] : [], dropped: false };
        if (result) console.warn('Dropped an invalid saved character', result.errors);
        return { list: [], dropped: true };
    }

    function load() {
        const stored = readCharacters();
        const { list, dropped } = stored.status === 'empty' ? migrateDraft() : parseList(stored);
        void clearDraftCharacter();
        characters.value = list;
        // A migrated draft was being edited, so it gets a fresh snapshot like any edited character.
        if (stored.status === 'empty') list.forEach((entry) => edited.add(entry.id));
        const savedId = readCurrentCharacterId();
        const resumed = list.find((entry) => entry.id === savedId);
        currentId.value = resumed && worldStore.has(resumed.worldId) ? resumed.id : null;
        const pages = parseLastPages(readLastPages());
        for (const id of Object.keys(pages)) if (!list.some((entry) => entry.id === id)) delete pages[id];
        lastPages.value = pages;
        if (dropped) notice.value = 'invalid-save';
        if (dropped || stored.status === 'empty') save();
    }

    /** The page each saved character was last on. Not part of the saved character. */
    const lastPages = ref<Record<string, LastPage>>({});

    function saveLastPages() {
        void writeLastPages(lastPages.value);
    }

    /** Characters changed since the app opened. Only they get a fresh snapshot; the rest are saved as they were read. */
    const edited = new Set<string>();

    function save() {
        // An edited character gets a fresh snapshot of its library world, so an exported or shared copy can be
        // read without that world. The others are left alone: rebuilding them against a world that changed
        // (or one being built) would drop their answers.
        const list = characters.value.map((entry) => {
            const world = edited.has(entry.id) ? worldStore.worldById(entry.worldId) : null;
            return world ? withSnapshot(entry, world) : entry;
        });
        void writeCharacters(list).then((ok) => {
            if (!ok) notice.value = 'save-failed';
        });
    }

    /**
     * Gives every character of a world the copy of it they carry, before the world is deleted. Saving only writes a
     * fresh copy for characters changed this session, and keeps it out of the list in memory, so without this the
     * characters of a deleted world could lose the only record of it: they stay, read from the copy, but can't be edited.
     */
    function keepWorld(worldId: string) {
        const world = worldStore.worldById(worldId);
        if (!world) return;
        characters.value = characters.value.map((entry) =>
            entry.worldId === worldId ? withSnapshot(entry, world) : entry
        );
    }

    /** Deletes a world from the library, keeping its characters readable first. Returns whether it was removed. */
    function deleteWorld(worldId: string): boolean {
        keepWorld(worldId);
        return worldStore.remove(worldId);
    }

    load();
    watch(characters, save, { deep: true });
    watch(currentId, (id) => void writeCurrentCharacterId(id));

    // The creation flow only edits characters of library worlds: if the world in hand is deleted, start over.
    watch(
        () => worldStore.has(character.value.worldId),
        (present) => {
            if (!present) startNew(DEFAULT_WORLD_ID);
        }
    );

    function isListed(id: string) {
        return characters.value.some((entry) => entry.id === id);
    }

    function setField(bind: string, value: FieldValue) {
        if (!isListed(character.value.id)) {
            characters.value.push(fresh.value);
            currentId.value = fresh.value.id;
        }
        touch(character.value);
        character.value.fields[bind] = value;
        dropStaleTalentAnswers();
    }

    function clearField(bind: string) {
        touch(character.value);
        delete character.value.fields[bind];
        dropStaleTalentAnswers();
    }

    /** Marks a character as changed now: it gets a fresh snapshot when saved, and its `editedAt` moves. */
    function touch(entry: Character) {
        edited.add(entry.id);
        entry.editedAt = new Date().toISOString();
    }

    /** Answers of talents the character no longer has, and answers that went stale with them (Mastered Theorem
     * after its theorems are gone), go, so picking a talent again starts empty. */
    function dropStaleTalentAnswers() {
        if (!world.value) return;
        const fields = character.value.fields;
        const kept = validFields(fields, world.value);
        for (const bind of Object.keys(fields)) if (!(bind in kept)) delete fields[bind];
    }

    /** Starts a new, blank character of a world for the creation flow. */
    function startNew(worldId: string) {
        fresh.value = blank(worldId);
        currentId.value = null;
    }

    /**
     * Makes a saved character the one the creation flow edits, in its own world. Returns false if there is none
     * by that id, or if its world is no longer in the library (it can only be viewed, from the copy it carries).
     */
    function select(id: string): boolean {
        const found = characters.value.find((entry) => entry.id === id);
        if (!found || !worldStore.has(found.worldId)) return false;
        currentId.value = id;
        return true;
    }

    /** Remembers the page a saved character is on, so reopening it resumes there. Unsaved characters are skipped. */
    function rememberPage(id: string, page: LastPage) {
        if (!isListed(id)) return;
        const known = lastPages.value[id];
        if (known?.kind === page.kind && known.id === page.id) return;
        lastPages.value = { ...lastPages.value, [id]: page };
        saveLastPages();
    }

    /** The page a saved character was last on, if any. */
    function lastPage(id: string): LastPage | null {
        return lastPages.value[id] ?? null;
    }

    function remove(id: string) {
        if (id in lastPages.value) {
            const { [id]: _gone, ...rest } = lastPages.value;
            lastPages.value = rest;
            saveLastPages();
        }
        characters.value = characters.value.filter((entry) => entry.id !== id);
        if (currentId.value === id) startNew(DEFAULT_WORLD_ID);
    }

    /**
     * Adds a character from outside (an import, a share link), already validated against its world.
     * It gets a new id if one with its id is already saved. Returns the id it was saved under.
     */
    function add(incoming: Character): string {
        const entry: Character = { ...incoming, id: isListed(incoming.id) ? uuid() : incoming.id };
        touch(entry);
        characters.value.push(entry);
        return entry.id;
    }

    function dismissNotice() {
        notice.value = null;
    }

    return {
        characters,
        character,
        world,
        notice,
        setField,
        clearField,
        startNew,
        select,
        rememberPage,
        lastPage,
        remove,
        add,
        isListed,
        worldOf,
        keepWorld,
        deleteWorld,
        dismissNotice
    };
});
