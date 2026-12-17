import { formatJsonPath } from '@/utils/json-path';
import type { z } from 'zod';

export interface ValidationError {
    /** Where the problem is, e.g. `steps[2].blocks[1].bind`. */
    path: string;
    message: string;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; errors: ValidationError[] };

export function zodErrors(error: z.ZodError, prefix: readonly PropertyKey[] = []): ValidationError[] {
    return error.issues.map((issue) => ({
        path: formatJsonPath([...prefix, ...issue.path]),
        message: issue.message
    }));
}
