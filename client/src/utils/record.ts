/** Whether a value is a plain object: not null, and not an array. */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The value as a plain object, or null when it isn't one (an array isn't). */
export function record(value: unknown): Record<string, unknown> | null {
    return isRecord(value) ? value : null;
}
