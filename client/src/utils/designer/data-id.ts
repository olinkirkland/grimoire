/**
 * Checks an id typed for a path, talent or list in the World Designer, so the field can say what is wrong while it
 * is typed. A valid id is what `dataIdSchema` accepts: lowercase letters, digits, hyphens and dots, the dots
 * splitting it into segments (`spells.fire-bolt`), none of them empty, each starting and ending with a letter or
 * digit, and unique within its kind.
 */

/** What is wrong with a typed id; each has an app string under `Designer.Data.id-problem`. */
export type DataIdProblem = 'empty' | 'characters' | 'dots' | 'hyphens' | 'taken';

const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The first problem `id` has, or null when it can be used; `taken` holds the ids other items of its kind have. */
export function dataIdProblem(id: string, taken: Iterable<string>): DataIdProblem | null {
    if (!id) return 'empty';
    if (/[^a-z0-9.-]/.test(id)) return 'characters';
    const segments = id.split('.');
    if (segments.some((segment) => !segment)) return 'dots';
    if (!segments.every((segment) => SEGMENT.test(segment))) return 'hyphens';
    for (const other of taken) if (other === id) return 'taken';
    return null;
}
