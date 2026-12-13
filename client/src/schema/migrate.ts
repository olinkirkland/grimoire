import { Adventurer, CURRENT_SCHEMA_VERSION, createAdventurer } from '@/adventurer';
import { CoreTalentsByPath } from '@/step';
import { getTalentTemplate } from '@/utils/adventurer-util';
import { isPlainObject, validate } from './validate';

type PlainObject = Record<string, unknown>;

/** Deep-merge: values in `existing` win; missing keys come from `defaults`. Arrays are taken whole. */
export function mergeDefaults(defaults: unknown, existing: unknown): unknown {
    if (existing === undefined) return structuredClone(defaults);
    if (isPlainObject(defaults) && isPlainObject(existing)) {
        const result: PlainObject = {};
        for (const key of Object.keys(defaults)) result[key] = mergeDefaults(defaults[key], existing[key]);
        for (const key of Object.keys(existing)) {
            if (!(key in defaults)) result[key] = structuredClone(existing[key]);
        }
        return result;
    }
    return structuredClone(existing);
}

/** v0 (unversioned) -> v1: add schemaVersion, fill every missing field and talent data with defaults. */
function migrateV0ToV1(data: PlainObject): PlainObject {
    const merged = mergeDefaults(createAdventurer(''), data) as PlainObject;
    merged.schemaVersion = 1;

    const talents = Array.isArray(merged.talents) ? (merged.talents as string[]) : [];
    const core = typeof merged.path === 'string' ? (CoreTalentsByPath as Record<string, string>)[merged.path] : null;
    const keys = new Set([...talents, ...(core ? [core] : [])]);
    const talentsData = merged.talentsData as PlainObject;
    for (const key of keys) {
        const template = getTalentTemplate(key);
        if (template === null) continue;
        talentsData[key] = mergeDefaults(template, talentsData[key]);
    }
    return merged;
}

// MIGRATIONS[n] upgrades schema version n to n + 1
const MIGRATIONS: Record<number, (data: PlainObject) => PlainObject> = {
    0: migrateV0ToV1
};

/**
 * Upgrade a raw saved adventurer of any known version to the current schema.
 * Does not mutate the input. Throws if the data is invalid.
 */
export function migrate(raw: unknown): Adventurer {
    const result = validate(raw);
    if (!result.ok) throw new Error(result.error);

    let data = raw as PlainObject;
    let version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 0;
    if (version === CURRENT_SCHEMA_VERSION) return structuredClone(data) as unknown as Adventurer;
    while (version < CURRENT_SCHEMA_VERSION) {
        data = MIGRATIONS[version](data);
        version++;
    }
    return data as unknown as Adventurer;
}
