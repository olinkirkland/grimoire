import type { FieldValue } from '@/schema/character';
import type { PayloadValue } from '@/schema/primitives';

type Write = (bind: string, value: FieldValue | undefined) => void;

function same(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Swaps one option's payload for another's: fields the old payload filled (and the player hasn't
 * changed since) are cleared, then the new payload is written.
 */
export function applyPayload(
    fields: Readonly<Record<string, unknown>>,
    write: Write,
    previous: Record<string, PayloadValue> | undefined,
    next: Record<string, PayloadValue> | undefined
) {
    for (const [bind, value] of Object.entries(previous ?? {})) {
        if (same(fields[bind], value)) write(bind, undefined);
    }
    for (const [bind, value] of Object.entries(next ?? {})) write(bind, Array.isArray(value) ? [...value] : value);
}
