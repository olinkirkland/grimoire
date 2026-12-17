import { Adventurer, CURRENT_SCHEMA_VERSION, createAdventurer } from '@/adventurer';

export type ValidationResult = { ok: true } | { ok: false; error: string };

type PlainObject = Record<string, unknown>;

export function isPlainObject(value: unknown): value is PlainObject {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Array fields whose elements must all be strings
const STRING_ARRAYS = ['traits', 'notTraits', 'desires', 'notDesires', 'features', 'talents'];

/**
 * Compare a value against a template (a default adventurer) by shape.
 * Keys missing from the value are fine (migration fills them); keys present must have the right type.
 */
function checkShape(template: unknown, value: unknown, path: string): string | null {
    if (Array.isArray(template)) {
        return Array.isArray(value) ? null : `${path} must be an array`;
    }
    if (isPlainObject(template)) {
        if (!isPlainObject(value)) return `${path} must be an object`;
        for (const key of Object.keys(template)) {
            if (!(key in value)) continue;
            const error = checkShape(template[key], value[key], `${path}.${key}`);
            if (error) return error;
        }
        return null;
    }
    if (typeof template === 'number') {
        return typeof value === 'number' && Number.isFinite(value) ? null : `${path} must be a number`;
    }
    return typeof value === typeof template ? null : `${path} must be a ${typeof template}`;
}

/**
 * Validate a raw (saved or imported) adventurer of any known schema version.
 * Missing fields are allowed (migration fills them); wrong types and unknown versions are not.
 */
export function validate(raw: unknown): ValidationResult {
    if (!isPlainObject(raw)) return { ok: false, error: 'Adventurer must be an object' };
    if (typeof raw.id !== 'string' || raw.id === '') return { ok: false, error: 'id must be a non-empty string' };

    if ('schemaVersion' in raw) {
        const version = raw.schemaVersion;
        if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
            return { ok: false, error: 'schemaVersion must be a non-negative integer' };
        }
        if (version > CURRENT_SCHEMA_VERSION) {
            return { ok: false, error: `Unsupported schemaVersion ${version}` };
        }
    }

    // path (string | null) and talentsData are checked separately below
    const template: PlainObject = { ...createAdventurer('') };
    delete template.schemaVersion;
    delete template.path;
    delete template.talentsData;
    const shapeError = checkShape(template, raw, 'adventurer');
    if (shapeError) return { ok: false, error: shapeError };

    if (raw.path !== null && raw.path !== undefined && typeof raw.path !== 'string') {
        return { ok: false, error: 'path must be a string or null' };
    }
    if ('talentsData' in raw && !isPlainObject(raw.talentsData)) {
        return { ok: false, error: 'talentsData must be an object' };
    }
    for (const key of STRING_ARRAYS) {
        const list = raw[key];
        if (Array.isArray(list) && list.some((item) => typeof item !== 'string')) {
            return { ok: false, error: `${key} must only contain strings` };
        }
    }
    for (const key of ['arcs', 'bonds']) {
        const list = raw[key];
        if (Array.isArray(list) && list.some((item) => !isPlainObject(item))) {
            return { ok: false, error: `${key} must only contain objects` };
        }
    }
    const nested = ['heritage', 'background'] as const;
    for (const key of nested) {
        const wises = (raw[key] as PlainObject | undefined)?.wises;
        if (Array.isArray(wises) && wises.some((item) => typeof item !== 'string')) {
            return { ok: false, error: `${key}.wises must only contain strings` };
        }
    }
    return { ok: true };
}

/** Type guard: true when raw is a valid adventurer at the current schema version. */
export function isCurrentAdventurer(raw: unknown): raw is Adventurer {
    return validate(raw).ok && (raw as PlainObject).schemaVersion === CURRENT_SCHEMA_VERSION;
}
