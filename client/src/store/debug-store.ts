import { deleteStorage } from '@/utils/storage/storage-util';
import { defineStore } from 'pinia';
import { ref } from 'vue';

/** True for a local development host: `localhost`, `127.0.0.1`, or a name ending in `.localhost`. */
export function isDebugHost(hostname: string): boolean {
    const host = hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
}

/**
 * Debug mode: on only while the app runs on a local development host, never toggled by hand. Debug features
 * (the JSON inspector's Reset IndexedDB button, and later ones) check `enabled`.
 */
export const useDebugStore = defineStore('debug', () => {
    const enabled = ref(typeof location !== 'undefined' && isDebugHost(location.hostname));

    /** Deletes the whole database, then reloads the page so the app starts empty. Rejects if the delete fails. */
    async function resetDatabase() {
        if (!enabled.value) return;
        await deleteStorage();
        location.reload();
    }

    return { enabled, resetDatabase };
});
