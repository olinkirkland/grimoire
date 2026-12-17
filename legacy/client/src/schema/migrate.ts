import { Adventurer, CURRENT_SCHEMA_VERSION, createAdventurer } from '@/adventurer';
import { CoreTalentsByPath } from '@/step';
import { isTalentId } from '@/talents';
import { getTalentTemplate } from '@/utils/adventurer-util';
import { TALENT_IDS_REPLACED_V3, TALENT_RENAMES_V3 } from './talent-renames-v3';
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

/** Core talents live only in `talentsData`; drop any core talent id from the chosen `talents` array. */
function dropCoreTalents(data: PlainObject): PlainObject {
    if (!Array.isArray(data.talents)) return data;
    const coreIds = new Set<string>(Object.values(CoreTalentsByPath)); // lazy: avoids an import cycle with '@/step'
    return { ...data, talents: data.talents.filter((id) => typeof id !== 'string' || !coreIds.has(id)) };
}

/** Drop talents the registry no longer knows, e.g. ones a later edition removed, along with their `talentsData`. */
function dropUnregisteredTalents(data: PlainObject): PlainObject {
    const result = { ...data };
    if (Array.isArray(data.talents)) {
        result.talents = data.talents.filter((id) => typeof id !== 'string' || isTalentId(id));
    }
    if (isPlainObject(data.talentsData)) {
        result.talentsData = Object.fromEntries(Object.entries(data.talentsData).filter(([id]) => isTalentId(id)));
    }
    return result;
}

/** Rules applied on every load, whatever the saved version. */
function normalize(data: PlainObject): PlainObject {
    return dropUnregisteredTalents(dropCoreTalents(data));
}

/** v0 (unversioned) -> v1: add schemaVersion, fill every missing field and talent data with defaults. */
function migrateV0ToV1(input: PlainObject): PlainObject {
    // Rename stale keys first so the v2 defaults merged below don't shadow the player's old values
    const data = structuredClone(input);
    if (isPlainObject(data.talentsData)) renameTalentKeys(data.talentsData);
    const merged = mergeDefaults(createAdventurer(''), data) as PlainObject;
    merged.schemaVersion = 1;

    const talents = Array.isArray(merged.talents) ? (merged.talents as string[]) : [];
    const core = typeof merged.path === 'string' ? CoreTalentsByPath[merged.path] : null;
    const keys = new Set([...talents, ...(core ? [core] : [])]);
    const talentsData = merged.talentsData as PlainObject;
    for (const key of keys) {
        const template = getTalentTemplate(key);
        if (template === null) continue;
        talentsData[key] = mergeDefaults(template, talentsData[key]);
    }
    return dropCoreTalents(merged);
}

/** Move `from` to `to` inside `obj`: a value already under `to` wins; `from` is always removed. */
function renameKey(obj: PlainObject, from: string, to: string): void {
    if (!(from in obj)) return;
    if (!(to in obj) && obj[from] !== undefined) obj[to] = obj[from];
    delete obj[from];
}

/** Rename the stale talent data keys in place (also used before v0 defaults are merged in). */
function renameTalentKeys(talentsData: PlainObject): void {
    const patron = isPlainObject(talentsData.pact) ? talentsData.pact.patron : null;
    if (isPlainObject(patron)) renameKey(patron, 'followerSize', 'followers');

    for (const id of ['spellcraft', 'arcane-training', 'alchemist']) {
        const talent = talentsData[id];
        if (!isPlainObject(talent)) continue;
        if (isPlainObject(talent.spellCrucibles)) renameKey(talent.spellCrucibles, 'focus', 'form');
        if (Array.isArray(talent.theorems)) {
            talent.theorems = talent.theorems.map((theorem: unknown) =>
                typeof theorem === 'string' ? { name: theorem, magicSchool: '' } : theorem
            );
        }
    }
}

/**
 * v1 -> v2: talent data keys now match what the step components write.
 * pact `patron.followerSize` -> `followers`; spellCrucibles `focus` -> `form`; string theorems -> `{ name, magicSchool }`.
 */
function migrateV1ToV2(data: PlainObject): PlainObject {
    const result = structuredClone(data);
    result.schemaVersion = 2;
    if (isPlainObject(result.talentsData)) renameTalentKeys(result.talentsData);
    return result;
}

/**
 * v2 -> v3: Community Edition talent ids (table in `./talent-renames-v3`).
 * Renamed talents move to their new id in `talents` and `talentsData`, topped up with the new id's defaults.
 * The old id's data wins over anything under the new id: no v2 talent used the new ids, so a value there can only be
 * defaults that v0 -> v1 filled in for the renamed core talent.
 */
function migrateV2ToV3(data: PlainObject): PlainObject {
    const result = structuredClone(data);
    result.schemaVersion = 3;
    const replaced = new Set(TALENT_IDS_REPLACED_V3);
    const rename = (id: string): string => TALENT_RENAMES_V3[id] ?? id;

    if (Array.isArray(result.talents)) {
        const kept = result.talents.filter((id: unknown) => typeof id !== 'string' || !replaced.has(id));
        result.talents = [...new Set(kept.map((id: unknown) => (typeof id === 'string' ? rename(id) : id)))];
    }
    if (isPlainObject(result.talentsData)) {
        const talentsData = result.talentsData;
        for (const id of replaced) delete talentsData[id];
        for (const [from, to] of Object.entries(TALENT_RENAMES_V3)) {
            if (!(from in talentsData)) continue;
            const template = getTalentTemplate(to);
            talentsData[to] = template === null ? talentsData[from] : mergeDefaults(template, talentsData[from]);
            delete talentsData[from];
        }
    }
    return result;
}

// MIGRATIONS[n] upgrades schema version n to n + 1
const MIGRATIONS: Record<number, (data: PlainObject) => PlainObject> = {
    0: migrateV0ToV1,
    1: migrateV1ToV2,
    2: migrateV2ToV3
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
    if (version === CURRENT_SCHEMA_VERSION) data = structuredClone(data);
    while (version < CURRENT_SCHEMA_VERSION) {
        data = MIGRATIONS[version](data);
        version++;
    }
    return normalize(data) as unknown as Adventurer;
}
