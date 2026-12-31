import { characterSchema, parseCharacter, type Character, type FieldValue, type World } from '@/schema';
import { zodErrors } from '@/schema/result';
import { withSnapshot } from '@/utils/character/character-io';
import { snapshotWorld } from '@/utils/world/world-snapshot';
import { validFields } from '@/utils/character/character-fields';
import { mergeStored } from '@/utils/storage/merge-stored';
import {
    CHARACTERS_KEY,
    deleteItem,
    LAST_PAGES_KEY,
    onStoredChange,
    readCurrentCharacterId,
    readItem,
    readItems,
    WORLDS_KEY,
    writeCurrentCharacterId,
    writeItem,
    type StoredItem
} from '@/utils/storage/storage-util';
import { defineStore } from 'pinia';
import { v4 as uuid } from 'uuid';
import { computed, ref, watch } from 'vue';
import { useLastPages } from './last-pages';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

export type { LastPage } from './last-pages';

/** Something about saving the player should hear about. `deleted-elsewhere`: the character in hand, or its world. */
export type CharacterNotice = 'invalid-save' | 'save-failed' | 'deleted-elsewhere';

/**
 * The saved characters, kept in IndexedDB (read at startup: utils/storage/storage-util.ts), and the one being made or
 * edited. A new character joins the list with its first answer, so an untouched one never leaves an empty card behind.
 * Each character names its own world; the creation flow runs the world of the character in hand.
 *
 * Only the characters changed here are written, each on its own, and those changed in another tab are taken over
 * without saving, so tabs keep each other's work. The same character changed in two tabs: the last change wins.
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
    function parseStored(item: StoredItem): Character | null {
        const shape = characterSchema.safeParse(item.value);
        let errors: unknown = ['stored under another id'];
        if (!shape.success) errors = zodErrors(shape.error);
        else if (shape.data.id === item.id) {
            const copy = snapshotWorld(shape.data);
            for (const world of [worldStore.worldById(shape.data.worldId), copy]) {
                const result = world ? parseCharacter(item.value, world) : null;
                if (result?.ok) return result.value;
                errors = result?.errors ?? errors;
            }
        }
        console.warn('An invalid saved character was left out', errors);
        return null;
    }

    function load() {
        const items = readItems(CHARACTERS_KEY);
        // The database can't be read, so nothing will be saved either.
        if (!items) notice.value = 'save-failed';
        for (const item of items ?? []) {
            const entry = parseStored(item);
            if (entry) characters.value.push(entry);
            else {
                notice.value = 'invalid-save';
                erase(item.id);
            }
        }
        const saved = characters.value.find((entry) => entry.id === readCurrentCharacterId());
        currentId.value = saved && worldStore.has(saved.worldId) ? saved.id : null;
        lastPages.load();
    }

    /** Characters changed here and not written yet. */
    const unsaved = new Set<string>();

    /** Writes the characters changed here. The others are left as they are stored. */
    function save() {
        for (const id of unsaved) {
            const entry = characters.value.find((candidate) => candidate.id === id);
            if (!entry) continue;
            // It gets a fresh snapshot of its library world, so an exported or shared copy can be read without it.
            const world = worldStore.worldById(entry.worldId);
            void writeItem(CHARACTERS_KEY, id, world ? withSnapshot(entry, world) : entry).then((ok) => {
                // One deleted in another tab isn't stored either, but then it has left the list.
                if (!ok && isListed(id)) notice.value = 'save-failed';
            });
        }
        unsaved.clear();
    }

    function erase(id: string) {
        unsaved.delete(id);
        void deleteItem(CHARACTERS_KEY, id).then((ok) => {
            if (!ok) notice.value = 'save-failed';
        });
    }

    /**
     * Takes over characters changed or deleted in another tab, without saving. One changed here a moment ago is
     * kept, since its write is on the way; a deleted one goes all the same.
     */
    function adopt(ids: string[]) {
        const changed = ids.filter((id) => !unsaved.has(id) || !readItem(CHARACTERS_KEY, id));
        characters.value = mergeStored(characters.value, CHARACTERS_KEY, changed, parseStored);
        if (currentId.value !== null && !isListed(currentId.value)) startNew(DEFAULT_WORLD_ID);
    }

    onStoredChange((list, ids) => {
        if (list === CHARACTERS_KEY) adopt(ids);
        else if (list === LAST_PAGES_KEY) lastPages.adopt(ids);
        else if (list === WORLDS_KEY) {
            // The tab that deleted a world stored a copy of it with its characters (`keepWorld`). The world store,
            // made first, has let go of it by now, so read those characters again to get the copy.
            const orphaned = characters.value.filter(
                ({ worldId }) => ids.includes(worldId) && !worldStore.has(worldId)
            );
            if (orphaned.length) adopt(orphaned.map((entry) => entry.id));
        }
    });

    /**
     * Gives every character of a world the copy of it they carry, before the world is deleted. The copy is otherwise
     * only written for characters changed here, and kept out of the list in memory, so without this the characters
     * of a deleted world could lose the only record of it: they stay, read from the copy, but can't be edited.
     */
    function keepWorld(worldId: string) {
        const world = worldStore.worldById(worldId);
        if (!world) return;
        characters.value = characters.value.map((entry) => {
            if (entry.worldId !== worldId) return entry;
            unsaved.add(entry.id);
            return withSnapshot(entry, world);
        });
    }

    /** Deletes a world from the library, keeping its characters readable first. Returns whether it was removed. */
    function deleteWorld(worldId: string): boolean {
        keepWorld(worldId);
        // Saved now, so the copies are stored in one go with the deletion: both or neither.
        save();
        return worldStore.remove(worldId);
    }

    const lastPages = useLastPages(isListed);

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

    /** Marks a character as changed now: it is saved, and its `editedAt` moves. */
    function touch(entry: Character) {
        unsaved.add(entry.id);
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

    function remove(id: string) {
        if (!isListed(id)) return;
        lastPages.forget(id);
        erase(id);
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
        rememberPage: lastPages.rememberPage,
        lastPage: lastPages.lastPage,
        remove,
        add,
        isListed,
        worldOf,
        keepWorld,
        deleteWorld,
        dismissNotice
    };
});
