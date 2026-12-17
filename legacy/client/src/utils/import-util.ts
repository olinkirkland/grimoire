import { loadAdventurer } from '@/schema';
import { useAdventurersStore } from '@/store/adventurers-store';
import { decodeURI } from '@/utils/adventurer-util';
import { v4 as uuid } from 'uuid';

export type ImportResult = { ok: true; id: string; name: string } | { ok: false; error: string };

/** Decode a base64 character, validate/migrate it, give it a fresh id and add it to the store. Never throws. */
export function importEncodedAdventurer(encoded: string): ImportResult {
    if (!encoded) return { ok: false, error: 'No data' };
    try {
        const result = loadAdventurer(decodeURI(encoded));
        if (!result.ok) return { ok: false, error: result.error };
        const adventurer = result.adventurer;
        adventurer.id = uuid();
        useAdventurersStore().addAdventurer(adventurer);
        return { ok: true, id: adventurer.id, name: adventurer.name };
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
}
