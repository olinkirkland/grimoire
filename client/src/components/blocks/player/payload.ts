import type { FieldValue } from '@/schema/character';
import type { PayloadValue } from '@/schema/primitives';

type Write = (bind: string, value: FieldValue | undefined) => void;

function same(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Swaps one option's payload for another's at `target`: a value the old payload filled (and the player hasn't
 * changed since) is cleared, then the new payload is written. Without a target, payloads are ignored.
 */
export function applyPayload(
    fields: Readonly<Record<string, unknown>>,
    write: Write,
    target: string | undefined,
    previous: PayloadValue | undefined,
    next: PayloadValue | undefined
) {
    if (!target) return;
    if (previous !== undefined && same(fields[target], previous)) write(target, undefined);
    // The world check makes sure every payload fits the target block, and the lenient loader drops a target that doesn't.
    if (next !== undefined) write(target, structuredClone(next) as FieldValue);
}
