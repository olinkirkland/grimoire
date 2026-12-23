import { deleteItem, LAST_PAGES_KEY, readItem, readItems, writeItem } from '@/utils/storage/storage-util';
import { ref } from 'vue';

/** A creation page a character was last on. `done` has no id of its own. */
export type LastPage = { kind: 'step' | 'talent' | 'done'; id: string };

function parsePage(value: unknown): LastPage | null {
    if (typeof value !== 'object' || value === null) return null;
    const { kind, id } = value as Record<string, unknown>;
    return (kind === 'step' || kind === 'talent' || kind === 'done') && typeof id === 'string' ? { kind, id } : null;
}

/** The page each saved character was last on: part of the character store, but not of the saved character. */
export function useLastPages(isListed: (characterId: string) => boolean) {
    const pages = ref<Record<string, LastPage>>({});

    /** Reads the saved pages. Malformed ones, and those of characters that are gone, are removed. */
    function load() {
        for (const { id, value } of readItems(LAST_PAGES_KEY) ?? []) {
            const page = parsePage(value);
            if (page && isListed(id)) pages.value[id] = page;
            else void deleteItem(LAST_PAGES_KEY, id);
        }
    }

    /** Takes over pages changed in another tab. */
    function adopt(ids: string[]) {
        for (const id of ids) {
            const page = parsePage(readItem(LAST_PAGES_KEY, id)?.value);
            if (page) pages.value[id] = page;
            else delete pages.value[id];
        }
    }

    /** Remembers the page a saved character is on, so reopening it resumes there. Unsaved characters are skipped. */
    function rememberPage(id: string, page: LastPage) {
        if (!isListed(id)) return;
        const known = pages.value[id];
        if (known?.kind === page.kind && known.id === page.id) return;
        pages.value[id] = page;
        void writeItem(LAST_PAGES_KEY, id, page);
    }

    /** The page a saved character was last on, if any. */
    function lastPage(id: string): LastPage | null {
        return pages.value[id] ?? null;
    }

    function forget(id: string) {
        if (!(id in pages.value)) return;
        delete pages.value[id];
        void deleteItem(LAST_PAGES_KEY, id);
    }

    return { load, adopt, rememberPage, lastPage, forget };
}
