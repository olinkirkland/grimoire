import { Adventurer } from '@/adventurer';
import { migrate } from './migrate';
import { validate } from './validate';

export { mergeDefaults, migrate } from './migrate';
export { isCurrentAdventurer, validate } from './validate';
export type { ValidationResult } from './validate';

export type LoadResult = { ok: true; adventurer: Adventurer } | { ok: false; error: string };

/** Validate then migrate raw data (from localStorage or an import) without throwing. */
export function loadAdventurer(raw: unknown): LoadResult {
    const result = validate(raw);
    if (!result.ok) return result;
    try {
        return { ok: true, adventurer: migrate(raw) };
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
}
