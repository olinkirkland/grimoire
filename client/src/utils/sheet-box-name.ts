import type { SheetBoxEntry } from './sheet-draft';

/** The kinds of content a box can hold, as the translations name them. */
const KINDS = ['text', 'answer', 'write-in', 'choices', 'stats', 'marks', 'talents', 'image'];

/** What a stored box's content is called ("Text", "Image"…); "Unknown box" when it has no known kind. */
export function kindName(kind: string | null, t: (key: string) => string): string {
    return kind && KINDS.includes(kind) ? t(`Designer.Sheet.Kinds.${kind}`) : t('Designer.Sheet.unknown-box');
}

/** What a stored box is called in lists: its title as plain text, else its kind of content. */
export function boxName(entry: Pick<SheetBoxEntry, 'title' | 'kind'>, t: (key: string) => string): string {
    return entry.title || kindName(entry.kind, t);
}
