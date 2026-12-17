import { parseCharacter, type Character, type FieldValue, type World } from '@/schema';
import { withSnapshot } from '@/utils/character-io';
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
import { useWorldStore } from './world-store';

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
 * The saved characters, kept in localStorage, and the one being made or edited. A new character
 * joins the list with its first answer, so an untouched one never leaves an empty card behind.
 */
export const useCharacterStore = defineStore('character', () => {
    const worldStore = useWorldStore();

    const notice = ref<CharacterNotice | null>(null);
    const characters = ref<Character[]>([]);
    const currentId = ref<string | null>(null);
    /** The new character, until its first answer puts it in the list. */
    const fresh = ref<Character>(blank());

    /** The character the creation flow edits. */
    const character = computed<Character>(
        () => characters.value.find((entry) => entry.id === currentId.value) ?? fresh.value
    );

    function blank(): Character {
        return {
            schemaVersion: 1,
            id: uuid(),
            worldId: worldStore.world?.id ?? '',
            worldSnapshot: {},
            fields: {}
        };
    }

    /** Valid entries of a stored list; `dropped` is true when anything had to be thrown away. */
    function parseList(stored: StoredRead, world: World): { list: Character[]; dropped: boolean } {
        if (stored.status === 'empty') return { list: [], dropped: false };
        if (stored.status === 'unreadable' || !Array.isArray(stored.value)) return { list: [], dropped: true };
        const list: Character[] = [];
        let dropped = false;
        for (const entry of stored.value as unknown[]) {
            const result = parseCharacter(entry, world);
            if (result.ok && !list.some((kept) => kept.id === result.value.id)) list.push(result.value);
            else {
                if (!result.ok) console.warn('Dropped an invalid saved character', result.errors);
                dropped = true;
            }
        }
        return { list, dropped };
    }

    /** The one-off move of the old single draft into the list. */
    function migrateDraft(world: World): { list: Character[]; dropped: boolean } {
        const stored = readDraftCharacter();
        if (stored.status === 'empty') return { list: [], dropped: false };
        const result = stored.status === 'ok' ? parseCharacter(stored.value, world) : null;
        if (result?.ok) return { list: Object.keys(result.value.fields).length ? [result.value] : [], dropped: false };
        if (result) console.warn('Dropped an invalid saved character', result.errors);
        return { list: [], dropped: true };
    }

    function load() {
        const world = worldStore.world;
        // Without a valid world nothing can be checked, so storage is left as it is.
        if (!world) return;
        const stored = readCharacters();
        const { list, dropped } = stored.status === 'empty' ? migrateDraft(world) : parseList(stored, world);
        clearDraftCharacter();
        characters.value = list;
        const savedId = readCurrentCharacterId();
        currentId.value = list.some((entry) => entry.id === savedId) ? savedId : null;
        const pages = parseLastPages(readLastPages());
        for (const id of Object.keys(pages)) if (!list.some((entry) => entry.id === id)) delete pages[id];
        lastPages.value = pages;
        if (dropped) notice.value = 'invalid-save';
        if (dropped || stored.status === 'empty') save();
    }

    /** The page each saved character was last on. Not part of the saved character. */
    const lastPages = ref<Record<string, LastPage>>({});

    function saveLastPages() {
        writeLastPages(lastPages.value);
    }

    function save() {
        const world = worldStore.world;
        if (!world) return;
        // Each save refreshes the snapshot, so an exported or shared copy can be read without this world.
        const list = characters.value.map((entry) => withSnapshot(entry, world));
        if (!writeCharacters(list)) notice.value = 'save-failed';
    }

    load();
    watch(characters, save, { deep: true });
    watch(currentId, (id) => writeCurrentCharacterId(id));

    function isListed(id: string) {
        return characters.value.some((entry) => entry.id === id);
    }

    function setField(bind: string, value: FieldValue) {
        if (!isListed(character.value.id)) {
            characters.value.push(fresh.value);
            currentId.value = fresh.value.id;
        }
        character.value.fields[bind] = value;
        dropStaleTalentAnswers();
    }

    function clearField(bind: string) {
        delete character.value.fields[bind];
        dropStaleTalentAnswers();
    }

    /** Answers of talents the character no longer has, and answers that went stale with them (Mastered Theorem
     * after its theorems are gone), go, so picking a talent again starts empty. */
    function dropStaleTalentAnswers() {
        const world = worldStore.world;
        if (!world) return;
        const fields = character.value.fields;
        const kept = validFields(fields, world);
        for (const bind of Object.keys(fields)) if (!(bind in kept)) delete fields[bind];
    }

    /** Starts a new, blank character for the creation flow. */
    function startNew() {
        fresh.value = blank();
        currentId.value = null;
    }

    /** Makes a saved character the one the creation flow edits. Returns false if there is none by that id. */
    function select(id: string): boolean {
        if (!isListed(id)) return false;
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
        if (currentId.value === id) startNew();
    }

    /**
     * Adds a character from outside (an import, a share link), already validated against this world.
     * It gets a new id if one with its id is already saved. Returns the id it was saved under.
     */
    function add(incoming: Character): string {
        const id = isListed(incoming.id) ? uuid() : incoming.id;
        characters.value.push({ ...incoming, id });
        return id;
    }

    function dismissNotice() {
        notice.value = null;
    }

    return {
        characters,
        character,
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
        dismissNotice
    };
});
