import { checkCrossRefs } from './cross-refs';
import { zodErrors, type ParseResult } from './result';
import { worldSchema, type World } from './world';

/** Parses a world document. Never throws: bad input comes back as errors with JSON paths. */
export function parseWorld(input: unknown): ParseResult<World> {
    const shape = worldSchema.safeParse(input);
    if (!shape.success) return { ok: false, errors: zodErrors(shape.error) };
    const errors = checkCrossRefs(shape.data);
    return errors.length ? { ok: false, errors } : { ok: true, value: shape.data };
}
